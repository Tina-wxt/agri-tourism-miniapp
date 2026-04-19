// pages/ai-assistant/ai-assistant.js
const { XI_XIAOYOU_IMAGES, getRandomDialog, getImageByScene, getDialogByScene } = require('../../utils/xiXiaoyouConfig');

const QUICK_FALLBACK_REPLY = {
  scenic: '你好呀！我是你的水乡向导「溪山云境」🌊。普宁推荐优先看这几处：1）南溪水乡（核心水乡风貌）2）武略第（潮汕传统建筑与红色文化）3）洪阳古镇（历史文化名镇）4）白坑湖湿地公园（傍晚景色佳）5）《英歌情》剧场（非遗演出体验）。你可在小程序用【AR导览】和【智能规划】继续查看路线与详情。',
  product: '呀，这位朋友你问对啦！普宁特色农产推荐：1）南溪荔枝（6-7月，清甜多汁）2）南溪芡实（8-9月鲜货，干货全年）3）南溪青橄榄（10-11月，回甘明显）。可直接在「溪山云境」小程序【商城】选购，支持便捷下单与配送。',
  heritage: '呀，普宁非遗与民俗活动很精彩🌊。推荐关注：1）普宁英歌文化活动 2）古村落观光（德安里等）3）端午赛龙舟 4）横溪龙民俗活动 5）潮乐、木偶戏、工夫茶等非遗体验。实时安排请在小程序【活动专区】查看最新时间。',
  navigation: '欢迎来普宁南溪🌊。一日路线建议：上午南溪水乡游船+古村漫步；下午南溪现代农业产业园体验采摘；傍晚在小程序【商城】选购特产邮寄回家。出行建议自驾先到“南溪镇人民政府”，再用小程序【景点页-一键导航】逐点前往。'
}

Page({
  data: {
    messages: [],
    inputValue: '',
    scrollIntoView: '',
    loading: false,
    conversationId: null,  // 用于保持对话上下文
    quickFallbackType: '',
    currentChatId: null,   // 当前对话ID
    chatTitle: '',         // 当前对话标题
    showHistoryMenu: false, // 是否显示历史记录菜单
    chatHistory: [],        // 历史记录列表
    showWelcomeAnimation: true, // 显示欢迎动画
    xiXiaoyouImage: XI_XIAOYOU_IMAGES.avatar, // 溪小柚头像
    isVoiceCalling: false,  // 是否正在语音通话
    recorderManager: null,  // 录音管理器
    audioContext: null,     // 音频播放器
    pendingCropContext: null
  },

  onLoad(options) {
    const isFirstTime = !options.fromFloat;
    const mode = String(options.mode || '')
    const cropName = decodeURIComponent(options.cropName || '')
    const growthStage = decodeURIComponent(options.growthStage || '')
    const harvestDays = decodeURIComponent(options.harvestDays || '')
    const imagePath = decodeURIComponent(options.imagePath || '')

    this.pendingCropContext = mode === 'crop-recognition'
      ? { cropName, growthStage, harvestDays, imagePath }
      : null
    
    // 创建新对话
    this.startNewChat()
    // 加载历史记录列表
    this.loadHistoryList()
    
    // 初始化录音管理器
    this.initRecorder()
    
    if (this.pendingCropContext) {
      this.injectCropRecognitionMessage(this.pendingCropContext)
      this.pendingCropContext = null
    }

    if (!isFirstTime) {
      this.setData({ showWelcomeAnimation: false });
    }
  },

  // 关闭欢迎动画
  closeWelcomeAnimation() {
    this.setData({ showWelcomeAnimation: false });
  },

  onShow() {
    // 每次显示时刷新历史记录列表
    this.loadHistoryList()
    // AI助手页面隐藏悬浮按钮
    const app = getApp()
    app.globalData.showAIFloat = false
  },

  onHide() {
    // 离开AI助手页面显示悬浮按钮
    const app = getApp()
    app.globalData.showAIFloat = true
  },

  onUnload() {
    // 卸载时也显示悬浮按钮
    const app = getApp()
    app.globalData.showAIFloat = true
  },

  // 生成欢迎消息的rich-text nodes
  generateWelcomeMessageNodes() {
    return [
      { type: 'text', text: '您好！我是南溪百事通🏮\n\n我能够精准回答关于广东省南溪镇的各类问题：\n' },
      { 
        type: 'node', 
        name: 'img', 
        attrs: { src: '/images/景点.png', style: 'width: 20px; height: 20px; vertical-align: middle; margin-right: 4px; display: inline-block;' } 
      },
      { type: 'text', text: ' 景点推荐与历史故事\n' },
      { 
        type: 'node', 
        name: 'img', 
        attrs: { src: '/images/农产品.png', style: 'width: 20px; height: 20px; vertical-align: middle; margin-right: 4px; display: inline-block;' } 
      },
      { type: 'text', text: ' 特色农产品介绍\n' },
      { 
        type: 'node', 
        name: 'img', 
        attrs: { src: '/images/非遗.png', style: 'width: 20px; height: 20px; vertical-align: middle; margin-right: 4px; display: inline-block;' } 
      },
      { type: 'text', text: ' 非遗活动信息\n' },
      { 
        type: 'node', 
        name: 'img', 
        attrs: { src: '/images/导航.png', style: 'width: 20px; height: 20px; vertical-align: middle; margin-right: 4px; display: inline-block;' } 
      },
      { type: 'text', text: ' 文旅导航指引\n\n有什么想了解的吗？' }
    ]
  },

  // 开始新对话
  startNewChat() {
    const chatId = Date.now().toString()
    this.setData({
      currentChatId: chatId,
      chatTitle: this.generateChatTitle()
    })
    
    // 添加欢迎消息
    this.addMessage({
      type: 'ai',
      content: '您好！我是南溪百事通🏮\n\n我能够精准回答关于广东省南溪镇的各类问题：\n🏞 景点推荐与历史故事\n🍎 特色农产品介绍\n🎭 非遗活动信息\n🧭 文旅导航指引\n\n有什么想了解的吗？',
      isRichText: true,
      liked: false
    })
  },

  injectCropRecognitionMessage(context) {
    const cropName = context && context.cropName ? context.cropName : '生菜'
    const growthStage = context && context.growthStage ? context.growthStage : '生长期'
    const harvestDays = context && context.harvestDays ? context.harvestDays : '5'
    const text = `这是${cropName}，当前处于${growthStage}，约${harvestDays}天后可采摘。你可以继续问我它的光照、水肥和采收建议。`

    this.addMessage({
      type: 'ai',
      content: text,
      originalUserQuery: `识别农作物：${cropName}`,
      liked: false,
      isCropRecognition: true,
      cropContext: {
        cropName,
        growthStage,
        harvestDays,
        imagePath: context && context.imagePath ? context.imagePath : ''
      }
    })

    this.setData({
      conversationId: this.data.conversationId || `crop_${Date.now()}`
    })

    wx.showToast({
      title: '已识别并播报',
      icon: 'success'
    })
  },

  // 生成对话标题
  generateChatTitle() {
    const date = new Date()
    const month = date.getMonth() + 1
    const day = date.getDate()
    const hours = date.getHours()
    const minutes = date.getMinutes()
    return `${month}月${day}日 ${hours}:${minutes < 10 ? '0' + minutes : minutes} 的对话`
  },

  // 加载历史对话
  loadHistoryChat(chatId) {
    try {
      const chatHistory = wx.getStorageSync('chatHistory') || []
      const chat = chatHistory.find(item => item.chatId === chatId)
      
      if (chat) {
        // 确保消息有必要的属性
        const messages = chat.messages.map(msg => {
          if (msg.type === 'ai') {
            return {
              ...msg,
              liked: msg.liked || false,
              originalUserQuery: msg.originalUserQuery || ''
            }
          }
          return msg
        })
        
        this.setData({
          currentChatId: chatId,
          messages: messages,
          chatTitle: chat.title,
          conversationId: chat.conversationId
        }, () => {
          // 滚动到最新消息
          if (messages.length > 0) {
            const lastMsg = messages[messages.length - 1]
            this.setData({
              scrollIntoView: lastMsg.id
            })
          }
        })
        
        wx.showToast({
          title: '已加载对话',
          icon: 'success',
          duration: 1500
        })
      } else {
        wx.showToast({
          title: '对话记录不存在',
          icon: 'none'
        })
        this.startNewChat()
      }
    } catch (error) {
      console.error('加载历史对话失败', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      this.startNewChat()
    }
  },

  // 保存当前对话到历史
  saveToHistory() {
    try {
      if (this.data.messages.length <= 1) {
        return // 只有欢迎消息，不保存
      }

      const chatHistory = wx.getStorageSync('chatHistory') || []
      
      // 查找是否已存在当前对话
      const existingIndex = chatHistory.findIndex(
        item => item.chatId === this.data.currentChatId
      )
      
      const chatData = {
        chatId: this.data.currentChatId,
        title: this.data.chatTitle,
        messages: this.data.messages,
        conversationId: this.data.conversationId,
        updateTime: Date.now(),
        // 使用第一条用户消息作为摘要
        summary: this.getFirstUserMessage()
      }
      
      if (existingIndex >= 0) {
        // 更新已存在的对话
        chatHistory[existingIndex] = chatData
      } else {
        // 添加新对话
        chatHistory.unshift(chatData)
      }
      
      // 只保留最近50条对话
      const limitedHistory = chatHistory.slice(0, 50)
      
      wx.setStorageSync('chatHistory', limitedHistory)
    } catch (error) {
      console.error('保存对话历史失败', error)
    }
  },

  // 获取第一条用户消息作为摘要
  getFirstUserMessage() {
    const userMessage = this.data.messages.find(msg => msg.type === 'user')
    if (userMessage) {
      const content = userMessage.content
      return content.length > 30 ? content.substring(0, 30) + '...' : content
    }
    return '新对话'
  },

  // 添加消息
  addMessage(message) {
    const messages = this.data.messages
    const msgId = `msg-${Date.now()}`
    
    messages.push({
      id: msgId,
      ...message,
      time: this.formatTime(new Date())
    })
    
    this.setData({
      messages: messages,
      scrollIntoView: msgId
    })
  },

  // 格式化时间
  formatTime(date) {
    const h = date.getHours()
    const m = date.getMinutes()
    return `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`
  },

  // 解析云函数错误信息（用于日志，不直接给用户展示）
  parseCloudError(res, error) {
    const result = (res && res.result) || {}
    const parts = []

    if (result.message) parts.push(`message=${result.message}`)
    if (result.cozeCode !== undefined) parts.push(`cozeCode=${result.cozeCode}`)
    if (result.cozeMsg) parts.push(`cozeMsg=${result.cozeMsg}`)
    if (result.stage) parts.push(`stage=${result.stage}`)
    if (result.status) parts.push(`status=${result.status}`)
    if (result.httpStatus) parts.push(`httpStatus=${result.httpStatus}`)
    if (error && error.errMsg) parts.push(`errMsg=${error.errMsg}`)

    return parts.join(' | ') || '服务繁忙，请稍后再试'
  },

  // 面向用户的友好错误文案（避免暴露底层 message）
  getFriendlyErrorMessage(res, error) {
    const result = (res && res.result) || {}
    const errorType = result.errorType
    const detail = String(result.message || (error && error.errMsg) || '').toLowerCase()

    if (errorType === 'CONVERSATION_BUSY' || detail.includes('conversation occupied') || detail.includes('another chat is currently active') || result.cozeCode === 4016) {
      return '上一条消息还在处理中，请稍等几秒后再试，或点击“新对话”。'
    }

    if (errorType === 'TIMEOUT' || detail.includes('超时') || detail.includes('timeout')) {
      return '响应稍慢，请稍后重试。'
    }

    if (errorType === 'NETWORK' || detail.includes('network') || detail.includes('fail')) {
      return '网络不稳定，请检查网络后重试。'
    }

    if (errorType === 'BAD_REQUEST') {
      return '输入内容有误，请检查后重试。'
    }

    return '暂时没有获取到有效回复，请稍后再试。'
  },

  // 从 Markdown 文本提取图片 URL（兜底：防止云函数未返回 imageUrls）
  extractImageUrls(rawText) {
    const text = String(rawText || '')
    const urls = []
    const reg = /!\[[^\]]*\]\((https?:\/\/[^)]+)\)/g
    let match
    while ((match = reg.exec(text)) !== null) {
      if (match[1]) urls.push(match[1])
    }
    return Array.from(new Set(urls))
  },

  // 清洗 AI 文本：去掉 Markdown 强调符号与图片语法，避免原始标记直出
  sanitizeAIText(rawText) {
    let text = String(rawText || '')

    // 1) 图片语法：![alt](url) -> [图片: alt]，若 alt 为空则 [图片]
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt) => {
      const label = (alt || '').trim()
      return label ? `[图片: ${label}]` : '[图片]'
    })

    // 2) 链接语法：[title](url) -> title（避免显示超长签名链接）
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')

    // 3) 去掉加粗/斜体符号
    text = text.replace(/\*\*([^*]+)\*\*/g, '$1')
    text = text.replace(/__([^_]+)__/g, '$1')
    text = text.replace(/\*([^*]+)\*/g, '$1')
    text = text.replace(/_([^_]+)_/g, '$1')

    // 4) 去掉连续多余空行
    text = text.replace(/\n{3,}/g, '\n\n').trim()

    return text
  },

  // 打字机显示（注意：这是“展示流式”，不是网络真流式）
  async typewriterUpdate(aiMessageIndex, fullText) {
    const text = String(fullText || '')
    const messages = this.data.messages
    if (!messages[aiMessageIndex]) return

    const step = 4
    for (let i = step; i <= text.length; i += step) {
      messages[aiMessageIndex].content = text.slice(0, i)
      this.setData({ messages })
      await new Promise(resolve => setTimeout(resolve, 16))
    }

    messages[aiMessageIndex].content = text
    messages[aiMessageIndex].isStreaming = false
    this.setData({ messages })
  },

  // 将 AI 返回的外链图片转存到云存储（不占用本地）
  async persistAIImagesToCloud(aiMessageIndex, imageUrls, conversationId, chatId) {
    const urls = Array.isArray(imageUrls) ? imageUrls.filter(Boolean) : []
    if (!urls.length) return

    try {
      const saveRes = await wx.cloud.callFunction({
        name: 'saveAiImageToCloud',
        data: {
          imageUrls: urls,
          conversationId: conversationId || this.data.conversationId || '',
          chatId: chatId || ''
        }
      })

      const result = (saveRes && saveRes.result) || {}
      const items = Array.isArray(result.images) ? result.images : []
      const successItems = items.filter(i => i && i.success && i.fileID)
      if (!successItems.length) return

      const messages = this.data.messages
      if (!messages[aiMessageIndex]) return

      messages[aiMessageIndex].cloudImages = successItems.map(i => ({
        fileID: i.fileID,
        sourceUrl: i.sourceUrl || ''
      }))

      this.setData({ messages })
      this.saveToHistory()
    } catch (e) {
      console.warn('图片转存云存储失败:', e)
    }
  },

  // 输入框变化
  onInputChange(e) {
    this.setData({
      inputValue: e.detail.value
    })
  },

  // 发送消息
  async sendMessage() {
    if (this.data.loading) {
      wx.showToast({
        title: '上一条消息还在处理中',
        icon: 'none'
      })
      return
    }

    const content = this.data.inputValue.trim()
    const cropContext = this.getLastCropContext()
    
    if (!content) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      })
      return
    }

    const cropFollowUp = this.normalizeCropFollowUpText(content)

    // 添加用户消息
    this.addMessage({
      type: 'user',
      content: content
    })

    if (cropFollowUp) {
      this.addMessage({
        type: 'ai',
        content: cropFollowUp,
        originalUserQuery: content,
        liked: false,
        isCropRecognition: true,
        cropContext: this.getLastCropContext()
      })
      this.setData({ loading: false, inputValue: '' })
      this.saveToHistory()
      return
    }

    // 清空输入框
    this.setData({
      inputValue: '',
      loading: true
    })

    // 先添加一个空的 AI 消息（用于流式更新）
    const aiMessageIndex = this.data.messages.length
    this.addMessage({
      type: 'ai',
      content: '',
      originalUserQuery: content,
      liked: false,
      isStreaming: true  // 标记为流式消息
    })

    // 调用 Coze API - 极简逻辑
    try {
      console.log('=== 准备调用云函数 ===')
      console.log('消息内容 (content):', content)
      console.log('消息长度:', content.length)
      console.log('消息类型:', typeof content)
      console.log('会话ID:', this.data.conversationId)
      console.log('传递的参数:', {
        message: content,
        conversationId: this.data.conversationId
      })
      
      const res = await wx.cloud.callFunction({
        name: 'callCozeBot',
        timeout: 60000,
        data: {
          message: content,
          conversationId: this.data.conversationId
        }
      })

      console.log('云函数返回结果:', res)
      console.log('requestID:', res && res.requestID)
      console.log('result:', res.result)

      const messages = this.data.messages
      if (messages[aiMessageIndex]) {
        const userQuery = messages[aiMessageIndex].originalUserQuery || ''
        const ok = res && res.result && res.result.success
        let rawResponseContent = ok && res.result.data ? String(res.result.data) : ''
        let responseContent = rawResponseContent
          ? this.sanitizeAIText(rawResponseContent)
          : ''


        if (!ok || !responseContent) {
          const errorDetail = this.parseCloudError(res)
          const userTip = this.getFriendlyErrorMessage(res)
          console.log('⚠️ 返回异常，错误详情:', errorDetail)

          const fallbackType = this.data.quickFallbackType || this.inferFallbackType(userQuery)
          const fallbackText = this.getQuickFallbackText(fallbackType)
          const finalText = fallbackText || `抱歉，${userTip}`

          messages[aiMessageIndex].content = finalText
          messages[aiMessageIndex].isStreaming = false

          const recommendations = this.getRecommendations(userQuery)
          if (recommendations.length > 0) {
            messages[aiMessageIndex].recommendations = recommendations
            messages[aiMessageIndex].recommendType = this.getRecommendType(userQuery)
          }

          this.setData({ messages, loading: false, quickFallbackType: '' })
          this.saveToHistory()
          return
        }

        console.log('设置内容，长度:', responseContent.length)

        // 先写入推荐信息，再做打字机展示
        const recommendations = this.getRecommendations(userQuery)
        if (recommendations.length > 0) {
          messages[aiMessageIndex].recommendations = recommendations
          messages[aiMessageIndex].recommendType = this.getRecommendType(userQuery)
        }

        this.setData({
          messages,
          loading: false,
          quickFallbackType: '',
          conversationId: (res.result && res.result.conversationId) || this.data.conversationId
        })

        await this.typewriterUpdate(aiMessageIndex, responseContent)

        // 异步转存 AI 返回图片到云存储（不阻塞主回复）
        const cloudImageUrls = (res && res.result && res.result.imageUrls) || []
        const fallbackImageUrls = this.extractImageUrls(rawResponseContent)
        const imageUrls = cloudImageUrls.length > 0 ? cloudImageUrls : fallbackImageUrls

        this.persistAIImagesToCloud(
          aiMessageIndex,
          imageUrls,
          (res.result && res.result.conversationId) || this.data.conversationId,
          (res.result && res.result.chatId) || ''
        )
      }

      this.saveToHistory()
    } catch (error) {
      console.error('调用失败', error)
      console.error('错误详情:', error.errMsg)
      const messages = this.data.messages
      if (messages[aiMessageIndex]) {
        const errorDetail = this.parseCloudError(null, error)
        const userTip = this.getFriendlyErrorMessage(null, error)
        console.log('⚠️ 调用失败详情:', errorDetail)

        const userQuery = messages[aiMessageIndex].originalUserQuery || ''
        const cropContext = this.getLastCropContext()
        const fallbackType = this.data.quickFallbackType || this.inferFallbackType(userQuery)
        const fallbackText = cropContext
          ? `这是${cropContext.cropName}，当前处于${cropContext.growthStage}，约${cropContext.harvestDays}天后可采摘。`
          : this.getQuickFallbackText(fallbackType)
        const finalText = fallbackText || `抱歉，${userTip}`

        messages[aiMessageIndex].content = finalText
        messages[aiMessageIndex].isStreaming = false

        const recommendations = this.getRecommendations(userQuery)
        if (recommendations.length > 0) {
          messages[aiMessageIndex].recommendations = recommendations
          messages[aiMessageIndex].recommendType = this.getRecommendType(userQuery)
        }

        this.setData({ messages, loading: false, quickFallbackType: '' })
      }
      this.saveToHistory()
    }
  },

  // 获取推荐类型
  getRecommendType(userQuery) {
    const query = userQuery.toLowerCase()
    if (query.includes('农产品') || query.includes('特色') || query.includes('产品')) {
      return 'product'
    } else if (query.includes('景点') || query.includes('景区') || query.includes('旅游')) {
      return 'scenic'
    } else if (query.includes('活动') || query.includes('非遗') || query.includes('文化')) {
      return 'heritage'
    }
    return 'product'
  },

  // 获取推荐内容
  getRecommendations(userQuery) {
    const appData = require('../../utils/appData')
    const recommendType = this.getRecommendType(userQuery)
    let recommendations = []

    if (recommendType === 'product') {
      // 推荐农产品
      recommendations = appData.products.slice(0, 2).map(item => ({
        ...item,
        recommendType: 'product'
      }))
    } else if (recommendType === 'scenic') {
      // 推荐景点
      recommendations = appData.scenic.slice(0, 2).map(item => ({
        ...item,
        recommendType: 'scenic'
      }))
    } else if (recommendType === 'heritage') {
      // 推荐非遗活动
      recommendations = appData.heritage.slice(0, 2).map(item => ({
        ...item,
        recommendType: 'heritage'
      }))
    }

    return recommendations
  },

  // 滚动到底部
  scrollToBottom() {
    setTimeout(() => {
      wx.pageScrollTo({
        selector: '.messages-container',
        duration: 0
      })
    }, 0)
  },

  // 跳转详情页
  goToDetail(e) {
    const { type, id, link } = e.currentTarget.dataset
    let url = ''
    
    switch (type) {
      case 'product':
        url = `/pages/product-detail/product-detail?id=${id}`
        break
      case 'scenic':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'food':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'heritage':
        url = `/pages/heritage/heritage?id=${id}`
        break
      case 'knowledge':
        url = link  // 使用知识库项目的 link 字段
        break
    }
    
    if (url) {
      wx.navigateTo({ url })
    }
  },

  // 快捷问题
  quickQuestion(e) {
    const question = e.currentTarget.dataset.question
    const fallbackType = e.currentTarget.dataset.fallbackType || ''
    this.setData({
      inputValue: question,
      quickFallbackType: fallbackType
    })
    this.sendMessage()
  },

  normalizeCropFollowUpText(userText) {
    const text = String(userText || '').trim()
    const context = this.getLastCropContext()
    if (!context) return ''
    if (!text) return ''

    if (text.includes('怎么养') || text.includes('怎么管理') || text.includes('怎么种') || text.includes('后续')) {
      return `基于刚刚识别的${context.cropName}，我建议重点关注光照、浇水和通风管理。当前处于${context.growthStage}，再过${context.harvestDays}天左右可采摘。`
    }

    if (text.includes('什么时候采') || text.includes('几天') || text.includes('多久')) {
      return `这株${context.cropName}当前处于${context.growthStage}，约${context.harvestDays}天后可采摘。`
    }

    return ''
  },

  getLastCropContext() {
    for (let i = this.data.messages.length - 1; i >= 0; i--) {
      const msg = this.data.messages[i]
      if (msg && msg.type === 'ai' && msg.isCropRecognition && msg.cropContext) {
        return msg.cropContext
      }
    }
    return null
  },

  getQuickFallbackText(type) {
    return QUICK_FALLBACK_REPLY[type] || ''
  },

  inferFallbackType(userQuery) {
    const q = String(userQuery || '').toLowerCase()
    if (!q) return ''
    if (q.includes('路线') || q.includes('导航') || q.includes('怎么走') || q.includes('怎么玩')) return 'navigation'
    return this.getRecommendType(q)
  },

  // 清空对话
  clearChat() {
    wx.showModal({
      title: '提示',
      content: '确定要清空对话记录吗？',
      success: (res) => {
        if (res.confirm) {
          // 先保存当前对话
          this.saveToHistory()
          
          // 开始新对话
          this.setData({
            messages: [],
            conversationId: null  // 重置会话 ID
          })
          this.startNewChat()
        }
      }
    })
  },

  // 加载历史记录列表
  loadHistoryList() {
    try {
      const chatHistory = wx.getStorageSync('chatHistory') || []
      this.setData({
        chatHistory: chatHistory
      })
    } catch (error) {
      console.error('加载历史记录列表失败', error)
    }
  },

  // 切换历史记录菜单
  toggleHistoryMenu() {
    this.setData({
      showHistoryMenu: !this.data.showHistoryMenu
    })
  },

  // 关闭历史记录菜单
  closeHistoryMenu() {
    this.setData({
      showHistoryMenu: false
    })
  },

  // 从历史记录中选择对话
  selectHistoryChat(e) {
    const chatId = e.currentTarget.dataset.chatId
    
    // 保存当前对话
    if (this.data.messages.length > 1) {
      this.saveToHistory()
    }
    
    // 加载选中的对话
    this.loadHistoryChat(chatId)
    
    // 关闭菜单
    this.closeHistoryMenu()
  },

  // 删除历史对话
  deleteHistoryChat(e) {
    const chatId = e.currentTarget.dataset.chatId
    const index = e.currentTarget.dataset.index
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条对话记录吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            const chatHistory = wx.getStorageSync('chatHistory') || []
            chatHistory.splice(index, 1)
            wx.setStorageSync('chatHistory', chatHistory)
            
            this.setData({
              chatHistory: chatHistory
            })
            
            // 如果删除的是当前对话，则开始新对话
            if (chatId === this.data.currentChatId) {
              this.newChatDirect()
            }
            
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
          } catch (error) {
            console.error('删除失败', error)
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  // 新建对话
  newChat() {
    wx.showModal({
      title: '提示',
      content: '确定要新建对话吗？当前对话将自动保存。',
      success: (res) => {
        if (res.confirm) {
          this.newChatDirect()
        }
      }
    })
  },

  // 直接新建对话（不弹窗）
  newChatDirect() {
    // 保存当前对话
    if (this.data.messages.length > 1) {
      this.saveToHistory()
    }
    
    // 重置数据
    this.setData({
      messages: [],
      conversationId: null,
      currentChatId: null,
      chatTitle: ''
    })
    
    // 开始新对话
    this.startNewChat()
    
    // 刷新历史列表
    this.loadHistoryList()
  },

  // 进入商城
  goToMall() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 复制消息
  copyMessage(e) {
    const content = e.currentTarget.dataset.content
    wx.setClipboardData({
      data: content,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success',
          duration: 1500
        })
      }
    })
  },

  // 重新生成回答
  async regenerateResponse(e) {
    const index = e.currentTarget.dataset.index
    const userQuery = e.currentTarget.dataset.userQuery

    if (this.data.loading) {
      wx.showToast({
        title: '上一条消息还在处理中',
        icon: 'none'
      })
      return
    }

    if (!userQuery) {
      wx.showToast({
        title: '无法重新生成',
        icon: 'none'
      })
      return
    }

    const messages = [...this.data.messages]
    if (index >= 0 && index < messages.length) {
      messages.splice(index, 1)
    }

    this.setData({
      messages,
      inputValue: userQuery
    })

    // 复用统一发送链路，避免并发与错误处理分叉
    await this.sendMessage()
  },

  // 编辑消息
  editMessage(e) {
    const userQuery = e.currentTarget.dataset.userQuery
    
    if (!userQuery) {
      wx.showToast({
        title: '无法编辑',
        icon: 'none'
      })
      return
    }

    // 将用户查询填入输入框
    this.setData({
      inputValue: userQuery
    })
    
    wx.showToast({
      title: '已填入输入框',
      icon: 'success',
      duration: 1500
    })
  },

  // 点赞/取消点赞
  toggleLike(e) {
    const index = e.currentTarget.dataset.index
    const messages = this.data.messages
    
    if (messages[index] && messages[index].type === 'ai') {
      messages[index].liked = !messages[index].liked
      
      this.setData({
        messages: messages
      })
      
      // 保存到历史记录
      this.saveToHistory()
    }
  },

  // ========== 语音通话功能 ==========

  // 进入语音通话页面
  enterVoiceCall() {
    wx.navigateTo({
      url: '/pages/voice-call/voice-call'
    })
  },

  // 初始化录音管理器
  initRecorder() {
    const recorderManager = wx.getRecorderManager()
    
    recorderManager.onStart(() => {
      console.log('开始录音')
    })
    
    recorderManager.onStop((res) => {
      console.log('录音完成', res)
      this.sendAudioToCoze(res.tempFilePath)
    })
    
    recorderManager.onError((err) => {
      console.error('录音错误', err)
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      })
      this.setData({ isVoiceCalling: false })
    })
    
    this.setData({ recorderManager })
  },

  // 切换语音通话
  toggleVoiceCall() {
    if (this.data.isVoiceCalling) {
      this.stopVoiceCall()
    } else {
      this.startVoiceCall()
    }
  },

  // 开始语音通话
  startVoiceCall() {
    // 请求录音权限
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.record']) {
          wx.authorize({
            scope: 'scope.record',
            success: () => {
              this.beginRecording()
            },
            fail: () => {
              wx.showToast({
                title: '需要录音权限',
                icon: 'none'
              })
            }
          })
        } else {
          this.beginRecording()
        }
      }
    })
  },

  // 开始录音
  beginRecording() {
    this.setData({ isVoiceCalling: true })
    
    const recorderManager = this.data.recorderManager
    recorderManager.start({
      duration: 60000,  // 最长60秒
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000,
      format: 'wav'
    })
  },

  // 停止语音通话
  stopVoiceCall() {
    const recorderManager = this.data.recorderManager
    recorderManager.stop()
  },

  // 发送音频到 Coze
  async sendAudioToCoze(audioPath) {
    wx.showLoading({
      title: '处理中...'
    })
    
    try {
      // 读取音频文件
      const fs = wx.getFileSystemManager()
      const audioData = fs.readFileSync(audioPath)
      
      // 调用云函数
      const res = await wx.cloud.callFunction({
        name: 'callCozeVoice',
        data: {
          audioBuffer: Array.from(new Uint8Array(audioData)),
          conversationId: this.data.conversationId
        }
      })
      
      wx.hideLoading()
      
      if (res.result.success) {
        // 播放音频响应
        this.playAudioResponse(res.result.audioData)
        
        // 更新会话 ID
        if (res.result.conversationId) {
          this.setData({
            conversationId: res.result.conversationId
          })
        }
      } else {
        wx.showToast({
          title: '处理失败',
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('语音通话失败', error)
      wx.showToast({
        title: '通话失败',
        icon: 'none'
      })
    } finally {
      this.setData({ isVoiceCalling: false })
    }
  },

  // 播放音频响应
  playAudioResponse(audioBase64) {
    try {
      // 将 Base64 转换为本地文件
      const fs = wx.getFileSystemManager()
      const audioBuffer = Buffer.from(audioBase64, 'base64')
      const audioPath = `${wx.env.USER_DATA_PATH}/response_audio.wav`
      
      fs.writeFile({
        filePath: audioPath,
        data: audioBuffer,
        encoding: 'binary',
        success: () => {
          // 播放音频
          const audioContext = wx.createInnerAudioContext()
          audioContext.src = audioPath
          audioContext.play()
          
          audioContext.onEnded(() => {
            console.log('播放完成')
          })
          
          audioContext.onError(() => {
            console.error('播放失败')
          })
        },
        fail: (err) => {
          console.error('写入文件失败', err)
        }
      })
    } catch (error) {
      console.error('播放音频失败', error)
    }
  }
})

