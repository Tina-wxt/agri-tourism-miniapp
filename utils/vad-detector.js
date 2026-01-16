/**
 * VAD (Voice Activity Detection) Detector
 * 基于音量阈值的语音活动检测器
 * 用于自动检测用户是否正在说话
 */

class VADDetector {
  constructor(options = {}) {
    // 配置参数
    this.config = {
      silenceThreshold: options.silenceThreshold || -50,  // 静音阈值 (dB)
      silenceDuration: options.silenceDuration || 1500,   // 静音持续时间触发结束 (ms)
      minSpeechDuration: options.minSpeechDuration || 300, // 最小有效语音时长 (ms)
      frameSize: options.frameSize || 1024                 // 帧大小
    }
    
    // 状态
    this.isActive = false
    this.isSpeaking = false
    this.speechStartTime = 0
    this.lastSpeechTime = 0
    this.silenceTimer = null
    
    // 回调函数
    this.onSpeechStart = options.onSpeechStart || (() => {})
    this.onSpeechEnd = options.onSpeechEnd || (() => {})
    this.onVolumeChange = options.onVolumeChange || (() => {})
  }

  /**
   * 开始VAD检测
   */
  start() {
    this.isActive = true
    this.isSpeaking = false
    this.speechStartTime = 0
    this.lastSpeechTime = 0
    console.log('[VAD] 开始检测')
  }

  /**
   * 停止VAD检测
   */
  stop() {
    this.isActive = false
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer)
      this.silenceTimer = null
    }
    console.log('[VAD] 停止检测')
  }


  /**
   * 处理音频帧数据
   * @param {ArrayBuffer} frameBuffer - 音频帧数据
   */
  processFrame(frameBuffer) {
    if (!this.isActive) return
    
    const volume = this.calculateVolume(frameBuffer)
    this.onVolumeChange(volume)
    
    const now = Date.now()
    const isSpeech = volume > this.config.silenceThreshold
    
    if (isSpeech) {
      this.lastSpeechTime = now
      
      if (!this.isSpeaking) {
        // 检测到语音开始
        this.isSpeaking = true
        this.speechStartTime = now
        console.log('[VAD] 检测到语音开始')
        this.onSpeechStart()
      }
      
      // 清除静音计时器
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer)
        this.silenceTimer = null
      }
    } else if (this.isSpeaking) {
      // 当前静音，但之前在说话
      if (!this.silenceTimer) {
        this.silenceTimer = setTimeout(() => {
          this.handleSilenceTimeout()
        }, this.config.silenceDuration)
      }
    }
  }

  /**
   * 处理静音超时
   */
  handleSilenceTimeout() {
    if (!this.isSpeaking) return
    
    const speechDuration = this.lastSpeechTime - this.speechStartTime
    
    if (speechDuration >= this.config.minSpeechDuration) {
      console.log(`[VAD] 语音结束，时长: ${speechDuration}ms`)
      this.onSpeechEnd()
    } else {
      console.log(`[VAD] 语音太短 (${speechDuration}ms)，忽略`)
    }
    
    this.isSpeaking = false
    this.silenceTimer = null
  }

  /**
   * 计算音频帧的音量 (dB)
   * @param {ArrayBuffer} frameBuffer - 音频帧数据
   * @returns {number} 音量值 (dB)
   */
  calculateVolume(frameBuffer) {
    if (!frameBuffer || frameBuffer.byteLength === 0) {
      return -100
    }
    
    const dataView = new Int16Array(frameBuffer)
    let sum = 0
    
    for (let i = 0; i < dataView.length; i++) {
      sum += dataView[i] * dataView[i]
    }
    
    const rms = Math.sqrt(sum / dataView.length)
    const db = 20 * Math.log10(rms / 32768)
    
    return isFinite(db) ? db : -100
  }

  /**
   * 获取当前状态
   */
  getState() {
    return {
      isActive: this.isActive,
      isSpeaking: this.isSpeaking,
      speechStartTime: this.speechStartTime,
      lastSpeechTime: this.lastSpeechTime
    }
  }
}

module.exports = VADDetector
