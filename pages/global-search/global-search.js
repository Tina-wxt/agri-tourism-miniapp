// pages/global-search/global-search.js
Page({
  data: {
    searchValue: '',
    activeTab: 0,
    tabs: ['全部', '农产品', '景点', '美食', '非遗'],
    
    // 搜索结果
    searchResults: {
      products: [],     // 农产品
      scenic: [],       // 景点
      foods: [],        // 美食
      heritage: []      // 非遗
    },
    
    // 显示的结果（根据tab筛选）
    displayResults: [],
    
    // 热门搜索
    hotSearches: [
      '南溪古街',
      '蜀绣',
      '土蜂蜜',
      '南溪烧鹅',
      '云台山',
      '豆腐脑',
      '蜀锦',
      '有机蔬菜'
    ],
    
    // 历史搜索
    searchHistory: [],
    
    // 搜索状态
    isSearching: false,
    hasSearched: false
  },

  onLoad() {
    this.loadSearchHistory()
  },

  // 加载搜索历史
  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('globalSearchHistory') || []
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('加载搜索历史失败', error)
    }
  },

  // 保存搜索历史
  saveSearchHistory(keyword) {
    if (!keyword || keyword.trim() === '') return
    
    try {
      let history = wx.getStorageSync('globalSearchHistory') || []
      history = history.filter(item => item !== keyword)
      history.unshift(keyword)
      if (history.length > 10) {
        history = history.slice(0, 10)
      }
      wx.setStorageSync('globalSearchHistory', history)
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('保存搜索历史失败', error)
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchValue: e.detail })
  },

  // 执行搜索
  onSearch() {
    const keyword = this.data.searchValue.trim()
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      })
      return
    }
    
    this.performSearch(keyword)
  },

  // 清空搜索
  onClear() {
    this.setData({
      searchValue: '',
      hasSearched: false,
      displayResults: []
    })
  },

  // 执行搜索（模拟数据）
  performSearch(keyword) {
    this.setData({ isSearching: true })
    this.saveSearchHistory(keyword)
    
    // 模拟搜索延迟
    setTimeout(() => {
      // 模拟搜索结果
      const results = {
        products: this.mockSearchProducts(keyword),
        scenic: this.mockSearchScenic(keyword),
        foods: this.mockSearchFoods(keyword),
        heritage: this.mockSearchHeritage(keyword)
      }
      
      this.setData({
        searchResults: results,
        isSearching: false,
        hasSearched: true
      })
      
      this.updateDisplayResults()
    }, 500)
  },

  // 切换Tab
  onTabChange(e) {
    this.setData({ activeTab: e.detail.index })
    this.updateDisplayResults()
  },

  // 更新显示结果
  updateDisplayResults() {
    const { activeTab, searchResults } = this.data
    let displayResults = []
    
    switch (activeTab) {
      case 0: // 全部
        displayResults = [
          ...searchResults.products.map(item => ({ ...item, type: 'product', typeLabel: '农产品' })),
          ...searchResults.scenic.map(item => ({ ...item, type: 'scenic', typeLabel: '景点' })),
          ...searchResults.foods.map(item => ({ ...item, type: 'food', typeLabel: '美食' })),
          ...searchResults.heritage.map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' }))
        ]
        break
      case 1: // 农产品
        displayResults = searchResults.products.map(item => ({ ...item, type: 'product', typeLabel: '农产品' }))
        break
      case 2: // 景点
        displayResults = searchResults.scenic.map(item => ({ ...item, type: 'scenic', typeLabel: '景点' }))
        break
      case 3: // 美食
        displayResults = searchResults.foods.map(item => ({ ...item, type: 'food', typeLabel: '美食' }))
        break
      case 4: // 非遗
        displayResults = searchResults.heritage.map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' }))
        break
    }
    
    this.setData({ displayResults })
  },

  // 模拟搜索农产品
  mockSearchProducts(keyword) {
    const allProducts = [
      { id: 'p1', name: '南溪土蜂蜜 500g', price: 68, sales: 2156, image: 'https://via.placeholder.com/200/FFB74D/FFFFFF?text=土蜂蜜' },
      { id: 'p2', name: '当季新鲜柑橘', price: 35.8, sales: 1867, image: 'https://via.placeholder.com/200/FF9800/FFFFFF?text=柑橘' },
      { id: 'p3', name: '有机蔬菜礼盒', price: 58, sales: 956, image: 'https://via.placeholder.com/200/8BC34A/FFFFFF?text=蔬菜' },
      { id: 'p4', name: '山泉米 10斤装', price: 45, sales: 1523, image: 'https://via.placeholder.com/200/81C784/FFFFFF?text=山泉米' }
    ]
    return allProducts.filter(item => item.name.toLowerCase().includes(keyword.toLowerCase()))
  },

  // 模拟搜索景点
  mockSearchScenic(keyword) {
    const allScenic = [
      { id: 's1', name: '南溪古街', description: '千年古镇，明清建筑', rating: 4.8, checkIns: 5230, image: 'https://via.placeholder.com/200/42A5F5/FFFFFF?text=古街' },
      { id: 's2', name: '云台山风景区', description: '登高望远，云海日出', rating: 4.7, checkIns: 4180, image: 'https://via.placeholder.com/200/5C6BC0/FFFFFF?text=云台山' },
      { id: 's3', name: '南溪文庙', description: '明代建筑，文化底蕴', rating: 4.6, checkIns: 2890, image: 'https://via.placeholder.com/200/7E57C2/FFFFFF?text=文庙' }
    ]
    return allScenic.filter(item => item.name.toLowerCase().includes(keyword.toLowerCase()) || item.description.includes(keyword))
  },

  // 模拟搜索美食
  mockSearchFoods(keyword) {
    const allFoods = [
      { id: 'f1', name: '南溪豆腐脑', price: 12, rating: 4.9, shop: '百年老店', checkIns: 1520, image: 'https://via.placeholder.com/200/FF9800/FFFFFF?text=豆腐脑' },
      { id: 'f2', name: '南溪烧鹅', price: 88, rating: 4.8, shop: '老字号', checkIns: 2340, image: 'https://via.placeholder.com/200/FFA726/FFFFFF?text=烧鹅' },
      { id: 'f3', name: '竹筒饭', price: 28, rating: 4.7, shop: '农家乐', checkIns: 980, image: 'https://via.placeholder.com/200/8BC34A/FFFFFF?text=竹筒饭' }
    ]
    return allFoods.filter(item => item.name.toLowerCase().includes(keyword.toLowerCase()))
  },

  // 模拟搜索非遗
  mockSearchHeritage(keyword) {
    const allHeritage = [
      { id: 'h1', name: '精品蜀绣双面绣', description: '国家级非遗', price: 2880, tags: ['国家级', '纯手工'], image: 'https://via.placeholder.com/200/AB47BC/FFFFFF?text=蜀绣' },
      { id: 'h2', name: '蜀锦手机壳', description: '省级非遗', price: 128, tags: ['文创', '实用'], image: 'https://via.placeholder.com/200/9C27B0/FFFFFF?text=蜀锦' },
      { id: 'h3', name: '蜀绣DIY体验课', description: '非遗体验', price: 199, tags: ['体验', '学习'], image: 'https://via.placeholder.com/200/EC407A/FFFFFF?text=DIY' },
      { id: 'h4', name: '竹编工艺品', description: '传统手工艺', price: 88, tags: ['传统', '手工'], image: 'https://via.placeholder.com/200/66BB6A/FFFFFF?text=竹编' }
    ]
    return allHeritage.filter(item => item.name.toLowerCase().includes(keyword.toLowerCase()) || item.description.includes(keyword))
  },

  // 点击热门搜索
  clickHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

  // 点击历史搜索
  clickHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

  // 清空历史
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('globalSearchHistory', [])
          this.setData({ searchHistory: [] })
        }
      }
    })
  },

  // 跳转详情
  goToDetail(e) {
    const { type, id } = e.currentTarget.dataset
    let url = ''
    
    switch (type) {
      case 'product':
        url = `/pages/product-detail/product-detail?id=${id}`
        break
      case 'scenic':
        url = `/pages/scenic/scenic`
        break
      case 'food':
        url = `/pages/scenic/scenic?tab=food`
        break
      case 'heritage':
        url = `/pages/heritage/heritage`
        break
    }
    
    if (url) {
      wx.navigateTo({ url })
    }
  }
})

