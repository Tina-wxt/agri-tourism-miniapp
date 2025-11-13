// 云函数：调用 Coze 智能体 - 极简版本
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BOT_ID = '7566200921123143743'
const API_KEY = 'YOUR_COZE_PAT'

// 主入口 - 极简逻辑
exports.main = async (event, context) => {
  const { message, conversationId } = event
  const wxContext = cloud.getWXContext()
  
  if (!message) {
    return { success: false, message: '消息不能为空' }
  }
  
  try {
    const result = await callAPI(message, wxContext.OPENID, conversationId)
    return result
  } catch (err) {
    console.error('错误:', err.message)
    return { success: false, message: err.message }
  }
}

// 极简 API 调用 - 等待 completed 事件后返回
function callAPI(message, userId, conversationId) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      bot_id: BOT_ID,
      user_id: userId || 'user_' + Date.now(),
      stream: true,
      auto_save_history: true,
      additional_messages: [{
        role: 'user',
        content: message,
        content_type: 'text'
      }]
    })

    let path = '/v3/chat'
    if (conversationId) {
      path += `?conversation_id=${conversationId}`
    }

    const options = {
      hostname: 'api.coze.cn',
      port: 443,
      path: path,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }

    let resolved = false
    const req = https.request(options, (res) => {
      let buffer = ''
      let fullContent = ''
      let currentConvId = conversationId
      let answerCount = 0 // 计数 answer 事件

      res.on('data', (chunk) => {
        buffer += chunk.toString()
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.trim()) continue

          // 监听 event 事件
          if (line.startsWith('event:')) {
            const event = line.substring(6).trim()
            // 只在收到 completed 事件时才返回，确保获取最后一个完整回复
            if (event === 'conversation.chat.completed') {
              if (!resolved && fullContent) {
                resolved = true
                console.log('收到 completed 事件，返回内容，长度:', fullContent.length, '答案数:', answerCount)
                resolve({
                  success: true,
                  data: fullContent,
                  conversationId: currentConvId
                })
              }
            }
          }

          // 解析数据
          if (line.startsWith('data:')) {
            const dataStr = line.substring(5).trim()
            if (dataStr === '[DONE]' || dataStr === '"[DONE]"') continue

            try {
              const json = JSON.parse(dataStr)
              if (json.conversation_id) currentConvId = json.conversation_id
              if (json.type === 'answer' && json.content) {
                answerCount++
                // 关键修复：每次收到新的 answer，都重置 fullContent（只保留最后一个完整回复）
                // 这样可以避免多个 answer 事件导致的重复
                if (answerCount === 1) {
                  fullContent = json.content
                } else {
                  // 如果已经有内容，检查是否是重复的
                  if (!fullContent.includes(json.content)) {
                    fullContent = json.content // 替换为新的内容
                  }
                }
              }
            } catch (e) {}
          }
        }
      })

      res.on('end', () => {
        // 如果流结束但还没有 resolve，说明没有收到 completed 事件
        if (!resolved) {
          if (fullContent) {
            resolved = true
            console.log('流结束，返回已收集内容，长度:', fullContent.length)
            resolve({
              success: true,
              data: fullContent,
              conversationId: currentConvId
            })
          } else {
            resolved = true
            reject(new Error('未收到回复'))
          }
        }
      })

      res.on('error', (err) => {
        if (!resolved) {
          resolved = true
          reject(err)
        }
      })
    })

    req.on('error', (err) => {
      if (!resolved) {
        resolved = true
        reject(err)
      }
    })

    req.write(postData)
    req.end()
  })
}

