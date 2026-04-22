// 云函数：语音对话
// 使用硅基流动 API，包含 ASR、LLM、TTS
const cloud = require('wx-server-sdk')
const axios = require('axios')
const FormData = require('form-data')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SILICON_FLOW_CONFIG = {
  apiKey: 'YOUR_API_KEY', 
  baseUrl: 'https://api.siliconflow.cn',
  asrModel: 'FunAudioLLM/SenseVoiceSmall',
  llmModel: 'Qwen/Qwen3-8B', 
  ttsModel: 'FunAudioLLM/CosyVoice2-0.5B',
  ttsVoice: 'FunAudioLLM/CosyVoice2-0.5B:david'
}

exports.main = async (event, context) => {
  const {
    audioBase64,  // 用户的语音 base64
    text,         // 如果是纯文本提问
    history = [], // 历史对话记录
    systemPrompt = '', // 系统提示词
    isFirstGreeting = false, // 是否是开场问候
    isClosing = false        // 是否是结束告别
  } = event
  
  try {
    let userText = text

    if (isFirstGreeting) {
      const greetText = text ;
      const audioBase64 = await tts(greetText);
      return { success: true, data: { userText: "", aiText: greetText, aiAudio: audioBase64 } };
    }

    if (isClosing) {
      const closeText = text ;
      const audioBase64 = await tts(closeText);
      return { success: true, data: { userText: "", aiText: closeText, aiAudio: audioBase64 } };
    }

    // 1. 如果有语音，先调用 ASR 识别成文本
    if (audioBase64) {
      // console.log('开始语音识别(ASR)...')
      userText = await asr(audioBase64)
      console.log('识别文本内容:', userText)
    }

    if (!userText) {
      return { success: false, error: '未能获取到输入内容' }
    }

    // 2. 将文本发送给 LLM 获取回答
    // console.log('开始大模型生成(LLM)...')
    const aiText = await llm(userText, history, systemPrompt)
    console.log('AI回复内容:', aiText)

    // 3. 将回答合成语音 (TTS)
    // console.log('开始语音合成(TTS)...')
    const aiAudioBase64 = await tts(aiText)
    // console.log('语音合成完成')

    return {
      success: true,
      data: {
        userText: userText,
        aiText: aiText,
        aiAudio: aiAudioBase64
      }
    }
  } catch (error) {
    console.error('语音对话整体流程失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// ==================== 1. ASR：语音识别 ====================
async function asr(base64Str) {
  try {
    const audioBuffer = Buffer.from(base64Str, 'base64')
    const formData = new FormData()
    
    formData.append('file', audioBuffer, {
      filename: 'audio.mp3',
      contentType: 'audio/mp3'
    })
    formData.append('model', SILICON_FLOW_CONFIG.asrModel)
    formData.append('language', 'zh') // 限制只识别中文

    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/audio/transcriptions`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${SILICON_FLOW_CONFIG.apiKey}`,
          'Content-Type': formData.getHeaders()['content-type']  
        },
        timeout: 30000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      }
    )
    
    return response.data.text 
  } catch (err) {
    console.error('ASR接口调用失败', err.response?.data || err.message)
    throw new Error('语音识别失败')
  }
}

// ==================== 2. LLM：大语言模型 ====================
async function llm(userText, history, systemPrompt) {
  try {
    const messages = [
      { role: 'system', content: systemPrompt }
    ]
    
    if (history && history.length > 0) {
      messages.push(...history)
    }
    
    messages.push({ role: 'user', content: userText })

    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/chat/completions`,
      {
        model: SILICON_FLOW_CONFIG.llmModel,
        messages: messages,
        max_tokens: 150,
        temperature: 0.7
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
  } catch (err) {
    console.error('LLM接口调用失败', err.response?.data || err.message)
    throw new Error('回复生成失败')
  }
}

// ==================== 3. TTS：语音合成 ====================
async function tts(aiText) {
  try {
    const inputText = `用阳光开朗的男生语气平稳地说 <|endofprompt|>${aiText}`
    
    const response = await axios.post(
      `${SILICON_FLOW_CONFIG.baseUrl}/v1/audio/speech`,
      {
        model: SILICON_FLOW_CONFIG.ttsModel,
        input: inputText,
        voice: SILICON_FLOW_CONFIG.ttsVoice,
        response_format: 'mp3',
        speed: 1.00,
        stream: false
      },
      {
        headers: {
          'Authorization': `Bearer ${SILICON_FLOW_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer',
        timeout: 30000
      }
    )
    
    return Buffer.from(response.data).toString('base64')
  } catch (err) {
    console.error('TTS接口调用失败', err.response?.data || err.message)
    throw new Error('语音合成失败')
  }
}