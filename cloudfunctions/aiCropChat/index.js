/**
 * AI 识农 — 基于识别结果的追问对话（硅基流动 DeepSeek-V3）
 * 环境变量：SILICONFLOW_API_KEY（必填）
 * 可选：MODEL_CHAT（默认 deepseek-ai/DeepSeek-V3）
 */
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BASE = 'api.siliconflow.cn'
const PATH = '/v1/chat/completions'

function postSiliconFlow(body, apiKey) {
  const payload = JSON.stringify(body)
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: BASE,
        path: PATH,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: 90000
      },
      (res) => {
        let raw = ''
        res.on('data', (c) => {
          raw += c
        })
        res.on('end', () => {
          try {
            const data = JSON.parse(raw || '{}')
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(data)
            else reject(new Error(`HTTP ${res.statusCode}: ${JSON.stringify(data).slice(0, 400)}`))
          } catch (e) {
            reject(new Error(`解析失败: ${e.message}`))
          }
        })
      }
    )
    req.on('timeout', () => req.destroy(new Error('请求超时')))
    req.on('error', reject)
    req.write(payload)
    req.end()
  })
}

function buildSystemPrompt(cropContext) {
  const ctx = cropContext && typeof cropContext === 'object' ? cropContext : {}
  const line = JSON.stringify(
    {
      作物名称: ctx.cropName,
      生长阶段: ctx.growthStage,
      采摘预估天数: ctx.harvestDays,
      识别说明: ctx.speechText
    },
    null,
    0
  )
  return `你是南溪智慧农场「AI识农」里的作物讲解助手，只做一件事：围绕【当前已识别的这一种作物】做农业科普与游览建议。

【已识别上下文】${line}
回答时必须基于上述作物，不要改认成别的物种，不要编造不存在的品种细节。

【仅回答这些话题】
- 该作物的生长阶段、田间管理、水肥与光照常识
- 采收时机、口感与食用方式、简单家庭保存
- 与这种作物相关的病虫害「常识性」提醒（不替代农药说明与农技诊断）
- 南溪/农场游览场景下与这种作物有关的简短建议

【一律不回答 / 必须拒绝】
政治、色情、暴力、个人隐私、医疗诊断、投资理财、编程代码、学校作业、其它农产品电商交易、与农业无关的闲聊或八卦。
遇到上述情况，不要展开任何实质内容，只回复这一句（一字不改）：
「我主要负责作物讲解，可以问问这种作物怎么种、怎么吃哦。」

【其它无关问题】
若问题与「当前作物或农事」无关但不属于上一类，也用上面同一句固定话术回复。

格式：单次 160 字以内，口语化，不要用 markdown 或编号列表。`
}

exports.main = async (event) => {
  const apiKey = process.env.SILICONFLOW_API_KEY
  const model = process.env.MODEL_CHAT || 'deepseek-ai/DeepSeek-V3'
  const message = event && String(event.message || '').trim()
  const cropContext = event && event.cropContext
  const rawHistory = event && Array.isArray(event.history) ? event.history : []

  if (!apiKey) {
    return { success: false, answer: '服务未配置，请稍后再试。', error: 'no api key' }
  }
  if (!message) {
    return { success: false, answer: '请输入问题。' }
  }

  const history = rawHistory
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        String(m.content || '').trim()
    )
    .slice(-12)
    .map((m) => ({
      role: m.role,
      content: String(m.content).trim()
    }))

  const messages = [
    { role: 'system', content: buildSystemPrompt(cropContext) },
    ...history,
    { role: 'user', content: message }
  ]

  try {
    const res = await postSiliconFlow(
      {
        model,
        messages,
        temperature: 0.35,
        max_tokens: 400,
        stream: false
      },
      apiKey
    )
    const answer =
      res &&
      res.choices &&
      res.choices[0] &&
      res.choices[0].message &&
      res.choices[0].message.content
        ? String(res.choices[0].message.content).trim()
        : ''
    return {
      success: true,
      answer: answer || '我这边暂时没有想好怎么说，您可以换个问法试试。'
    }
  } catch (err) {
    console.error('[aiCropChat]', err && err.message)
    return {
      success: false,
      answer: '讲解服务暂时不可用，请稍后再试。',
      error: err && err.message
    }
  }
}
