// components/search-bar/search-bar.js
const searchService = require('../../utils/searchService')

Component({
  properties: {
    // 搜索框占位符
    placeholder: {
      type: String,
      value: '搜索...'
    },

    // 搜索按钮文字
    actionText: {
      type: String,
      value: '搜索'
    },

    // 搜索类型（用于区分不同页面的搜索历史）
    searchType: {
      type: String,
      value: 'global'
    },

    // 热门搜索列表
    hotSearches: {
      type: Array,
      value: []
    },

    // 搜索数据源（用于本地搜索建议）
    dataSource: {
      type: Array,
      value: []
    },

    // 搜索字段
    searchFields: {
      type: Array,
      value: ['name', 'desc']
    },

    // 是否显示搜索建议
    showSuggestions: {
      type: Boolean,
      value: false
    }
  },

  data: {
    value: '',
    history: [],
    suggestions: [],
    focused: false
  },

  observers: {
    // 监听 showSuggestions 变化
    showSuggestions(show) {
      if (show && !this.data.value) {
        this.loadHistory()
      }
    },

    // 监听 dataSource 变化
    dataSource(data) {
      if (data && data.length > 0) {
        this.updateSuggestions()
      }
    }
  },

  methods: {
    // 输入框输入
    onInput(e) {
      const value = e.detail.value || ''
      this.setData({ value })

      // 触发外部事件
      this.triggerEvent('input', { value })

      // 更新搜索建议
      if (value.trim()) {
        this.updateSuggestions()
      }
    },

    // 输入框获得焦点
    onFocus() {
      this.setData({ focused: true })
      this.triggerEvent('focus')
      this.loadHistory()
    },

    // 输入框失去焦点
    onBlur() {
      this.setData({ focused: false })
      this.triggerEvent('blur')
    },

    // 清空输入
    onClear() {
      this.setData({
        value: '',
        suggestions: []
      })
      this.triggerEvent('clear')
    },

    // 执行搜索
    onSearch() {
      const { value, searchType } = this.data

      if (!value || value.trim() === '') {
        wx.showToast({
          title: '请输入搜索内容',
          icon: 'none'
        })
        return
      }

      // 保存搜索历史
      searchService.saveHistory(value, searchType)

      // 触发搜索事件
      this.triggerEvent('search', { value })
    },

    // 加载搜索历史
    loadHistory() {
      const { searchType } = this.data
      const history = searchService.getHistory(searchType, 5)
      this.setData({ history })
    },

    // 更新搜索建议
    updateSuggestions() {
      const { value, dataSource, searchFields } = this.data

      if (!value.trim() || !dataSource || dataSource.length === 0) {
        this.setData({ suggestions: [] })
        return
      }

      // 使用搜索服务获取建议
      const suggestions = searchService.getSuggestions(
        dataSource,
        value,
        searchFields[0] || 'name',
        5
      )

      this.setData({ suggestions })
    },

    // 选择历史搜索
    onSelectHistory(e) {
      const keyword = e.currentTarget.dataset.keyword
      this.setData({ value: keyword })
      this.performSearch(keyword)
    },

    // 选择搜索建议
    onSelectSuggestion(e) {
      const keyword = e.currentTarget.dataset.keyword
      this.setData({ value: keyword })
      this.performSearch(keyword)
    },

    // 选择热门搜索
    onSelectHot(e) {
      const keyword = e.currentTarget.dataset.keyword
      this.setData({ value: keyword })
      this.performSearch(keyword)
    },

    // 执行搜索
    performSearch(keyword) {
      const { searchType } = this.data

      // 保存搜索历史
      searchService.saveHistory(keyword, searchType)

      // 触发搜索事件
      this.triggerEvent('search', { value: keyword })
    },

    // 清空搜索历史
    onClearHistory() {
      const { searchType } = this.data

      wx.showModal({
        title: '提示',
        content: '确定要清空搜索历史吗？',
        success: (res) => {
          if (res.confirm) {
            searchService.clearHistory(searchType)
            this.setData({ history: [] })
            wx.showToast({
              title: '已清空',
              icon: 'success'
            })
          }
        }
      })
    },

    // 遮罩层点击
    onOverlayTap() {
      this.triggerEvent('close')
    }
  }
})
