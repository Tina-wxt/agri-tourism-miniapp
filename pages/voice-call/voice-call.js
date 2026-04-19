// pages/voice-call/voice-call.js
// 连续语音：欢迎语后自动聆听，按音量帧做简易 VAD，说完（静音）自动发送；AI 说完再自动聆听

// 约 2KB/帧 @16kHz/16bit mono ≈ 64ms/帧
const SILENCE_END_FRAMES = 16
const MIN_SPEECH_MS = 320
const MAX_RECORD_MS = 45000
const LISTEN_DELAY_AFTER_TTS_MS = 480

Page({
  data: {
    callState: 'connecting',
    isMuted: false,
    subtitles: [],
    statusText: '连接中...',
    conversationHistory: [],
    conversationId: null,
    errorMessage: ''
  },

  recorderManager: null,
  audioContext: null,
  _listenTimer: null,

  onLoad() {
    this.initRecorder()
    this.setData({ callState: 'connecting', statusText: '连接中...' })
    setTimeout(() => this.playWelcomeMessage(), 500)
  },

  onUnload() {
    if (this._listenTimer) {
      clearTimeout(this._listenTimer)
      this._listenTimer = null
    }
    if (this._maxRecordTimer) {
      clearTimeout(this._maxRecordTimer)
      this._maxRecordTimer = null
    }
    this._vadEnabled = false
    this.stopAllAudio()
  },

  stopAllAudio() {
    this._vadEnabled = false
    if (this.recorderManager) {
      try { this.recorderManager.stop() } catch (e) {}
    }
    if (this.audioContext) {
      try { this.audioContext.stop() } catch (e) {}
    }
  },

  updateCallState(newState) {
    const statusMap = {
      'connecting': '连接中...',
      'ready': '你可以开始说话',
      'listening': '正在聆听...',
      'processing': '思考中...',
      'speaking': '溪小柚正在说话...'
    }
    this.setData({ callState: newState, statusText: statusMap[newState] || '' })
  },

  initRecorder() {
    const recorderManager = wx.getRecorderManager()

    recorderManager.onStart(() => {
      console.log('录音开始 (VAD)')
      this._vadEnabled = true
      this._speechActiveInFrame = false
      this._hadSpeechInSegment = false
      this._silenceFrames = 0
      this._rmsHistory = []
      this._recordStartTime = Date.now()
      this._noiseFloor = 900
      this.updateCallState('listening')
      if (this._maxRecordTimer) clearTimeout(this._maxRecordTimer)
      this._maxRecordTimer = setTimeout(() => {
        if (!this._vadEnabled) return
        this._vadEnabled = false
        try { this.recorderManager.stop() } catch (e) {}
      }, MAX_RECORD_MS)
    })

    recorderManager.onFrameRecorded((res) => {
      if (!this._vadEnabled || this.data.isMuted) return
      const buf = res.frameBuffer
      if (!buf) return
      this.handleVadFrame(buf)
    })

    recorderManager.onStop((res) => {
      console.log('录音结束', res)
      if (this._maxRecordTimer) {
        clearTimeout(this._maxRecordTimer)
        this._maxRecordTimer = null
      }
      this._vadEnabled = false
      const path = res.tempFilePath
      const hadSpeech = this._hadSpeechInSegment
      this._speechActiveInFrame = false
      this._hadSpeechInSegment = false

      if (path && hadSpeech) {
        this.updateCallState('processing')
        this.sendAudioToServer(path)
        return
      }
      this.updateCallState('ready')
      if (!this.data.isMuted) {
        this.scheduleListen(280)
      }
    })

    recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.setData({ errorMessage: '录音出错' })
      this._vadEnabled = false
      this.updateCallState('ready')
      if (!this.data.isMuted) this.scheduleListen(600)
    })

    this.recorderManager = recorderManager
  },

  computeRms(arrayBuffer) {
    try {
      const samples = new Int16Array(arrayBuffer)
      if (samples.length === 0) return 0
      let sum = 0
      for (let i = 0; i < samples.length; i++) {
        const v = samples[i]
        sum += v * v
      }
      return Math.sqrt(sum / samples.length)
    } catch (e) {
      return 0
    }
  },

  handleVadFrame(arrayBuffer) {
    const rms = this.computeRms(arrayBuffer)
    const now = Date.now()

    if (!this._speechActiveInFrame) {
      this._rmsHistory.push(rms)
      if (this._rmsHistory.length > 45) this._rmsHistory.shift()
      const sorted = [...this._rmsHistory].sort((a, b) => a - b)
      const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * 0.15)))
      this._noiseFloor = sorted[idx] || this._noiseFloor
    }

    const startTh = Math.max(850, (this._noiseFloor || 300) * 3.2)
    const endTh = Math.max(420, (this._noiseFloor || 300) * 2.0)

    if (!this._speechActiveInFrame) {
      if (rms > startTh) {
        this._speechActiveInFrame = true
        this._hadSpeechInSegment = true
        this._speechStartTs = now
        this._silenceFrames = 0
      }
      return
    }

    if (rms < endTh) {
      this._silenceFrames++
      if (
        this._silenceFrames >= SILENCE_END_FRAMES &&
        now - (this._speechStartTs || now) > MIN_SPEECH_MS
      ) {
        this._vadEnabled = false
        try { this.recorderManager.stop() } catch (e) {}
      }
    } else {
      this._silenceFrames = 0
    }
  },

  scheduleListen(delay = LISTEN_DELAY_AFTER_TTS_MS) {
    if (this.data.isMuted) return
    if (this._listenTimer) clearTimeout(this._listenTimer)
    this._listenTimer = setTimeout(() => {
      this._listenTimer = null
      this.startContinuousListening()
    }, delay)
  },


  playWelcomeMessage() {
    const text = '你好，我是溪小柚，我对普宁南溪很了解哦，有什么想了解的吗'
    this.addSubtitle('ai', text)
    this.speakText(text)
  },

  speakText(text) {
    this.updateCallState('speaking')

    wx.cloud.callFunction({
      name: 'callSiliconFlow',
      data: { text: text, mode: 'tts-only' },
      success: (res) => {
        if (res.result && res.result.success && res.result.audioData) {
          this.playAudio(res.result.audioData)
        } else {
          this.updateCallState('ready')
          this.scheduleListen()
        }
      },
      fail: (err) => {
        console.error('TTS失败', err)
        this.setData({ errorMessage: '语音合成失败' })
        this.updateCallState('ready')
        this.scheduleListen()
      }
    })
  },

  playAudio(audioBase64) {
    const fs = wx.getFileSystemManager()
    const audioPath = `${wx.env.USER_DATA_PATH}/audio_${Date.now()}.mp3`

    fs.writeFile({
      filePath: audioPath,
      data: audioBase64,
      encoding: 'base64',
      success: () => {
        const ctx = wx.createInnerAudioContext()
        ctx.src = audioPath
        ctx.onEnded(() => {
          this.updateCallState('ready')
          fs.unlink({ filePath: audioPath, fail: () => {} })
          this.scheduleListen()
        })
        ctx.onError(() => {
          this.updateCallState('ready')
          this.scheduleListen()
        })
        ctx.play()
        this.audioContext = ctx
      },
      fail: () => {
        this.updateCallState('ready')
        this.scheduleListen()
      }
    })
  },

  /** 对话区轻触：AI 正在说时打断并开始聆听 */
  onChatAreaTap() {
    if (this.data.isMuted) return
    if (this.data.callState === 'speaking' && this.audioContext) {
      try { this.audioContext.stop() } catch (e) {}
      this.updateCallState('ready')
      this.scheduleListen(200)
    }
  },

  startContinuousListening() {
    if (this.data.isMuted) return
    if (['processing', 'speaking', 'connecting'].includes(this.data.callState)) return
    if (this.data.callState === 'listening') return

    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.record']) {
          wx.authorize({
            scope: 'scope.record',
            success: () => this.beginVadRecording(),
            fail: () => this.setData({ errorMessage: '需要录音权限' })
          })
        } else {
          this.beginVadRecording()
        }
      }
    })
  },

  beginVadRecording() {
    if (this.data.isMuted) return
    try {
      wx.vibrateShort({ type: 'light' })
      this.recorderManager.start({
        duration: 600000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 96000,
        format: 'wav',
        frameSize: 2
      })
    } catch (e) {
      console.error('录音启动失败', e)
      this.setData({ errorMessage: '无法录音，请重试' })
    }
  },


  async sendAudioToServer(audioPath) {
    try {
      const fs = wx.getFileSystemManager()
      const audioData = fs.readFileSync(audioPath, 'base64')
      
      const res = await wx.cloud.callFunction({
        name: 'callSiliconFlow',
        data: {
          audioBase64: audioData,
          conversationId: this.data.conversationId,
          conversationHistory: this.data.conversationHistory,
          mode: 'voice'
        }
      })
      
      if (res.result && res.result.success) {
        const data = res.result.data
        if (data.userText) this.addSubtitle('user', data.userText)
        if (data.aiText) this.addSubtitle('ai', data.aiText)
        
        // 更新对话历史
        const history = this.data.conversationHistory
        history.push(
          { role: 'user', content: data.userText },
          { role: 'assistant', content: data.aiText }
        )
        if (history.length > 10) history.splice(0, history.length - 10)
        this.setData({ conversationHistory: history })
        
        if (data.aiAudio) {
          this.playAudio(data.aiAudio)
        } else {
          this.updateCallState('ready')
          this.scheduleListen()
        }
      } else {
        this.setData({ errorMessage: '处理失败' })
        this.updateCallState('ready')
        this.scheduleListen()
      }
    } catch (e) {
      console.error('发送语音失败', e)
      this.setData({ errorMessage: '网络错误' })
      this.updateCallState('ready')
      this.scheduleListen()
    }
  },

  addSubtitle(type, content) {
    const subtitles = this.data.subtitles
    subtitles.push({ type, content, timestamp: Date.now() })
    if (subtitles.length > 10) subtitles.shift()
    this.setData({ subtitles })
  },

  toggleMute() {
    const newMuted = !this.data.isMuted
    this.setData({ isMuted: newMuted })
    if (newMuted) {
      this._vadEnabled = false
      if (this._maxRecordTimer) {
        clearTimeout(this._maxRecordTimer)
        this._maxRecordTimer = null
      }
      if (this.data.callState === 'listening') {
        try { this.recorderManager.stop() } catch (e) {}
      }
      if (this._listenTimer) {
        clearTimeout(this._listenTimer)
        this._listenTimer = null
      }
    } else if (this.data.callState === 'ready') {
      this.scheduleListen(200)
    }
  },

  clearError() {
    this.setData({ errorMessage: '' })
  },

  hangUp() {
    try {
      this.stopAllAudio()
    } catch (e) {}
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.redirectTo({
          url: '/pages/ai-assistant/ai-assistant'
        })
      }
    })
  }
})
