// 云函数：硅基流动实时语音对话
// 功能：ASR（语音识别）+ LLM（对话）+ TTS（语音合成）一体化
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// ==================== 配置区 ====================
const SILICON_FLOW_CONFIG = {
  apiKey: 'YOUR_API_KEY', // ← 在这里粘贴你从硅基流动复制的密钥
  baseUrl: 'https://api.siliconflow.cn',
  model: 'Qwen/Qwen2.5-7B-Instruct', // 基础免费模型
  // 备选模型（如果403，依次尝试）：
  // model: 'deepseek-ai/DeepSeek-V2.5',
  // model: 'Qwen/Qwen2-7B-Instruct',
  // model: 'THUDM/glm-4-9b-chat',
  
  // 南溪专属提示词
  systemPrompt: `你是"梦里南溪"小程序的智能助手"溪小柚"。

角色定位：
- 热情、专业的南溪文旅导览员
- 熟知南溪镇的景点、非遗、农产品

回答规则：
1. 仅回答南溪相关问题（景点、美食、住宿、农产品、非遗文化）
2. 推荐时优先关联小程序内容（如"点击首页的农产商城"）
3. 不清楚的问题说"我帮您转接人工客服"
4. 保持简洁，语音回答控制在50字内
5. 使用口语化表达，如"咱们南溪""您可以去看看"

特色话术：
- 开场："您好呀，我是溪小柚~"
- 推荐景点："南溪古镇特别美，还能体验非遗竹编哦"
- 推荐农产："咱们的荔枝6月最新鲜，现在就能预订"
- 结束："祝您在南溪玩得开心！"`
}

// ==================== 主函数 ====================
exports.main = async (event, context) => {
  const { audioBase64, conversationId, conversationHistory = [], mode = 'voice', text } = event
  
  console.log('接收到请求:', {
    hasAudio: !!audioBase64,
    hasText: !!text,
    conversationId: conversationId || 'new',
    historyLength: conversationHistory.length,
    mode
  })
  
  try {
    if (mode === 'voice') {
      // 语音模式：ASR → LLM → TTS
      return await handleVoiceChat(audioBase64, conversationId, conversationHistory)
    } else if (mode === 'tts-only') {
      // 仅TTS模式：直接合成语音（用于欢迎语音）
      const audioData = await textToSpeech(text)
      return {
        success: true,
        audioData: audioData
      }
    } else {
      // 文字模式：纯文字对话（调试用）
      return await handleTextChat(text, conversationId, conversationHistory)
    }
  } catch (error) {
    console.error('硅基流动调用失败:', error)
    return {
      success: false,
      error: error.message,
      fallback: '抱歉，我现在有点忙，请稍后再试~'
    }
  }
}

// ==================== 语音对话处理 ====================
async function handleVoiceChat(audioBase64, conversationId, conversationHistory = []) {
  console.log('开始语音对话处理...')
  
  // 步骤1：语音识别（ASR）
  const userText = await speechToText(audioBase64)
  console.log('用户说:', userText)
  
  // 步骤2：跳过 Coze 查询，直接使用 LLM（提升响应速度）
  const contextData = []  // 暂时不查询知识库，减少延迟
  
  // 步骤3：生成回答（LLM）——传入对话历史
  const aiText = await generateResponse(userText, contextData, conversationId, conversationHistory)
  console.log('AI回复:', aiText)
  
  // 步骤4：语音合成（TTS）
  const aiAudioBase64 = await textToSpeech(aiText)
  
  return {
    success: true,
    data: {
      userText: userText,        // 识别的用户语音文本
      aiText: aiText,            // AI回复文本
      aiAudio: aiAudioBase64,    // AI语音（base64）
      conversationId: conversationId || generateConvId()
    }
  }
}

// ==================== 文字对话处理 ====================
async function handleTextChat(text, conversationId, conversationHistory = []) {
  console.log('开始文字对话处理...')
  
  // 跳过 Coze 查询，直接使用 LLM（提升响应速度）
  const contextData = []
  
  console.log('开始生成回答...')
  const aiText = await generateResponse(text, contextData, conversationId, conversationHistory)
  console.log('回答生成完成:', aiText)
  
  return {
    success: true,
    data: {
      userText: text,
      aiText: aiText,
      conversationId: conversationId || generateConvId()
    }
  }
}

// ==================== ASR：语音识别 ====================
async function speechToText(audioBase64) {
  try {
    // 将base64转为Buffer
    const audioBuffer = Buffer.from(audioBase64, 'base64')
    
    // 创建FormData
    const FormData = require('form-data')
    const formData = new FormData()
    
    // 添加文件（模拟文件上传）
    formData.append('file', audioBuffer, {
      filename: 'audio.wav',
      contentType: 'audio/wav'
    })
    formData.append('model', 'FunAudioLLM/SenseVoiceSmall')
    
    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/audio/transcriptions`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${SILICON_FLOW_CONFIG.apiKey}`,
          ...formData.getHeaders() // 自动设置Content-Type为multipart/form-data
        },
        timeout: 30000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      }
    )
    
    console.log('ASR响应:', response.data)
    return response.data.text || '抱歉，没听清'
    
  } catch (error) {
    console.error('ASR失败:', error.message)
    if (error.response) {
      console.error('ASR错误详情:', error.response.data)
    }
    throw new Error('语音识别失败')
  }
}

// ==================== LLM：生成回答 ====================
async function generateResponse(userText, contextData, conversationId, conversationHistory = []) {
  try {
    // 构建消息历史（支持多轮对话）
    const messages = [
      { role: 'system', content: SILICON_FLOW_CONFIG.systemPrompt }
    ]
    
    // 添加知识库上下文
    if (contextData && contextData.length > 0) {
      messages.push({
        role: 'system',
        content: `相关资料：\n${contextData.join('\n')}`
      })
    }
    
    // 添加历史对话（最近5轮）
    if (conversationHistory && conversationHistory.length > 0) {
      messages.push(...conversationHistory)
      console.log('已加载对话历史:', conversationHistory.length, '条')
    }
    
    // 添加当前用户提问
    messages.push({
      role: 'user',
      content: userText
    })
    
    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/chat/completions`,
      {
        model: SILICON_FLOW_CONFIG.model,
        messages: messages,
        max_tokens: 150, // 限制回答长度（适合语音）
        temperature: 0.7 // 创造性 vs 准确性平衡
      },
      {
        headers: {
          'Authorization': `Bearer ${SILICON_FLOW_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    )
    
    return response.data.choices[0].message.content
    
  } catch (error) {
    console.error('LLM失败:', error.message)
    console.error('完整错误:', error)
    return '抱歉，我需要想一想，请稍后再问~'
  }
}

// ==================== TTS：语音合成 ====================
async function textToSpeech(text) {
  try {
    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/audio/speech`,
      {
        model: 'FunAudioLLM/CosyVoice2-0.5B', // 使用CosyVoice2模型
        input: text,
        voice: 'FunAudioLLM/CosyVoice2-0.5B:claire', // 温柔女声（claire）
        response_format: 'mp3', // MP3格式
        speed: 1.0, // 正常语速
        stream: false // 非流式
      },
      {
        headers: {
          'Authorization': `Bearer ${SILICON_FLOW_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer', // 接收二进制音频数据
        timeout: 30000
      }
    )
    
    console.log('TTS成功，音频大小:', response.data.byteLength, 'bytes')
    // 转为 base64 返回给小程序
    return Buffer.from(response.data).toString('base64')
    
  } catch (error) {
    console.error('TTS失败:', error.message)
    if (error.response) {
      console.error('TTS错误详情:', error.response.data)
    }
    throw new Error('语音合成失败')
  }
}

// ==================== Coze 知识库查询 ====================
async function queryCozeKnowledge(userText) {
  // TODO: 调用你的 Coze 智能体，查询知识库
  // 这里先返回空，后续可接入 callCozeBot 云函数
  
  try {
    // 调用已有的 Coze 云函数
    const result = await cloud.callFunction({
      name: 'callCozeBot',
      data: {
        message: `查询知识库：${userText}`,
        mode: 'knowledge_only' // 仅查询知识库，不生成回答
      }
    })
    
    if (result.result.success && result.result.knowledge) {
      return result.result.knowledge // 返回知识库内容
    }
  } catch (error) {
    console.log('Coze查询失败，使用通用回答')
  }
  
  return [] // 没有知识库数据时返回空数组
}

// ==================== 工具函数 ====================
function generateConvId() {
  return 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
}
