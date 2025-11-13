// 云函数：调用 Coze 语音通话
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// Coze 配置
const COZE_CONFIG = {
  botId: '7566200921123143743',
  apiKey: 'YOUR_COZE_PAT',
  apiUrl: 'https://api.coze.cn/v3/chat'
}

exports.main = async (event, context) => {
  const { audioBuffer, conversationId } = event
  const wxContext = cloud.getWXContext()
  
  if (!audioBuffer) {
    return {
      success: false,
      message: '音频数据不能为空'
    }
  }
  
  try {
    // 将音频数据转换为 Buffer
    const buffer = Buffer.from(audioBuffer)
    
    // 调用 Coze 语音通话 API
    const response = await callCozeVoiceAPI(buffer, wxContext.OPENID, conversationId)
    
    return {
      success: true,
      audioData: response.audioData,
      conversationId: response.conversationId,
      text: response.text
    }
  } catch (err) {
    console.error('语音通话失败', err)
    return {
      success: false,
      message: '语音通话失败: ' + err.message,
      error: err.message
    }
  }
}

// 调用 Coze 语音通话 API
function callCozeVoiceAPI(audioBuffer, userId, conversationId) {
  return new Promise((resolve, reject) => {
    // 构建请求数据（使用 multipart/form-data）
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substr(2, 9)
    
    let body = ''
    body += `--${boundary}\r\n`
    body += 'Content-Disposition: form-data; name="bot_id"\r\n\r\n'
    body += COZE_CONFIG.botId + '\r\n'
    
    body += `--${boundary}\r\n`
    body += 'Content-Disposition: form-data; name="user_id"\r\n\r\n'
    body += (userId || 'user_' + Date.now()) + '\r\n'
    
    if (conversationId) {
      body += `--${boundary}\r\n`
      body += 'Content-Disposition: form-data; name="conversation_id"\r\n\r\n'
      body += conversationId + '\r\n'
    }
    
    body += `--${boundary}\r\n`
    body += 'Content-Disposition: form-data; name="audio_file"; filename="audio.wav"\r\n'
    body += 'Content-Type: audio/wav\r\n\r\n'
    
    const bodyBuffer = Buffer.concat([
      Buffer.from(body),
      audioBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ])
    
    const options = {
      hostname: 'api.coze.cn',
      port: 443,
      path: '/v3/voice/chat',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COZE_CONFIG.apiKey}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuffer.length
      }
    }
    
    const req = https.request(options, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk.toString('binary')
      })
      
      res.on('end', () => {
        try {
          // 处理响应
          if (res.headers['content-type'] && res.headers['content-type'].includes('application/json')) {
            const jsonData = JSON.parse(data)
            if (jsonData.data && jsonData.data.audio) {
              resolve({
                audioData: Buffer.from(jsonData.data.audio, 'base64').toString('base64'),
                conversationId: jsonData.data.conversation_id || conversationId,
                text: jsonData.data.text || ''
              })
            } else {
              reject(new Error('无效的响应数据'))
            }
          } else {
            // 直接返回音频数据
            resolve({
              audioData: Buffer.from(data, 'binary').toString('base64'),
              conversationId: conversationId,
              text: ''
            })
          }
        } catch (e) {
          reject(e)
        }
      })
    })
    
    req.on('error', (e) => {
      reject(e)
    })
    
    req.write(bodyBuffer)
    req.end()
  })
}
