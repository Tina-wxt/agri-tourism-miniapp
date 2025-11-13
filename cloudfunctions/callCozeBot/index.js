// 云函数：调用 Coze 智能体（南溪百事通）
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// Coze 配置
const COZE_CONFIG = {
  botId: '7566200921123143743',  // 南溪百事通 Bot ID
  apiKey: 'YOUR_COZE_PAT',  // Personal Access Token
  apiUrl: 'https://api.coze.cn/v3/chat'  // Coze API v3 地址
}

// 设置云函数超时时间为 120 秒（最大值）
exports.main = async (event, context) => {
  const { message, conversationId, isStream } = event
  const wxContext = cloud.getWXContext()
  
  if (!message) {
    return {
      success: false,
      message: '消息不能为空'
    }
  }
  
  try {
    // 如果请求流式响应，返回分块数据
    if (isStream) {
      const response = await callCozeAPIWithChunks(message, wxContext.OPENID, conversationId)
      return {
        success: true,
        data: response.content,
        conversationId: response.conversationId,
        chunks: response.chunks  // 返回分块数据
      }
    } else {
      const response = await callCozeAPI(message, wxContext.OPENID, conversationId)
      return {
        success: true,
        data: response.content,
        conversationId: response.conversationId
      }
    }
  } catch (err) {
    console.error('调用 Coze API 失败', err)
    return {
      success: false,
      message: '调用失败: ' + err.message,
      error: err.message
    }
  }
}

// 调用 Coze API v3（流式响应）
function callCozeAPI(userMessage, userId, conversationId) {
  return new Promise((resolve, reject) => {
    const https = require('https')
    
    // 构建请求数据
    const postData = JSON.stringify({
      bot_id: COZE_CONFIG.botId,
      user_id: userId || 'user_' + Date.now(),
      stream: true,  // 使用流式响应
      auto_save_history: true,
      additional_messages: [{
        role: 'user',
        content: userMessage,
        content_type: 'text'
      }]
    })
    
    // 构建请求路径（如果有 conversationId，添加到 query 参数）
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
        'Authorization': `Bearer ${COZE_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }
    
    const req = https.request(options, (res) => {
      let rawData = ''
      let aiResponse = ''
      let currentConversationId = conversationId
      
      res.on('data', (chunk) => {
        rawData += chunk.toString()
        
        // 解析流式数据（SSE 格式）
        const lines = rawData.split('\n')
        rawData = lines.pop() || '' // 保留未完成的行
        
        for (const line of lines) {
          if (line.startsWith('data:')) {
            const dataStr = line.substring(5).trim()
            
            // 跳过 [DONE] 标记
            if (dataStr === '"[DONE]"' || dataStr === '[DONE]') {
              continue
            }
            
            try {
              const data = JSON.parse(dataStr)
              
              // 保存 conversation_id
              if (data.conversation_id) {
                currentConversationId = data.conversation_id
              }
              
              // 拼接 answer 类型的增量消息
              if (data.type === 'answer' && data.content) {
                aiResponse += data.content
              }
            } catch (e) {
              // 忽略解析错误
            }
          } else if (line.startsWith('event:')) {
            const event = line.substring(6).trim()
            
            // 对话完成或失败时结束
            if (event === 'conversation.chat.completed') {
              // 流式响应结束，返回完整内容
              if (aiResponse) {
                resolve({
                  content: aiResponse,
                  conversationId: currentConversationId
                })
              }
            } else if (event === 'conversation.chat.failed' || event === 'error') {
              reject(new Error('对话处理失败'))
            } else if (event === 'done') {
              // 流结束
              if (aiResponse) {
                resolve({
                  content: aiResponse,
                  conversationId: currentConversationId
                })
              }
            }
          }
        }
      })
      
      res.on('end', () => {
        // 如果流结束但没有触发 completed 事件，仍然返回已收集的内容
        if (aiResponse) {
          resolve({
            content: aiResponse,
            conversationId: currentConversationId
          })
        } else {
          reject(new Error('未收到有效的 AI 回复'))
        }
      })
    })
    
    req.on('error', (e) => {
      reject(e)
    })
    
    req.write(postData)
    req.end()
  })
}

// 调用 Coze API v3（分块返回，用于流式显示）
function callCozeAPIWithChunks(userMessage, userId, conversationId) {
  return new Promise((resolve, reject) => {
    const https = require('https')
    
    // 构建请求数据
    const postData = JSON.stringify({
      bot_id: COZE_CONFIG.botId,
      user_id: userId || 'user_' + Date.now(),
      stream: true,
      auto_save_history: true,
      additional_messages: [{
        role: 'user',
        content: userMessage,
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
        'Authorization': `Bearer ${COZE_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }
    
    const req = https.request(options, (res) => {
      let rawData = ''
      let aiResponse = ''
      let currentConversationId = conversationId
      const chunks = []  // 存储分块数据
      
      res.on('data', (chunk) => {
        rawData += chunk.toString()
        
        // 解析流式数据（SSE 格式）
        const lines = rawData.split('\n')
        rawData = lines.pop() || ''
        
        for (const line of lines) {
          if (line.startsWith('data:')) {
            const dataStr = line.substring(5).trim()
            
            if (dataStr === '"[DONE]"' || dataStr === '[DONE]') {
              continue
            }
            
            try {
              const data = JSON.parse(dataStr)
              
              if (data.conversation_id) {
                currentConversationId = data.conversation_id
              }
              
              // 收集每个内容块
              if (data.type === 'answer' && data.content) {
                aiResponse += data.content
                // 每收到一个内容块就保存
                chunks.push({
                  content: data.content,
                  timestamp: Date.now()
                })
              }
            } catch (e) {
              // 忽略解析错误
            }
          } else if (line.startsWith('event:')) {
            const event = line.substring(6).trim()
            
            if (event === 'conversation.chat.completed' || event === 'done') {
              if (aiResponse) {
                resolve({
                  content: aiResponse,
                  conversationId: currentConversationId,
                  chunks: chunks  // 返回分块数据
                })
              }
            } else if (event === 'conversation.chat.failed' || event === 'error') {
              reject(new Error('对话处理失败'))
            }
          }
        }
      })
      
      res.on('end', () => {
        if (aiResponse) {
          resolve({
            content: aiResponse,
            conversationId: currentConversationId,
            chunks: chunks
          })
        } else {
          reject(new Error('未收到有效的 AI 回复'))
        }
      })
    })
    
    req.on('error', (e) => {
      reject(e)
    })
    
    req.write(postData)
    req.end()
  })
}

