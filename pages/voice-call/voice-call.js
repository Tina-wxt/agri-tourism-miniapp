// pages/voice-call/voice-call.js
// 简化版：移除VAD，使用按钮触发录音，但UI只显示静音和挂断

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

  onLoad() {
    this.initRecorder()
    this.setData({ callState: 'connecting', statusText: '连接中...' })
    setTimeout(() => this.playWelcomeMessage(), 500)
  },

  onUnload() {
    this.stopAllAudio()
  },

  stopAllAudio() {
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
      console.log('录音开始')
      this.updateCallState('listening')
    })
    
    recorderManager.onStop((res) => {
      console.log('录音结束', res)
      if (res.tempFilePath) {
        this.updateCallState('processing')
        this.sendAudioToServer(res.tempFilePath)
      } else {
        this.updateCallState('ready')
      }
    })
    
    recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.setData({ errorMessage: '录音出错' })
      this.updateCallState('ready')
    })
    
    this.recorderManager = recorderManager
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
        }
      },
      fail: (err) => {
        console.error('TTS失败', err)
        this.setData({ errorMessage: '语音合成失败' })
        this.updateCallState('ready')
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
        })
        ctx.onError(() => this.updateCallState('ready'))
        ctx.play()
        this.audioContext = ctx
      },
      fail: () => this.updateCallState('ready')
    })
  },

  // 点击屏幕开始录音（临时方案）
  startListening() {
    if (this.data.isMuted || this.data.callState !== 'ready') return
    
    // 打断AI播放
    if (this.audioContext) {
      try { this.audioContext.stop() } catch (e) {}
    }
    
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.record']) {
          wx.authorize({
            scope: 'scope.record',
            success: () => this.beginRecording(),
            fail: () => this.setData({ errorMessage: '需要录音权限' })
          })
        } else {
          this.beginRecording()
        }
      }
    })
  },

  beginRecording() {
    try {
      wx.vibrateShort({ type: 'light' })
      this.recorderManager.start({
        duration: 10000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 96000,
        format: 'wav'
      })
      // 3秒后自动停止
      setTimeout(() => {
        if (this.data.callState === 'listening') {
          this.recorderManager.stop()
        }
      }, 3000)
    } catch (e) {
      console.error('录音启动失败', e)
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
        }
      } else {
        this.setData({ errorMessage: '处理失败' })
        this.updateCallState('ready')
      }
    } catch (e) {
      console.error('发送语音失败', e)
      this.setData({ errorMessage: '网络错误' })
      this.updateCallState('ready')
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
    if (newMuted && this.data.callState === 'listening') {
      this.recorderManager.stop()
    }
  },

  clearError() {
    this.setData({ errorMessage: '' })
  },

  hangUp() {
    this.stopAllAudio()
    wx.navigateBack()
  }
})
