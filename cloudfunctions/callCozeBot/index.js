// 云函数：调用 Coze 智能体 - 极简版本
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BOT_ID = '7566200921123143743'
const API_KEY = 'YOUR_COZE_PAT'  // 更新于 2025-12-27

// 主入口 - 极简逻辑
exports.main = async (event, context) => {
  console.log('=== 云函数被调用 ===')
  console.log('event 对象:', JSON.stringify(event, null, 2))
  console.log('event.message:', event.message)
  console.log('event.conversationId:', event.conversationId)
  
  const { message, conversationId } = event
  const wxContext = cloud.getWXContext()
  
  console.log('解构后 - 消息:', message, '会话ID:', conversationId)
  console.log('消息类型:', typeof message)
  console.log('消息是否为空:', !message)
  
  if (!message) {
    console.log('❌ 消息为空，返回错误')
    console.log('可能的原因：前端没有传递 message 参数')
    return { success: false, message: '消息不能为空' }
  }
  
  try {
    console.log('开始调用 Coze API...')
    const result = await callAPI(message, wxContext.OPENID, conversationId)
    console.log('API 调用成功，返回结果:', result)
    console.log('返回 data 长度:', result.data ? result.data.length : 0)
    return result
  } catch (err) {
    console.error('错误:', err.message)
    console.error('错误详情:', err)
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

    console.log('📤 准备发送请求到 Coze API')
    console.log('Bot ID:', BOT_ID)
    console.log('User ID:', userId || 'user_' + Date.now())
    console.log('Message:', message)
    console.log('Conversation ID:', conversationId || 'null')

    let path = '/v3/chat'
    if (conversationId) {
      path += `?conversation_id=${conversationId}`
    }

    console.log('请求路径:', path)
    console.log('请求体:', postData)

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
    
    console.log('请求选项:', JSON.stringify(options, null, 2))

    let resolved = false
    const req = https.request(options, (res) => {
      console.log('📥 HTTP 状态码:', res.statusCode)
      console.log('响应头:', JSON.stringify(res.headers, null, 2))
      
      // 如果状态码不是 200，可能有问题
      if (res.statusCode !== 200) {
        console.log('⚠️ 状态码异常！')
      }
      
      let buffer = ''
      let fullContent = ''
      let currentConvId = conversationId
      let answerCount = 0 // 计数 answer 事件
      let dataCount = 0 // 计数 data 事件
      let eventCount = 0 // 计数 event 事件
      let rawData = '' // 记录所有原始数据

      res.on('data', (chunk) => {
        const chunkStr = chunk.toString()
        rawData += chunkStr
        console.log('📦 收到数据块 #' + (dataCount + 1) + '，长度:', chunkStr.length, '累计长度:', rawData.length)
        console.log('数据块内容:', chunkStr.substring(0, 200))
        
        buffer += chunkStr
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.trim()) continue
          
          console.log('🔍 处理行:', line.substring(0, 150))

          // 监听 event 事件
          if (line.startsWith('event:')) {
            eventCount++
            const event = line.substring(6).trim()
            console.log(`收到第 ${eventCount} 个 event:`, event)
            // 只在收到 completed 事件时才返回，确保获取最后一个完整回复
            if (event === 'conversation.chat.completed') {
              if (!resolved && fullContent) {
                resolved = true
                console.log('✅ 收到 completed 事件，返回内容，长度:', fullContent.length, '答案数:', answerCount)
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
            dataCount++
            const dataStr = line.substring(5).trim()
            console.log(`收到第 ${dataCount} 个 data，内容:`, dataStr.substring(0, 100))
            
            if (dataStr === '[DONE]' || dataStr === '"[DONE]"') {
              console.log('收到 [DONE] 标记')
              continue
            }

            try {
              const json = JSON.parse(dataStr)
              console.log('JSON 解析成功，type:', json.type, 'conversation_id:', json.conversation_id)
              
              if (json.conversation_id) currentConvId = json.conversation_id
              if (json.type === 'answer' && json.content) {
                answerCount++
                // 简化逻辑：直接使用最新的 answer 内容
                fullContent = json.content
                console.log(`✅ 收到第 ${answerCount} 个 answer，内容长度:`, json.content.length, '前50字符:', json.content.substring(0, 50))
              }
            } catch (e) {
              console.log('JSON 解析失败:', e.message)
            }
          }
        }
      })

      res.on('end', () => {
        // 如果流结束但还没有 resolve，说明没有收到 completed 事件
        console.log('🏁 流结束')
        console.log('统计信息:', {
          resolved,
          fullContentLength: fullContent.length,
          answerCount,
          dataCount,
          eventCount,
          rawDataLength: rawData.length,
          conversationId: currentConvId
        })
        console.log('📄 完整原始数据 (前1000字符):', rawData.substring(0, 1000))
        console.log('📄 完整原始数据 (最后500字符):', rawData.substring(Math.max(0, rawData.length - 500)))
        
        if (!resolved) {
          if (fullContent) {
            resolved = true
            console.log('⚠️ 没有 completed 事件，但有内容，返回已收集内容，长度:', fullContent.length)
            resolve({
              success: true,
              data: fullContent,
              conversationId: currentConvId
            })
          } else {
            resolved = true
            console.log('❌ 流结束，没有收到任何 answer 内容')
            console.log('可能的原因：1) API返回错误 2) Bot未配置 3) API Key失效')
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

