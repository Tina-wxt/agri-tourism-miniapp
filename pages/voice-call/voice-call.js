// pages/voice-call/voice-call.js

Page({
  data: {
    messages: [],
    isRecording: false,
    isPlaying: false,
    isLoading: false,
    callStatus: '准备就绪',
    statusText: '溪小柚',
    conversationId: null,
    recorderManager: null,
    audioContext: null,
    recordingTime: 0
  },

  onLoad() {
    // 初始化录音管理器
    this.initRecorder()
    
    // 页面加载完成后，AI 先说欢迎语
    setTimeout(() => {
      this.playWelcomeMessage()
    }, 500)
  },

  onUnload() {
    // 页面卸载时停止录音和播放
    if (this.data.recorderManager) {
      this.data.recorderManager.stop()
    }
    if (this.data.audioContext) {
      this.data.audioContext.stop()
    }
  },

  // 初始化录音管理器
  initRecorder() {
    const recorderManager = wx.getRecorderManager()
    
    recorderManager.onStart(() => {
      console.log('开始录音')
      this.setData({ 
        isRecording: true,
        callStatus: '正在录音...'
      })
    })
    
    recorderManager.onStop((res) => {
      console.log('录音完成', res)
      this.setData({ isRecording: false })
      this.sendAudioToCoze(res.tempFilePath)
    })
    
    recorderManager.onError((err) => {
      console.error('录音错误', err)
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      })
      this.setData({ isRecording: false })
    })
    
    this.setData({ recorderManager })
  },

  // 播放欢迎消息
  playWelcomeMessage() {
    const welcomeText = '你好，我是溪小柚，我对普宁南溪很了解哦，有什么想了解的吗'
    
    // 添加 AI 消息到对话列表
    this.addMessage('ai', welcomeText)
    
    // 使用 TTS 合成语音
    this.synthesizeSpeech(welcomeText)
  },

  // 文本转语音（TTS）
  synthesizeSpeech(text) {
    this.setData({
      isLoading: true,
      callStatus: '溪小柚正在说话...',
      isPlaying: true
    })
    
    // 调用云函数进行 TTS
    wx.cloud.callFunction({
      name: 'textToSpeech',
      data: {
        text: text,
        language: 'zh-CN'
      },
      success: (res) => {
        console.log('TTS 成功', res)
        if (res.result.success) {
          this.playAudio(res.result.audioData)
        } else {
          wx.showToast({
            title: '语音合成失败',
            icon: 'none'
          })
          this.setData({ isLoading: false, isPlaying: false })
        }
      },
      fail: (err) => {
        console.error('TTS 失败', err)
        // 如果云函数失败，使用备用方案
        this.playAudioWithFallback(text)
      }
    })
  },

  // 备用方案：使用 Web API
  playAudioWithFallback(text) {
    // 如果云函数不可用，显示提示
    wx.showToast({
      title: '正在使用文本模式',
      icon: 'none',
      duration: 2000
    })
    
    this.setData({
      isLoading: false,
      isPlaying: false,
      callStatus: '准备就绪'
    })
  },

  // 播放音频
  playAudio(audioBase64) {
    try {
      const fs = wx.getFileSystemManager()
      const audioBuffer = Buffer.from(audioBase64, 'base64')
      const audioPath = `${wx.env.USER_DATA_PATH}/tts_audio.wav`
      
      fs.writeFile({
        filePath: audioPath,
        data: audioBuffer,
        encoding: 'binary',
        success: () => {
          const audioContext = wx.createInnerAudioContext()
          audioContext.src = audioPath
          
          audioContext.onPlay(() => {
            console.log('开始播放')
            this.setData({ isPlaying: true })
          })
          
          audioContext.onEnded(() => {
            console.log('播放完成')
            this.setData({
              isLoading: false,
              isPlaying: false,
              callStatus: '准备就绪'
            })
          })
          
          audioContext.onError(() => {
            console.error('播放失败')
            this.setData({
              isLoading: false,
              isPlaying: false,
              callStatus: '准备就绪'
            })
          })
          
          audioContext.play()
          this.setData({ audioContext })
        },
        fail: (err) => {
          console.error('写入文件失败', err)
          this.setData({
            isLoading: false,
            isPlaying: false,
            callStatus: '准备就绪'
          })
        }
      })
    } catch (error) {
      console.error('播放音频失败', error)
      this.setData({
        isLoading: false,
        isPlaying: false,
        callStatus: '准备就绪'
      })
    }
  },

  // 开始录音
  startRecording(e) {
    if (this.data.isPlaying) {
      wx.showToast({
        title: '请等待播放完成',
        icon: 'none'
      })
      return
    }
    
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
    const recorderManager = this.data.recorderManager
    recorderManager.start({
      duration: 60000,  // 最长60秒
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000,
      format: 'wav'
    })
  },

  // 停止录音
  stopRecording(e) {
    if (!this.data.isRecording) return
    
    const recorderManager = this.data.recorderManager
    recorderManager.stop()
  },

  // 发送音频到 Coze
  async sendAudioToCoze(audioPath) {
    this.setData({
      isLoading: true,
      callStatus: '处理中...'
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
      
      if (res.result.success) {
        // 添加用户消息
        this.addMessage('user', '用户说话')
        
        // 更新会话 ID
        if (res.result.conversationId) {
          this.setData({
            conversationId: res.result.conversationId
          })
        }
        
        // 添加 AI 消息
        const aiText = res.result.text || '我听到了，请继续'
        this.addMessage('ai', aiText)
        
        // 播放 AI 响应音频
        if (res.result.audioData) {
          this.playAudio(res.result.audioData)
        } else {
          // 如果没有音频，使用 TTS 合成
          this.synthesizeSpeech(aiText)
        }
      } else {
        wx.showToast({
          title: '处理失败',
          icon: 'none'
        })
        this.setData({
          isLoading: false,
          callStatus: '准备就绪'
        })
      }
    } catch (error) {
      console.error('语音通话失败', error)
      wx.showToast({
        title: '通话失败',
        icon: 'none'
      })
      this.setData({
        isLoading: false,
        callStatus: '准备就绪'
      })
    }
  },

  // 添加消息到对话列表
  addMessage(type, content) {
    const messages = this.data.messages
    const now = new Date()
    const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    
    messages.push({
      type: type,
      content: content,
      time: time
    })
    
    this.setData({ messages })
    
    // 自动滚动到底部
    setTimeout(() => {
      this.scrollToBottom()
    }, 100)
  },

  // 滚动到底部
  scrollToBottom() {
    wx.pageScrollTo({
      selector: '.messages-scroll',
      duration: 0
    })
  },

  // 挂断
  hangUp() {
    wx.showModal({
      title: '确认挂断',
      content: '确定要结束通话吗？',
      confirmText: '挂断',
      cancelText: '继续',
      success: (res) => {
        if (res.confirm) {
          // 停止录音和播放
          if (this.data.recorderManager) {
            this.data.recorderManager.stop()
          }
          if (this.data.audioContext) {
            this.data.audioContext.stop()
          }
          
          // 返回上一页
          wx.navigateBack()
        }
      }
    })
  },

  // 返回
  goBack() {
    // 停止录音和播放
    if (this.data.recorderManager) {
      this.data.recorderManager.stop()
    }
    if (this.data.audioContext) {
      this.data.audioContext.stop()
    }
    
    wx.navigateBack()
  }
})
