const CLOUD_FUNCTION_NAME = 'aiCropRecognize'

Page({
  data: {
    imagePath: '',
    imageBase64: '',
    cropName: '',
    confidence: '',
    growthStage: '',
    harvestDays: '',
    speechText: '等待识别结果...',
    loading: false,
    playing: false,
    conversationId: '',
    cropContext: null,
    followUpText: '',
    messages: []
  },

  onLoad(options) {
    const imagePath = decodeURIComponent(options.imagePath || '')
    const conversationId = options.conversationId || `crop_${Date.now()}`
    this.setData({ imagePath, conversationId, loading: !!imagePath })

    if (imagePath) {
      this.recognize(imagePath)
    }
  },

  async recognize(imagePath) {
    const reqId = `crop_${Date.now()}`
    try {
      this.setData({ loading: true })
      console.log(`[AI识农][${reqId}] 准备识别`, { imagePath })

      const fs = wx.getFileSystemManager()
      const rawBase64 = fs.readFileSync(imagePath, 'base64')
      const imageBase64 = this.normalizeBase64(rawBase64)
      console.log(`[AI识农][${reqId}] base64已生成`, { length: imageBase64 ? imageBase64.length : 0, head: imageBase64.slice(0, 16) })

      this.setData({ imageBase64 })

      const res = await wx.cloud.callFunction({
        name: CLOUD_FUNCTION_NAME,
        data: { imageBase64, debug: true }
      })

      console.log(`[AI识农][${reqId}] 云函数原始返回`, res)
      const result = (res && res.result) || {}
      console.log(`[AI识农][${reqId}] 云函数结果`, result)

      if (!result.success) {
        console.warn(`[AI识农][${reqId}] 识别失败`, result)
        this.setData({ loading: false, speechText: `识别失败：${result.message || '未知原因'}` })
        wx.showToast({ title: result.message || '识别失败', icon: 'none' })
        return
      }

      const cropContext = {
        cropName: result.cropName || '未知作物',
        growthStage: result.growthStage || '未知阶段',
        harvestDays: typeof result.harvestDays === 'number' ? result.harvestDays : (result.harvestDays || '不确定'),
        confidence: result.confidence || '0.00',
        source: result.source || (result.ingredientTop ? 'ingredient' : 'plant')
      }
      const speechText = result.speechText || `这是${cropContext.cropName}，当前处于${cropContext.growthStage}，约${cropContext.harvestDays || '不确定'}天后可采摘。`
      this.setData({
        cropName: cropContext.cropName,
        confidence: cropContext.confidence,
        growthStage: cropContext.growthStage,
        harvestDays: cropContext.harvestDays,
        speechText,
        cropContext,
        messages: [{ id: `m_${Date.now()}`, type: 'ai', content: speechText, time: this.formatTime(new Date()) }],
        loading: false
      })
      this.playSpeech(speechText)
    } catch (err) {
      console.error(`[AI识农][${reqId}] 识别异常`, err)
      this.setData({ loading: false, speechText: `调用异常：${(err && err.errMsg) || (err && err.message) || '未知错误'}` })
      wx.showToast({ title: '识别失败', icon: 'none' })
    }
  },

  normalizeBase64(input) {
    return String(input || '').replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '')
  },

  copyDebugBase64() {
    const payload = {
      imageBase64: this.data.imageBase64 || '',
      debug: true
    }
    wx.setClipboardData({
      data: JSON.stringify(payload),
      success: () => wx.showToast({ title: '已复制测试入参', icon: 'success' })
    })
  },

  copyBase64Only() {
    if (!this.data.imageBase64) {
      wx.showToast({ title: '暂无 base64', icon: 'none' })
      return
    }
    wx.setClipboardData({
      data: this.data.imageBase64,
      success: () => wx.showToast({ title: '已复制 base64', icon: 'success' })
    })
  },

  pickImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      camera: 'back',
      success: (res) => {
        const file = (res.tempFiles && res.tempFiles[0]) || {}
        const path = file.tempFilePath || ''
        if (!path) return
        this.setData({ imagePath: path })
        this.recognize(path)
      }
    })
  },

  playSpeech(text) {
    const playText = text || this.data.speechText
    if (!wx.cloud || !playText) return
    this.setData({ playing: true })
    wx.cloud.callFunction({
      name: 'textToSpeech',
      data: { text: playText }
    }).then((res) => {
      const audioData = res && res.result && res.result.audioData
      if (!audioData) return
      const fs = wx.getFileSystemManager()
      const path = `${wx.env.USER_DATA_PATH}/crop_speech_${Date.now()}.mp3`
      fs.writeFile({
        filePath: path,
        data: Buffer.from(audioData, 'base64'),
        encoding: 'binary',
        success: () => {
          const ctx = wx.createInnerAudioContext()
          ctx.src = path
          ctx.play()
          ctx.onEnded(() => this.setData({ playing: false }))
          ctx.onError(() => this.setData({ playing: false }))
        },
        fail: () => this.setData({ playing: false })
      })
    }).catch(() => this.setData({ playing: false }))
  },

  onInputChange(e) {
    this.setData({ followUpText: e.detail.value })
  },

  async sendFollowUp() {
    const text = String(this.data.followUpText || '').trim()
    if (!text) return
    const messages = this.data.messages.slice()
    messages.push({ id: `u_${Date.now()}`, type: 'user', content: text, time: this.formatTime(new Date()) })
    this.setData({ messages, followUpText: '' })

    try {
      const res = await wx.cloud.callFunction({
        name: 'aiCropChat',
        data: {
          message: text,
          cropContext: this.data.cropContext,
          conversationId: this.data.conversationId
        }
      })
      const answer = (res && res.result && res.result.answer) || '我再帮你看看。'
      messages.push({ id: `a_${Date.now()}`, type: 'ai', content: answer, time: this.formatTime(new Date()) })
      this.setData({ messages })
      this.playSpeech(answer)
    } catch (err) {
      console.error(err)
      wx.showToast({ title: '回复失败', icon: 'none' })
    }
  },

  rePhoto() {
    this.pickImage()
  },

  backHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  formatTime(date) {
    const h = date.getHours()
    const m = date.getMinutes()
    return `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`
  }
})
