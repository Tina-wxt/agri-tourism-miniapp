const CLOUD_RECOGNIZE = 'aiCropRecognize'
const CLOUD_CHAT = 'aiCropChat'

/** 客户端轮询有总时长上限，大图 base64 易触发 -404012，先压缩再上传 */
function compressImageForRecognize(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(src)
      return
    }
    if (!wx.compressImage) {
      resolve(src)
      return
    }
    wx.compressImage({
      src,
      quality: 68,
      compressedWidth: 768,
      success: (res) => resolve(res.tempFilePath || src),
      fail: () => resolve(src)
    })
  })
}

function callCloud(name, data) {
  return wx.cloud.callFunction({
    name,
    data,
    config: {
      timeout: 120000
    }
  })
}

/** 先传到云存储，callFunction 只带 fileID，避免超大 base64 触发 -404012 */
function uploadCropImageToCloud(localPath) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud || !wx.cloud.uploadFile) {
      reject(new Error('no cloud'))
      return
    }
    const ext = (localPath.match(/\.(\w+)$/) || [])[1] || 'jpg'
    const cloudPath = `crop-temp/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 11)}.${ext}`
    wx.cloud.uploadFile({
      cloudPath,
      filePath: localPath,
      success: (res) => {
        if (res && res.fileID) resolve(res.fileID)
        else reject(new Error('no fileID'))
      },
      fail: reject
    })
  })
}

Page({
  data: {
    imagePath: '',
    introText: '',
    speechText: '',
    loading: false,
    playing: false,
    conversationId: '',
    cropContext: null,
    suggestedQuestions: [],
    chatMessages: [],
    inputText: '',
    scrollInto: '',
    history: []
  },

  onLoad(options) {
    const imagePath = decodeURIComponent(options.imagePath || '')
    const conversationId = options.conversationId || `crop_${Date.now()}`
    this.setData({ conversationId })
    if (imagePath) {
      this.setData({ imagePath, loading: true })
      this.recognize(imagePath)
    }
  },

  normalizeBase64(raw) {
    return String(raw || '')
      .replace(/^data:image\/\w+;base64,/, '')
      .replace(/\s+/g, '')
  },

  async recognize(imagePath) {
    try {
      this.setData({ loading: true })
      const compressedPath = await compressImageForRecognize(imagePath)
      if (compressedPath !== imagePath) {
        this.setData({ imagePath: compressedPath })
      }

      let callPayload
      try {
        const fileID = await uploadCropImageToCloud(compressedPath)
        callPayload = { fileID }
      } catch (upErr) {
        console.warn('[识农] 云存储上传失败，回退 base64', upErr)
        const fs = wx.getFileSystemManager()
        const rawBase64 = fs.readFileSync(compressedPath, 'base64')
        callPayload = { imageBase64: this.normalizeBase64(rawBase64) }
      }

      const res = await callCloud(CLOUD_RECOGNIZE, callPayload)

      const result = (res && res.result) || {}
      if (!result.success) {
        this.setData({
          loading: false,
          introText: result.message || '识别失败，请重试',
          cropContext: null,
          suggestedQuestions: []
        })
        wx.showToast({ title: result.message || '识别失败', icon: 'none' })
        return
      }

      const cropContext = {
        cropName: result.cropName || '未知作物',
        growthStage: result.growthStage || '',
        harvestDays:
          typeof result.harvestDays === 'number' ? result.harvestDays : null,
        confidence: result.confidence || '',
        speechText: result.speechText || '',
        source: result.source || 'vision'
      }
      const speechText = result.speechText || ''
      const suggestedQuestions = Array.isArray(result.suggestedQuestions)
        ? result.suggestedQuestions.slice(0, 3)
        : []

      this.setData({
        cropContext,
        speechText,
        introText: speechText,
        suggestedQuestions,
        chatMessages: [],
        history: [],
        loading: false
      })
      this.playSpeech(speechText)
    } catch (err) {
      console.error(err)
      const msg = (err && err.errMsg) || ''
      this.setData({
        loading: false,
        introText: msg.includes('-404012')
          ? '识别请求超时，请重试或稍后重试'
          : '识别异常，请检查网络后重试',
        cropContext: null
      })
      if (msg.includes('-404012') || msg.includes('polling exceed')) {
        wx.showToast({ title: '请求超时，已自动压缩图片，请重试', icon: 'none' })
      } else {
        wx.showToast({ title: '识别失败', icon: 'none' })
      }
    }
  },

  playSpeech(text) {
    const playText = text || this.data.speechText
    if (!wx.cloud || !playText) return
    this.setData({ playing: true })
    wx.cloud
      .callFunction({
        name: 'textToSpeech',
        data: { text: playText }
      })
      .then((res) => {
        const r = (res && res.result) || {}
        if (r.success === false || !r.audioData) {
          this.setData({ playing: false })
          return
        }
        const audioData = r.audioData
        const fs = wx.getFileSystemManager()
        const path = `${wx.env.USER_DATA_PATH}/crop_tts_${Date.now()}.mp3`
        // 与 voice-call 一致：base64 字符串 + encoding:'base64'，避免真机 Buffer 不可用
        fs.writeFile({
          filePath: path,
          data: audioData,
          encoding: 'base64',
          success: () => {
            const ctx = wx.createInnerAudioContext()
            ctx.obeyMuteSwitch = false
            ctx.src = path
            ctx.onEnded(() => {
              this.setData({ playing: false })
              try {
                fs.unlink({ filePath: path, fail: () => {} })
              } catch (_) {}
            })
            ctx.onError((err) => {
              console.error('[识农] 音频播放失败', err)
              this.setData({ playing: false })
            })
            ctx.play()
          },
          fail: (e) => {
            console.error('[识农] 写音频文件失败', e)
            this.setData({ playing: false })
          }
        })
      })
      .catch(() => this.setData({ playing: false }))
  },

  onInput(e) {
    this.setData({ inputText: e.detail })
  },

  buildHistoryFromMessages() {
    return this.data.chatMessages.map((m) => ({
      role: m.role,
      content: m.content
    }))
  },

  async sendChat(userText) {
    const text = String(userText || '').trim()
    if (!text) return
    if (!this.data.cropContext) {
      wx.showToast({ title: '请先拍摄识别作物', icon: 'none' })
      return
    }

    const msgs = this.data.chatMessages.slice()
    const uid = `u_${Date.now()}`
    msgs.push({ id: uid, role: 'user', content: text })
    this.setData({ chatMessages: msgs, inputText: '' }, () => {
      this.setData({ scrollInto: `msg-${msgs.length - 1}` })
    })

    const history = this.buildHistoryFromMessages()
    history.pop()

    wx.showLoading({ title: '正在思考…', mask: true })
    try {
      const res = await callCloud(CLOUD_CHAT, {
        message: text,
        cropContext: this.data.cropContext,
        conversationId: this.data.conversationId,
        history
      })
      const answer =
        (res && res.result && res.result.answer) ||
        '我再帮你看看，可以换个说法吗？'
      const msgs2 = this.data.chatMessages.slice()
      msgs2.push({
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: answer
      })
      this.setData({ chatMessages: msgs2 }, () => {
        this.setData({ scrollInto: `msg-${msgs2.length - 1}` })
      })
      this.playSpeech(answer)
    } catch (e) {
      console.error(e)
      const msg = (e && e.errMsg) || ''
      if (
        msg.includes('-504003') ||
        msg.includes('timed out') ||
        msg.includes('-404012') ||
        msg.includes('polling exceed')
      ) {
        wx.showToast({ title: '回答超时，请重试', icon: 'none' })
      } else {
        wx.showToast({ title: '回复失败', icon: 'none' })
      }
    } finally {
      wx.hideLoading()
    }
  },

  sendText() {
    const t = this.data.inputText
    this.sendChat(t)
  },

  quickAsk(e) {
    const q = e.currentTarget.dataset.q
    if (q) this.sendChat(q)
  },

  pickImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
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

  openCamera() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const file = (res.tempFiles && res.tempFiles[0]) || {}
        const path = file.tempFilePath || ''
        if (!path) return
        this.setData({ imagePath: path })
        this.recognize(path)
      },
      fail: () => {
        wx.showToast({ title: '已取消拍摄', icon: 'none' })
      }
    })
  }
})
