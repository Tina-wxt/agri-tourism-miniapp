// utils/searchService.js
// 统一的搜索服务

class SearchService {
  constructor() {
    // 搜索历史存储键
    this.HISTORY_KEY = 'searchHistory'
    this.GLOBAL_HISTORY_KEY = 'globalSearchHistory'
    this.MAX_HISTORY = 20
  }

  /**
   * 保存搜索历史
   * @param {string} keyword - 搜索关键词
   * @param {string} type - 搜索类型（product/spot/food/heritage/knowledge）
   */
  saveHistory(keyword, type = 'global') {
    if (!keyword || keyword.trim() === '') return

    const key = type === 'global' ? this.GLOBAL_HISTORY_KEY : `${this.HISTORY_KEY}_${type}`
    let history = wx.getStorageSync(key) || []

    // 移除重复项
    history = history.filter(item => item !== keyword)

    // 添加到开头
    history.unshift(keyword)

    // 限制数量
    if (history.length > this.MAX_HISTORY) {
      history = history.slice(0, this.MAX_HISTORY)
    }

    wx.setStorageSync(key, history)
    return history
  }

  /**
   * 获取搜索历史
   * @param {string} type - 搜索类型
   * @param {number} limit - 返回数量限制
   */
  getHistory(type = 'global', limit = 10) {
    const key = type === 'global' ? this.GLOBAL_HISTORY_KEY : `${this.HISTORY_KEY}_${type}`
    let history = wx.getStorageSync(key) || []
    return limit ? history.slice(0, limit) : history
  }

  /**
   * 清空搜索历史
   * @param {string} type - 搜索类型
   */
  clearHistory(type = 'global') {
    const key = type === 'global' ? this.GLOBAL_HISTORY_KEY : `${this.HISTORY_KEY}_${type}`
    wx.setStorageSync(key, [])
  }

  /**
   * 删除单条历史记录
   * @param {string} keyword - 关键词
   * @param {string} type - 搜索类型
   */
  deleteHistoryItem(keyword, type = 'global') {
    const key = type === 'global' ? this.GLOBAL_HISTORY_KEY : `${this.HISTORY_KEY}_${type}`
    let history = wx.getStorageSync(key) || []
    history = history.filter(item => item !== keyword)
    wx.setStorageSync(key, history)
    return history
  }

  /**
   * 本地搜索（模糊匹配）
   * @param {array} data - 数据源
   * @param {string} keyword - 搜索关键词
   * @param {array} searchFields - 搜索字段
   */
  localSearch(data, keyword, searchFields = ['name', 'desc', 'description']) {
    if (!keyword || !Array.isArray(data)) return data

    const keywordLower = keyword.toLowerCase().trim()
    return data.filter(item => {
      return searchFields.some(field => {
        const value = item[field]
        return value && value.toLowerCase().includes(keywordLower)
      })
    })
  }

  /**
   * 高级搜索（支持多字段、权重）
   * @param {array} data - 数据源
   * @param {string} keyword - 搜索关键词
   * @param {object} options - 搜索选项
   */
  advancedSearch(data, keyword, options = {}) {
    const {
      fields = ['name', 'desc'],
      weights = {},
      filters = {},
      sort = null
    } = options

    if (!keyword || !Array.isArray(data)) return data

    const keywordLower = keyword.toLowerCase().trim()
    let results = []

    // 搜索和计分
    results = data.filter(item => {
      // 应用过滤条件
      for (const [key, value] of Object.entries(filters)) {
        if (item[key] !== value) return false
      }

      // 检查是否匹配搜索关键词
      return fields.some(field => {
        const fieldValue = item[field]
        return fieldValue && fieldValue.toLowerCase().includes(keywordLower)
      })
    })

    // 计算匹配度分数
    results = results.map(item => {
      let score = 0
      fields.forEach(field => {
        const fieldValue = item[field]
        if (fieldValue && fieldValue.toLowerCase().includes(keywordLower)) {
          // 精确匹配得分更高
          if (fieldValue.toLowerCase() === keywordLower) {
            score += (weights[field] || 1) * 10
          } else if (fieldValue.toLowerCase().startsWith(keywordLower)) {
            score += (weights[field] || 1) * 5
          } else {
            score += (weights[field] || 1) * 1
          }
        }
      })
      return { ...item, _score: score }
    })

    // 按分数排序
    results.sort((a, b) => b._score - a._score)

    // 移除分数字段
    results = results.map(item => {
      const { _score, ...rest } = item
      return rest
    })

    // 自定义排序
    if (sort && typeof sort === 'function') {
      results.sort(sort)
    }

    return results
  }

  /**
   * 搜索建议（自动补全）
   * @param {array} data - 数据源
   * @param {string} keyword - 搜索关键词
   * @param {string} field - 搜索字段
   * @param {number} limit - 返回数量
   */
  getSuggestions(data, keyword, field = 'name', limit = 5) {
    if (!keyword || !Array.isArray(data)) return []

    const keywordLower = keyword.toLowerCase().trim()
    const suggestions = new Set()

    data.forEach(item => {
      const value = item[field]
      if (value && value.toLowerCase().includes(keywordLower)) {
        suggestions.add(value)
      }
    })

    return Array.from(suggestions).slice(0, limit)
  }

  /**
   * 搜索统计
   * @param {string} keyword - 搜索关键词
   * @param {number} resultCount - 结果数量
   * @param {string} type - 搜索类型
   */
  trackSearch(keyword, resultCount, type = 'global') {
    const key = `searchStats_${type}`
    let stats = wx.getStorageSync(key) || {}

    if (!stats[keyword]) {
      stats[keyword] = {
        count: 0,
        lastSearch: 0,
        resultCount: 0
      }
    }

    stats[keyword].count++
    stats[keyword].lastSearch = Date.now()
    stats[keyword].resultCount = resultCount

    wx.setStorageSync(key, stats)
  }

  /**
   * 获取热门搜索
   * @param {string} type - 搜索类型
   * @param {number} limit - 返回数量
   */
  getHotSearches(type = 'global', limit = 10) {
    const key = `searchStats_${type}`
    const stats = wx.getStorageSync(key) || {}

    const hotSearches = Object.entries(stats)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, limit)
      .map(([keyword]) => keyword)

    return hotSearches
  }

  /**
   * 搜索去重
   * @param {array} results - 搜索结果
   * @param {string} field - 去重字段
   */
  deduplication(results, field = 'id') {
    const seen = new Set()
    return results.filter(item => {
      const value = item[field]
      if (seen.has(value)) {
        return false
      }
      seen.add(value)
      return true
    })
  }

  /**
   * 搜索结果分类
   * @param {array} results - 搜索结果
   * @param {string} field - 分类字段
   */
  groupResults(results, field = 'type') {
    const grouped = {}
    results.forEach(item => {
      const key = item[field] || 'other'
      if (!grouped[key]) {
        grouped[key] = []
      }
      grouped[key].push(item)
    })
    return grouped
  }

  /**
   * 搜索结果高亮
   * @param {string} text - 原文本
   * @param {string} keyword - 关键词
   * @param {string} tag - HTML 标签
   */
  highlight(text, keyword, tag = 'mark') {
    if (!text || !keyword) return text

    const regex = new RegExp(`(${keyword})`, 'gi')
    return text.replace(regex, `<${tag}>$1</${tag}>`)
  }

  /**
   * 搜索性能分析
   * @param {function} searchFn - 搜索函数
   * @param {array} args - 函数参数
   */
  async analyzePerformance(searchFn, args) {
    const startTime = performance.now()
    const result = await searchFn(...args)
    const endTime = performance.now()

    return {
      result,
      duration: endTime - startTime,
      resultCount: Array.isArray(result) ? result.length : 0
    }
  }
}

// 导出单例
module.exports = new SearchService()
