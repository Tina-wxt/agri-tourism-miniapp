// pages/search/search.js
const { productApi } = require('../../utils/api')

const app = getApp()

Page({
  data: {
    // 搜索关键词
    searchValue: '',
    
    // 历史搜索（完整列表）
    searchHistory: [],
    
    // 显示的历史记录（用于展示）
    displayHistory: [],
    
    // 是否显示全部历史记录
    showAllHistory: false,
    
    // 热门搜索
    hotSearches: [
      '水果',
      '蔬菜',
      '菌菇',
      '礼盒',
      '西瓜',
      '淮山'
    ],
    
    // 类别映射（热门搜索词→数据库category字段）
    categoryMap: {
      '水果': 'fruit',
      '蔬菜': 'vegetable', 
      '菌菇': 'fungus',
      '礼盒': 'gift'
    },
    
    // 当前筛选类别（用于类别筛选模式）
    currentCategory: '',
    
    // 搜索结果
    products: [],
    
    // 是否正在搜索
    isSearching: false,
    
    // 是否显示结果
    showResults: false,
    
    // 加载状态
    loading: false,
    finished: false,
    
    // 分页
    page: 1,
    pageSize: 20
  },

  onLoad(options) {
    // 加载历史搜索
    this.loadSearchHistory()
    
    // 如果从首页传来关键词，直接搜索
    if (options.keyword) {
      this.setData({
        searchValue: options.keyword
      })
      this.doSearch()
    }
  },

  // 加载搜索历史
  loadSearchHistory() {
    const history = wx.getStorageSync('searchHistory') || []
    this.setData({
      searchHistory: history,
      displayHistory: history.slice(0, 3) // 默认只显示前3条
    })
  },

  // 更新显示的历史记录
  updateDisplayHistory() {
    const { searchHistory, showAllHistory } = this.data
    this.setData({
      displayHistory: showAllHistory ? searchHistory : searchHistory.slice(0, 3)
    })
  },

  // 保存搜索历史
  saveSearchHistory(keyword) {
    if (!keyword || keyword.trim() === '') return
    
    let history = wx.getStorageSync('searchHistory') || []
    
    // 移除重复项
    history = history.filter(item => item !== keyword)
    
    // 添加到开头
    history.unshift(keyword)
    
    // 最多保存20条
    if (history.length > 20) {
      history = history.slice(0, 20)
    }
    
    wx.setStorageSync('searchHistory', history)
    
    this.setData({
      searchHistory: history,
      displayHistory: this.data.showAllHistory ? history : history.slice(0, 3)
    })
  },

  // 输入框变化
  onSearchInput(e) {
    this.setData({
      searchValue: e.detail
    })
  },

  // 点击搜索
  onSearch() {
    const { searchValue } = this.data
    if (!searchValue || searchValue.trim() === '') {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      })
      return
    }
    
    this.doSearch()
  },

  // 执行搜索
  doSearch(category = '') {
    const { searchValue } = this.data
    
    // 如果是类别筛选模式，不保存到历史（因为这是分类浏览，不是搜索）
    if (!category) {
      // 保存到历史
      this.saveSearchHistory(searchValue)
    }
    
    // 重置数据
    this.setData({
      products: [],
      page: 1,
      finished: false,
      showResults: true,
      isSearching: true,
      currentCategory: category || ''
    })
    
    // 加载商品
    this.loadProducts()
  },

  // 智能搜索关键词转换
  smartKeyword(keyword) {
    const { categoryMap } = this.data
    
    // 只有完全匹配类别关键词时才转换
    if (categoryMap[keyword]) {
      return keyword + '|' + categoryMap[keyword]
    }
    
    return keyword
  },

  // 加载商品列表
  loadProducts() {
    if (this.data.loading || this.data.finished) return

    this.setData({ loading: true })

    const { page, pageSize, searchValue, currentCategory } = this.data
    
    // 构建请求参数
    const params = {
      page: page,
      pageSize: pageSize
    }
    
    // 如果是类别筛选模式，使用category参数
    if (currentCategory) {
      params.category = currentCategory
    } else {
      // 否则使用关键词搜索
      const smartKeyword = this.smartKeyword(searchValue)
      if (smartKeyword) {
        params.keyword = smartKeyword
      }
    }
    
    productApi.getProducts(params).then(res => {
      // 处理返回的数据结构
      let products = []
      if (res.data && res.data.list) {
        products = res.data.list
      } else if (Array.isArray(res.data)) {
        products = res.data
      }
      
      this.setData({
        products: this.data.products.concat(products),
        loading: false,
        finished: products.length < pageSize,
        page: page + 1,
        isSearching: false
      })
    }).catch(err => {
      console.error('搜索失败', err)
      this.setData({ 
        loading: false,
        isSearching: false
      })
      
      wx.showToast({
        title: '搜索失败，请重试',
        icon: 'none'
      })
    })
  },

  // 点击历史搜索
  clickHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    const { categoryMap } = this.data
    
    // 检查是否是类别关键词
    if (categoryMap[keyword]) {
      // 如果是类别关键词（如"水果"），使用类别筛选
      this.setData({
        searchValue: keyword
      })
      this.doSearch(categoryMap[keyword])
    } else {
      // 否则使用关键词搜索
      this.setData({
        searchValue: keyword
      })
      this.doSearch()
    }
  },

  // 点击热门搜索
  clickHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    const { categoryMap } = this.data
    
    // 检查是否是类别关键词
    if (categoryMap[keyword]) {
      // 如果是类别关键词（如"水果"），使用类别筛选
      this.setData({
        searchValue: keyword
      })
      this.doSearch(categoryMap[keyword])
    } else {
      // 否则使用关键词搜索
      this.setData({
        searchValue: keyword
      })
      this.doSearch()
    }
  },

  // 切换显示全部历史记录
  toggleAllHistory() {
    const newShowAllHistory = !this.data.showAllHistory
    this.setData({
      showAllHistory: newShowAllHistory,
      displayHistory: newShowAllHistory ? this.data.searchHistory : this.data.searchHistory.slice(0, 3)
    })
  },

  // 清空搜索历史
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('searchHistory', [])
          this.setData({
            searchHistory: [],
            displayHistory: [],
            showAllHistory: false
          })
          
          wx.showToast({
            title: '已清空',
            icon: 'success'
          })
        }
      }
    })
  },

  // 删除单条历史
  deleteHistoryItem(e) {
    const keyword = e.currentTarget.dataset.keyword
    let history = this.data.searchHistory
    
    history = history.filter(item => item !== keyword)
    
    wx.setStorageSync('searchHistory', history)
    
    // 如果删除后少于等于3条，自动收起
    const showAllHistory = history.length > 3 ? this.data.showAllHistory : false
    
    this.setData({
      searchHistory: history,
      displayHistory: showAllHistory ? history : history.slice(0, 3),
      showAllHistory: showAllHistory
    })
  },

  // 取消搜索
  onCancel() {
    wx.navigateBack()
  },

  // 清空输入
  onClear() {
    this.setData({
      searchValue: '',
      showResults: false,
      products: [],
      showAllHistory: false,
      currentCategory: ''
    })
  },

  // 跳转商品详情
  goToDetail(e) {
    const productId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${productId}`
    })
  },

  // 加入购物车
  addToCart(e) {
    const product = e.currentTarget.dataset.product
    app.addToCart(product, 1)
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.showResults) {
      this.loadProducts()
    }
  }
})

