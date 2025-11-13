// 云函数：文本转语音（TTS）
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// Coze 配置
const COZE_CONFIG = {
  botId: '7566200921123143743',
  apiKey: 'YOUR_COZE_PAT'
}

exports.main = async (event, context) => {
  const { text, language = 'zh-CN' } = event
  
  if (!text) {
    return {
      success: false,
      message: '文本不能为空'
    }
  }
  
  try {
    // 调用 Coze TTS API
    const audioData = await callCozeTextToSpeech(text, language)
    
    return {
      success: true,
      audioData: audioData
    }
  } catch (err) {
    console.error('TTS 失败', err)
    return {
      success: false,
      message: 'TTS 失败: ' + err.message,
      error: err.message
    }
  }
}

// 调用 Coze 文本转语音 API
function callCozeTextToSpeech(text, language) {
  return new Promise((resolve, reject) => {
    const requestBody = JSON.stringify({
      text: text,
      voice_id: 'zh-CN-XiaoxiaoNeural',  // 中文女性语音
      rate: 1.0,
      pitch: 1.0
    })
    
    const options = {
      hostname: 'api.coze.cn',
      port: 443,
      path: '/v3/text_to_speech',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COZE_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    }
    
    const req = https.request(options, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk.toString('binary')
      })
      
      res.on('end', () => {
        try {
          // 如果响应是 JSON，解析它
          if (res.headers['content-type'] && res.headers['content-type'].includes('application/json')) {
            const jsonData = JSON.parse(data)
            if (jsonData.data && jsonData.data.audio) {
              resolve(Buffer.from(jsonData.data.audio, 'base64').toString('base64'))
            } else {
              reject(new Error('无效的响应数据'))
            }
          } else {
            // 直接返回音频数据
            resolve(Buffer.from(data, 'binary').toString('base64'))
          }
        } catch (e) {
          reject(e)
        }
      })
    })
    
    req.on('error', (e) => {
      reject(e)
    })
    
    req.write(requestBody)
    req.end()
  })
}
