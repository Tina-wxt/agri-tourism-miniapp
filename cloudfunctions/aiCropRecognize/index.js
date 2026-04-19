/**
 * AI 识农 — 视觉识别（硅基流动 Qwen3-VL）
 * 环境变量：SILICONFLOW_API_KEY（必填）
 * 可选：MODEL_VISION（默认 Qwen/Qwen3-VL-8B-Instruct）
 */
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BASE = 'api.siliconflow.cn'
const PATH = '/v1/chat/completions'

const RECOGNIZE_SYSTEM = `你是「智慧农场·AI识农」的视觉识别模块，只服务于农田作物与园艺作物，不负责识别人物、建筑、车辆、动物、日用品等。

【必须先判断拍摄主体】
- isFarmCrop: 布尔值，必须为 true 或 false。
  - 仅当画面主体为：粮食/蔬菜/果树上的果实/茶园或大棚里的经济作物/田间可见的农作物植株或近景可辨的作物器官（如果实、叶菜）时，isFarmCrop 为 true。
  - 若主体为人像、宠物、道路、房屋、天空、室内杂物、纯风景无作物、模糊无法辨认、或明显不是农作物时，isFarmCrop 必须为 false。

当 isFarmCrop 为 false 时：
- cropName 填「非作物」
- growthStage、harvestDays、confidence 可填 null 或 0
- speechText 用一句友好中文说明：请对准田间作物、蔬菜或果实再拍（不要编造作物名）
- suggestedQuestions: 固定为 [] 空数组

当 isFarmCrop 为 true 时，再填写正常识别字段。

请只输出一个 JSON 对象（不要 markdown、不要代码围栏、不要其它说明），字段：
- isFarmCrop: 布尔
- cropName: 作物中文通用名；isFarmCrop 为 false 时为「非作物」
- growthStage: 生长阶段简述
- harvestDays: 数字或 null
- confidence: 0～1 的小数
- speechText: 口语播报；作物时类似「这是××，当前处于××，约 × 天后可采摘。」
- suggestedQuestions: 字符串数组，恰好 3 条；每条 6～22 字；须与本图作物、生长阶段强相关，角度互不相同（如长势/水肥、采收时机、品质挑选、食用或储存等）；非作物时必须为 []`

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
        timeout: 120000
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

function normalizeImageDataUrl(imageBase64) {
  const s = String(imageBase64 || '').replace(/\s+/g, '')
  if (!s) return ''
  if (/^data:image\//i.test(s)) return s
  return `data:image/jpeg;base64,${s}`
}

/** 优先 HTTPS 直链，避免在云函数内拼超大 base64 */
function buildImageUrlForVision(imageBase64) {
  const s = String(imageBase64 || '').trim()
  if (/^https?:\/\//i.test(s)) return s
  return normalizeImageDataUrl(s)
}


function extractJsonObject(text) {
  const t = String(text || '').trim()
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fence ? fence[1] : t
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(candidate.slice(start, end + 1))
  } catch (_) {
    return null
  }
}

/** 仅保留模型给出的快捷问法，去重后最多 3 条；兼容旧字段 suggestedQuestion */
function normalizeSuggestedQuestions(parsed) {
  let list = []
  if (Array.isArray(parsed.suggestedQuestions)) {
    list = parsed.suggestedQuestions
      .map((s) => String(s || '').trim())
      .filter(Boolean)
  }
  if (list.length === 0 && parsed.suggestedQuestion) {
    const one = String(parsed.suggestedQuestion).trim()
    if (one) list = [one]
  }
  const seen = new Set()
  const out = []
  for (const q of list) {
    if (seen.has(q)) continue
    seen.add(q)
    out.push(q)
    if (out.length >= 3) break
  }
  return out
}

exports.main = async (event) => {
  const apiKey = process.env.SILICONFLOW_API_KEY
  const model =
    process.env.MODEL_VISION || 'Qwen/Qwen3-VL-8B-Instruct'
  let imagePayload = event && event.imageBase64

  if (!apiKey) {
    return {
      success: false,
      message: '未配置 SILICONFLOW_API_KEY（请在云函数环境变量中配置硅基流动 Key）',
      funcVersion: 'siliconflow-v2'
    }
  }

  // 推荐：小程序先 uploadFile，只传 fileID；云内网下载再调模型，避免 callFunction 传巨型 base64 触发 -404012
  if (event && event.fileID) {
    try {
      const dl = await cloud.downloadFile({ fileID: event.fileID })
      if (dl && dl.fileContent && dl.fileContent.length) {
        imagePayload = dl.fileContent.toString('base64')
      }
    } catch (e) {
      console.error('[aiCropRecognize] downloadFile', e)
    }
  }

  if (!imagePayload) {
    return { success: false, message: '缺少图片数据', funcVersion: 'siliconflow-v2' }
  }

  const url = buildImageUrlForVision(imagePayload)
  if (!url || url.length < 20) {
    return { success: false, message: '图片数据无效', funcVersion: 'siliconflow-v2' }
  }

  const userContent = [
    {
      type: 'image_url',
      // low/auto 推理更快，真机上传大图时不易触发客户端轮询超时（-404012）
      image_url: { url, detail: 'low' }
    },
    {
      type: 'text',
      text: '请严格按系统规则判断是否为农作物主体，并只返回 JSON。'
    }
  ]

  try {
    const res = await postSiliconFlow(
      {
        model,
        messages: [
          { role: 'system', content: RECOGNIZE_SYSTEM },
          { role: 'user', content: userContent }
        ],
        temperature: 0.12,
        max_tokens: 512,
        stream: false
      },
      apiKey
    )

    const raw =
      res &&
      res.choices &&
      res.choices[0] &&
      res.choices[0].message &&
      res.choices[0].message.content
        ? String(res.choices[0].message.content)
        : ''

    const parsed = extractJsonObject(raw)
    if (!parsed || typeof parsed !== 'object') {
      return {
        success: false,
        message: '模型返回格式异常，请重试',
        funcVersion: 'siliconflow-v2'
      }
    }

    const isFarmCrop = parsed.isFarmCrop
    const notCrop =
      isFarmCrop === false ||
      isFarmCrop === 'false' ||
      isFarmCrop === 0 ||
      isFarmCrop === '0'
    if (notCrop) {
      const tip =
        String(parsed.speechText || '').trim() ||
        '请对准田间作物、蔬菜或果实再拍一张。'
      return {
        success: false,
        message: tip,
        code: 'NOT_FARM_CROP',
        funcVersion: 'siliconflow-v2'
      }
    }

    // 旧模型可能未返回 isFarmCrop：若作物名明显表示「非作物」，仍拒绝
    if (isFarmCrop === undefined || isFarmCrop === null) {
      const cn0 = String(parsed.cropName || '').trim()
      if (/非作物|非农作物|不是作物|不是农作物|无法识别作物|未检测到作物/i.test(cn0)) {
        return {
          success: false,
          message:
            String(parsed.speechText || '').trim() ||
            '请对准田间作物、蔬菜或果实再拍一张。',
          code: 'NOT_FARM_CROP',
          funcVersion: 'siliconflow-v2'
        }
      }
    }

    const cropName = String(parsed.cropName || '未知作物').trim()
    const growthStage = String(parsed.growthStage || '未知阶段').trim()
    let harvestDays = parsed.harvestDays
    if (harvestDays != null && typeof harvestDays !== 'number') {
      const n = parseInt(String(harvestDays), 10)
      harvestDays = Number.isFinite(n) ? n : null
    }
    const confidence = parsed.confidence
    let confStr = '0.00'
    if (typeof confidence === 'number' && !Number.isNaN(confidence)) {
      confStr = confidence.toFixed(2)
    } else {
      const c = parseFloat(confidence)
      confStr = Number.isFinite(c) ? c.toFixed(2) : '0.00'
    }

    const speechText =
      String(parsed.speechText || '').trim() ||
      `这是${cropName}，当前处于${growthStage}，约 ${
        harvestDays != null ? harvestDays : '若干'
      } 天后可采摘。`

    const suggestedQuestions = normalizeSuggestedQuestions(parsed)

    return {
      success: true,
      cropName,
      growthStage,
      harvestDays,
      confidence: confStr,
      speechText,
      suggestedQuestions,
      source: 'siliconflow-vision',
      funcVersion: 'siliconflow-v2'
    }
  } catch (err) {
    console.error('[aiCropRecognize]', err && err.message)
    return {
      success: false,
      message: (err && err.message) || '识别服务异常',
      funcVersion: 'siliconflow-v2'
    }
  }
}
