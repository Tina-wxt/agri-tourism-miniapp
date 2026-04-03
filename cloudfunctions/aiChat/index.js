const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

function callDeepSeek(apiKey, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload)
    const req = https.request({
      hostname: 'api.deepseek.com',
      path: '/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 45000
    }, (res) => {
      let raw = ''
      res.on('data', chunk => { raw += chunk })
      res.on('end', () => {
        try {
          const data = JSON.parse(raw || '{}')
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(data)
          else reject(new Error(`DeepSeek HTTP ${res.statusCode}: ${JSON.stringify(data).slice(0, 300)}`))
        } catch (e) {
          reject(new Error(`DeepSeek响应解析失败: ${e.message}`))
        }
      })
    })
    req.on('timeout', () => req.destroy(new Error('DeepSeek请求超时')))
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

exports.main = async (event) => {
  const apiKey = process.env.DEEPSEEK_API_KEY
  const incoming = (event && Array.isArray(event.messages)) ? event.messages : []

  if (!apiKey) {
    return {
      success: false,
      reply: 'AI服务未配置，请联系管理员。',
      error: '未配置DEEPSEEK_API_KEY',
      funcVersion: 'aiChat-deepseek-v1'
    }
  }

  const messages = incoming
    .filter(m => m && m.role && m.content)
    .map(m => ({ role: String(m.role), content: String(m.content) }))

  if (!messages.length) {
    return {
      success: false,
      reply: '请先输入要调整的需求。',
      error: 'messages empty',
      funcVersion: 'aiChat-deepseek-v1'
    }
  }

  try {
    const dsRes = await callDeepSeek(apiKey, {
      model: 'deepseek-chat',
      messages,
      stream: false,
      temperature: 0.3,
      max_tokens: 1200
    })

    const reply = dsRes && dsRes.choices && dsRes.choices[0] && dsRes.choices[0].message
      ? String(dsRes.choices[0].message.content || '').trim()
      : ''

    return {
      success: true,
      reply: reply || '我已经收到你的需求，但本次没有生成可用内容，请再试一次。',
      funcVersion: 'aiChat-deepseek-v1'
    }
  } catch (err) {
    return {
      success: false,
      reply: 'AI服务暂时不可用，请稍后重试。',
      error: err && err.message ? err.message : 'aiChat failed',
      funcVersion: 'aiChat-deepseek-v1'
    }
  }
}
