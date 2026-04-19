/**
 * 文本转语音（TTS）
 * 使用硅基流动 OpenAPI /v1/audio/speech（与项目内 callSiliconFlow 一致，返回 mp3 二进制）
 * 环境变量：SILICONFLOW_API_KEY（与 aiCropRecognize / aiCropChat 相同）
 */
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SF_HOST = 'api.siliconflow.cn'
const SF_PATH = '/v1/audio/speech'

const TTS_BODY = {
  model: 'FunAudioLLM/CosyVoice2-0.5B',
  voice: 'FunAudioLLM/CosyVoice2-0.5B:claire',
  response_format: 'mp3',
  speed: 1.0,
  stream: false
}

exports.main = async (event) => {
  const text = event && String(event.text || '').trim()
  if (!text) {
    return { success: false, message: '文本不能为空' }
  }

  const apiKey = process.env.SILICONFLOW_API_KEY
  if (!apiKey) {
    return {
      success: false,
      message: '未配置 SILICONFLOW_API_KEY（请在云函数环境变量中配置，与 AI识农 相同）'
    }
  }

  try {
    const audioData = await siliconFlowTts(text, apiKey)
    return { success: true, audioData }
  } catch (err) {
    console.error('TTS 失败', err && err.message)
    return {
      success: false,
      message: 'TTS 失败: ' + ((err && err.message) || '未知错误'),
      error: err && err.message
    }
  }
}

function siliconFlowTts(text, apiKey) {
  const payload = JSON.stringify({
    ...TTS_BODY,
    input: text
  })

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: SF_HOST,
        path: SF_PATH,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: 60000
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          const buf = Buffer.concat(chunks)
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const ct = (res.headers['content-type'] || '').toLowerCase()
            if (ct.includes('application/json')) {
              try {
                const j = JSON.parse(buf.toString('utf8'))
                const msg =
                  j.message || j.msg || JSON.stringify(j).slice(0, 200)
                reject(new Error(msg || 'TTS 返回 JSON 错误'))
              } catch (e) {
                reject(new Error('TTS 响应异常'))
              }
              return
            }
            resolve(buf.toString('base64'))
            return
          }
          let errText = `HTTP ${res.statusCode}`
          try {
            const j = JSON.parse(buf.toString('utf8'))
            errText = j.message || j.msg || errText
          } catch (_) {
            errText = buf.toString('utf8').slice(0, 200) || errText
          }
          reject(new Error(errText))
        })
      }
    )
    req.on('timeout', () => req.destroy(new Error('TTS 请求超时')))
    req.on('error', reject)
    req.write(payload)
    req.end()
  })
}
