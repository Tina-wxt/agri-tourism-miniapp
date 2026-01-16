/**
 * Subtitle Manager
 * 管理实时字幕的显示和更新
 */

class SubtitleManager {
  constructor(options = {}) {
    this.maxSubtitles = options.maxSubtitles || 10
    this.subtitles = []
    this.onUpdate = options.onUpdate || (() => {})
  }

  /**
   * 添加用户字幕
   * @param {string} text - 字幕文本
   */
  addUserSubtitle(text) {
    this._addSubtitle('user', text)
  }

  /**
   * 添加AI字幕
   * @param {string} text - 字幕文本
   */
  addAISubtitle(text) {
    this._addSubtitle('ai', text)
  }

  /**
   * 内部添加字幕方法
   * @param {string} type - 字幕类型 ('user' | 'ai')
   * @param {string} content - 字幕内容
   */
  _addSubtitle(type, content) {
    const subtitle = {
      type: type,
      content: content,
      timestamp: Date.now(),
      id: `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
    
    this.subtitles.push(subtitle)
    
    // 保留最近的字幕
    if (this.subtitles.length > this.maxSubtitles) {
      this.subtitles.shift()
    }
    
    this.onUpdate(this.subtitles, subtitle)
  }

  /**
   * 清空所有字幕
   */
  clearSubtitles() {
    this.subtitles = []
    this.onUpdate(this.subtitles, null)
  }


  /**
   * 获取所有字幕
   * @returns {Array} 字幕数组
   */
  getSubtitles() {
    return [...this.subtitles]
  }

  /**
   * 获取最新字幕
   * @returns {Object|null} 最新字幕对象
   */
  getCurrentSubtitle() {
    if (this.subtitles.length === 0) return null
    return this.subtitles[this.subtitles.length - 1]
  }

  /**
   * 获取字幕CSS类名
   * @param {string} type - 字幕类型
   * @returns {string} CSS类名
   */
  static getSubtitleClass(type) {
    return type === 'user' ? 'user-subtitle' : 'ai-subtitle'
  }
}

module.exports = SubtitleManager
