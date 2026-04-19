// 云函数：调用 Coze 智能体 - 稳定版（非流式 + 轮询获取最终答案）
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BOT_ID = process.env.COZE_BOT_ID || '7566200921123143743'
const API_KEY = process.env.COZE_API_KEY || '请在云函数环境变量中配置 COZE_API_KEY'

const COZE_HOST = 'api.coze.cn'
// 为保证“先能回复”，适当放宽轮询窗口，避免过早判定超时
const MAX_POLL_TIMES = 24
const POLL_INTERVAL_MS = 800
// 云函数 config.json 的 timeout（秒）需与本逻辑一致；预留收尾 HTTPS，避免整段逻辑超过云函数上限
const MAX_FN_MS = 52000
const MIN_VALID_ANSWER_LEN = 6
const SHORT_ANSWER_RETRY_TIMES = 3
const SHORT_ANSWER_RETRY_INTERVAL_MS = 900

exports.main = async (event) => {
  const { message, conversationId } = event || {}
  const wxContext = cloud.getWXContext()

  console.log('=== callCozeBot start ===')
  console.log('env:', cloud.DYNAMIC_CURRENT_ENV)
  console.log('input message:', message)
  console.log('input conversationId:', conversationId)

  if (!message || !String(message).trim()) {
    return {
      success: false,
      errorType: 'BAD_REQUEST',
      errorCode: 'EMPTY_MESSAGE',
      message: '消息不能为空'
    }
  }

  if (!API_KEY || API_KEY.includes('请在云函数环境变量')) {
    return {
      success: false,
      errorType: 'CONFIG',
      errorCode: 'MISSING_COZE_API_KEY',
      message: '未配置 COZE_API_KEY 环境变量'
    }
  }

  try {
    const result = await callCozeChat({
      userQuery: String(message).trim(),
      userId: wxContext.OPENID || `user_${Date.now()}`,
      conversationId: conversationId || undefined
    })

    return {
      success: true,
      data: result.answer,
      imageUrls: result.imageUrls || [],
      conversationId: result.conversationId || conversationId || null,
      chatId: result.chatId || null
    }
  } catch (err) {
    console.error('callCozeBot error:', err)
    const normalized = normalizeError(err)
    return {
      success: false,
      errorType: normalized.errorType,
      errorCode: normalized.errorCode,
      message: normalized.message,
      cozeCode: err.cozeCode,
      cozeMsg: err.cozeMsg,
      stage: err.stage,
      status: err.status,
      httpStatus: err.httpStatus,
      requestId: event && event.requestId
    }
  }
}

async function callCozeChat({ userQuery, userId, conversationId }) {
  const fnStart = Date.now()
  const startPath = conversationId
    ? `/v3/chat?conversation_id=${encodeURIComponent(conversationId)}`
    : '/v3/chat'

  const startBody = {
    bot_id: BOT_ID,
    user_id: userId,
    stream: false,
    auto_save_history: true,
    additional_messages: [
      {
        role: 'user',
        content: userQuery,
        content_type: 'text'
      }
    ]
  }

  const startRes = await cozeRequest({ method: 'POST', path: startPath, body: startBody })
  console.log('startRes:', JSON.stringify(startRes).slice(0, 800))

  if (startRes.code !== 0) {
    const err = new Error(`Coze 发起对话失败: ${startRes.msg || '未知错误'} (code=${startRes.code})`)
    err.errorType = startRes.code === 4016 ? 'CONVERSATION_BUSY' : 'PROVIDER'
    err.errorCode = startRes.code === 4016 ? 'COZE_CONVERSATION_OCCUPIED' : 'COZE_START_FAILED'
    err.cozeCode = startRes.code
    err.cozeMsg = startRes.msg
    err.stage = 'start_chat'
    throw err
  }

  const chatData = startRes.data || {}
  const convId = chatData.conversation_id || conversationId
  const chatId = chatData.id

  const directText = extractAnswerText(startRes)
  if (directText && directText.length >= MIN_VALID_ANSWER_LEN) {
    const parsed = parseMarkdownTextAndImages(directText)
    return { answer: parsed.text, imageUrls: parsed.imageUrls, conversationId: convId, chatId }
  }

  if (!convId || !chatId) {
    throw new Error('未获取到 conversation_id 或 chat_id，无法继续查询结果')
  }

  let status = chatData.status || 'in_progress'
  for (let i = 0; i < MAX_POLL_TIMES; i++) {
    if (isTerminalStatus(status)) break

    await sleep(POLL_INTERVAL_MS)

    if (Date.now() - fnStart > MAX_FN_MS) {
      console.warn(`callCozeBot: stop polling early (${i + 1}/${MAX_POLL_TIMES}), fn elapsed ~${Date.now() - fnStart}ms`)
      break
    }

    const detailPath = `/v3/chat/retrieve?conversation_id=${encodeURIComponent(convId)}&chat_id=${encodeURIComponent(chatId)}`
    const detailRes = await cozeRequest({ method: 'GET', path: detailPath })

    if (detailRes.code !== 0) {
      throw new Error(`查询对话状态失败: ${detailRes.msg || '未知错误'} (code=${detailRes.code})`)
    }

    status = detailRes.data && detailRes.data.status
    console.log(`poll ${i + 1}/${MAX_POLL_TIMES}, status=${status}`)

    // 状态长期 in_progress 时，提前尝试拉取消息正文，避免一直等不到 completed
    if (status === 'in_progress' && ((i + 1) % 4 === 0)) {
      const early = await tryFetchAnswerOnce(convId, chatId)
      const earlyText = early && early.text ? String(early.text).trim() : ''
      if (earlyText && earlyText.length >= MIN_VALID_ANSWER_LEN) {
        return { answer: earlyText, imageUrls: early.imageUrls || [], conversationId: convId, chatId }
      }
    }
  }

  if (!isTerminalStatus(status)) {
    // 超时前做一次“抢救式”取消息，尽可能返回可用回复（但避免返回“呀”等极短文本）
    const rescue = await tryFetchAnswerOnce(convId, chatId)
    const rescueText = rescue && rescue.text ? String(rescue.text).trim() : ''
    if (rescueText && rescueText.length >= MIN_VALID_ANSWER_LEN) {
      return { answer: rescueText, imageUrls: rescue.imageUrls, conversationId: convId, chatId }
    }

    const err = new Error('对话处理超时，请稍后重试')
    err.errorType = 'TIMEOUT'
    err.errorCode = 'COZE_POLL_TIMEOUT'
    err.stage = 'poll_chat'
    throw err
  }

  if (status === 'failed' || status === 'canceled') {
    const err = new Error(`对话失败，状态: ${status}`)
    err.errorType = 'PROVIDER'
    err.errorCode = 'COZE_CHAT_FAILED'
    err.stage = 'poll_chat'
    err.status = status
    throw err
  }

  const msgPath = `/v3/chat/message/list?conversation_id=${encodeURIComponent(convId)}&chat_id=${encodeURIComponent(chatId)}`
  const msgRes = await cozeRequest({ method: 'GET', path: msgPath })

  if (msgRes.code !== 0) {
    throw new Error(`查询消息详情失败: ${msgRes.msg || '未知错误'} (code=${msgRes.code})`)
  }

  let answer = extractAnswerText(msgRes)

  // 短回复兜底：避免把“你好/呀”等寒暄短句直接返回给用户
  if (answer && answer.length < MIN_VALID_ANSWER_LEN) {
    const improved = await fetchBetterAnswer(convId, chatId, answer)
    if (improved && improved.length > answer.length) {
      answer = improved
    }
  }

  if (!answer || answer.length < 2) {
    console.log('msgRes(no answer):', JSON.stringify(msgRes).slice(0, 1500))
    throw new Error('未收到有效文本回复')
  }

  const parsed = parseMarkdownTextAndImages(answer)
  return { answer: parsed.text, imageUrls: parsed.imageUrls, conversationId: convId, chatId }
}

function parseMarkdownTextAndImages(rawText) {
  const text = String(rawText || '')
  const imageUrls = []

  const imageRegex = /!\[[^\]]*\]\((https?:\/\/[^)]+)\)/g
  let m
  while ((m = imageRegex.exec(text)) !== null) {
    if (m[1]) imageUrls.push(m[1])
  }

  return {
    text,
    imageUrls: Array.from(new Set(imageUrls))
  }
}

async function tryFetchAnswerOnce(conversationId, chatId) {
  try {
    const msgPath = `/v3/chat/message/list?conversation_id=${encodeURIComponent(conversationId)}&chat_id=${encodeURIComponent(chatId)}`
    const msgRes = await cozeRequest({ method: 'GET', path: msgPath, timeoutMs: 6000 })

    if (msgRes.code !== 0) return null

    const answer = extractAnswerText(msgRes)
    if (!answer) return null

    return parseMarkdownTextAndImages(answer)
  } catch (e) {
    console.warn('tryFetchAnswerOnce failed:', e.message)
    return null
  }
}

async function fetchBetterAnswer(conversationId, chatId, baseAnswer) {
  let best = String(baseAnswer || '').trim()

  for (let i = 0; i < SHORT_ANSWER_RETRY_TIMES; i++) {
    await sleep(SHORT_ANSWER_RETRY_INTERVAL_MS)
    const rescue = await tryFetchAnswerOnce(conversationId, chatId)
    const txt = rescue && rescue.text ? String(rescue.text).trim() : ''
    if (txt && txt.length > best.length) {
      best = txt
    }
    if (best.length >= MIN_VALID_ANSWER_LEN) break
  }

  return best
}

function isTerminalStatus(status) {
  return ['completed', 'required_action', 'canceled', 'failed'].includes(status)
}

function extractAnswerText(payload) {
  if (!payload || typeof payload !== 'object') return ''

  const directCandidates = []
  if (typeof payload.answer === 'string' && payload.answer.trim()) directCandidates.push(payload.answer.trim())
  if (typeof payload.content === 'string' && payload.content.trim()) directCandidates.push(payload.content.trim())

  const listCandidates = []
  if (Array.isArray(payload.messages)) listCandidates.push(payload.messages)
  if (payload.data && Array.isArray(payload.data.messages)) listCandidates.push(payload.data.messages)
  if (payload.data && Array.isArray(payload.data)) listCandidates.push(payload.data)

  for (const list of listCandidates) {
    const best = pickBestAssistantMessage(list)
    if (best) directCandidates.push(best)
  }

  const bestDirect = pickBestText(directCandidates)
  return bestDirect || ''
}

function pickBestAssistantMessage(list) {
  if (!Array.isArray(list) || list.length === 0) return ''

  const textCandidates = list
    .filter((m) => {
      if (!m || m.role !== 'assistant') return false
      if (m.type && m.type !== 'answer') return false
      return typeof m.content === 'string' && m.content.trim()
    })
    .map(m => String(m.content).trim())

  return pickBestText(textCandidates)
}

function pickBestText(candidates = []) {
  if (!Array.isArray(candidates) || candidates.length === 0) return ''

  const cleaned = candidates
    .map(t => String(t || '').trim())
    .filter(Boolean)

  if (!cleaned.length) return ''

  const fillers = new Set(['好', '好的', '你好', '您好', '嗯', '嗯嗯', '呀', '哈', '哈哈'])

  const scored = cleaned.map((text) => {
    const len = text.length
    const isFiller = fillers.has(text)
    const hasSentence = /[。！？!?.]/.test(text)
    const score = (isFiller ? -1000 : 0) + len + (hasSentence ? 20 : 0)
    return { text, score }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored[0].text
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function normalizeError(err) {
  const message = (err && err.message) || '调用失败'

  if (err && err.errorType && err.errorCode) {
    return {
      errorType: err.errorType,
      errorCode: err.errorCode,
      message
    }
  }

  const lower = String(message).toLowerCase()

  if (lower.includes('conversation occupied') || lower.includes('another chat is currently active') || err?.cozeCode === 4016) {
    return { errorType: 'CONVERSATION_BUSY', errorCode: 'COZE_CONVERSATION_OCCUPIED', message }
  }

  if (lower.includes('超时') || lower.includes('timeout')) {
    return { errorType: 'TIMEOUT', errorCode: 'REQUEST_TIMEOUT', message }
  }

  if (lower.includes('http') || lower.includes('coze') || err?.httpStatus) {
    return { errorType: 'PROVIDER', errorCode: 'COZE_PROVIDER_ERROR', message }
  }

  if (lower.includes('network') || lower.includes('enotfound') || lower.includes('econnreset') || lower.includes('socket')) {
    return { errorType: 'NETWORK', errorCode: 'NETWORK_ERROR', message }
  }

  return { errorType: 'UNKNOWN', errorCode: 'UNKNOWN_ERROR', message }
}

function cozeRequest({ method, path, body, timeoutMs = 9000 }) {
  return new Promise((resolve, reject) => {
    const bodyString = body ? JSON.stringify(body) : ''

    const options = {
      hostname: COZE_HOST,
      port: 443,
      path,
      method,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      }
    }

    if (method !== 'GET') {
      options.headers['Content-Length'] = Buffer.byteLength(bodyString)
    }

    const req = https.request(options, (res) => {
      let raw = ''
      res.on('data', (chunk) => {
        raw += chunk.toString()
      })

      res.on('end', () => {
        if (res.statusCode !== 200) {
          return reject(new Error(`Coze HTTP ${res.statusCode}: ${raw.slice(0, 300)}`))
        }

        try {
          const json = JSON.parse(raw)
          resolve(json)
        } catch (e) {
          reject(new Error(`Coze 响应非 JSON: ${e.message}`))
        }
      })
    })

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Coze 请求超时(${timeoutMs}ms): ${method} ${path}`))
    })

    req.on('error', (err) => reject(err))

    if (method !== 'GET' && bodyString) {
      req.write(bodyString)
    }

    req.end()
  })
}
