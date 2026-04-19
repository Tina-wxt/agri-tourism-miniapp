const CLOUD_FUNCTION_NAME = 'aiCropRecognize'

Page({
  data: {
    imagePath: '',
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
    try {
      this.setData({ loading: true })
      const res = await wx.cloud.callFunction({
        name: CLOUD_FUNCTION_NAME,
        data: { imagePath }
      })
      const result = (res && res.result) || {}
      const cropContext = {
        cropName: result.cropName || '生菜',
        growthStage: result.growthStage || '生长期',
        harvestDays: result.harvestDays || 5,
        confidence: result.confidence || 0.92,
        source: result.source || 'plant'
      }
      const speechText = result.speechText || `这是${cropContext.cropName}，当前处于${cropContext.growthStage}，约${cropContext.harvestDays}天后可采摘。`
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
      console.error('识别失败', err)
      this.setData({ loading: false, speechText: '识别失败，请重试' })
      wx.showToast({ title: '识别失败', icon: 'none' })
    }
  },

  playSpeech(text) {
    if (!wx.cloud || !text) return
    this.setData({ playing: true })
    wx.cloud.callFunction({
      name: 'textToSpeech',
      data: { text }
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
    wx.redirectTo({ url: '/pages/traceability/traceability' })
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
