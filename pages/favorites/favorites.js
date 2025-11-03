// pages/favorites/favorites.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    
    // Tab配置
    tabs: [
      { key: 'product', name: '商品' },
      { key: 'spot', name: '景点' },
      { key: 'hotel', name: '酒店' },
      { key: 'activity', name: '活动' }
    ],
    activeTab: 'product',
    
    // 收藏列表
    favorites: [],
    isEmpty: false
  },

  onLoad(options) {
    const tab = options.tab || 'product'
    this.setData({ activeTab: tab })
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadFavorites()
  },

  // Tab切换
  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
    this.loadFavorites()
  },

  loadFavorites() {
    const { activeTab } = this.data
    
    wx.showLoading({ title: '加载中...' })
    
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: {
        itemType: activeTab === 'all' ? null : activeTab
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        this.setData({
          favorites: res.result.data || [],
          isEmpty: !res.result.data || res.result.data.length === 0
        })
      } else {
        wx.showToast({
          title: res.result?.message || '加载失败',
          icon: 'none'
        })
        this.setData({ favorites: [], isEmpty: true })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载收藏列表失败:', err)
      // 降级到本地存储
      const allFavorites = wx.getStorageSync('favorites') || []
      let favorites = allFavorites
      if (activeTab !== 'all') {
        favorites = allFavorites.filter(item => item.type === activeTab)
      }
      
      this.setData({
        favorites,
        isEmpty: favorites.length === 0
      })
    })
  },

  goToDetail(e) {
    const { index } = e.currentTarget.dataset
    const item = this.data.favorites[index]
    
    if (!item) return
    
    // 使用 itemId 而不是 id，使用 itemType 而不是 type
    const id = item.itemId
    const type = item.itemType
    
    let url = ''
    switch(type) {
      case 'product':
        url = `/pages/product-detail/product-detail?id=${id}`
        break
      case 'spot':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'hotel':
        url = `/pages/hotel-detail/hotel-detail?id=${id}`
        break
      case 'activity':
        url = `/pages/activity-detail/activity-detail?id=${id}`
        break
    }
    
    if (url) {
      wx.navigateTo({
        url,
        fail: () => {
          wx.showToast({
            title: '详情页开发中',
            icon: 'none'
          })
        }
      })
    }
  },

  removeFavorite(e) {
    e.stopPropagation()
    const { index } = e.currentTarget.dataset
    const item = this.data.favorites[index]
    
    if (!item) return
    
    wx.showLoading({ title: '取消中...' })
    
    wx.cloud.callFunction({
      name: 'removeFavorite',
      data: {
        itemId: item.itemId,
        itemType: item.itemType
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        wx.showToast({ title: '已取消收藏', icon: 'success' })
        // 重新加载收藏列表
        this.loadFavorites()
      } else {
        wx.showToast({
          title: res.result?.message || '取消失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('取消收藏失败:', err)
      wx.showToast({
        title: '取消失败，请重试',
        icon: 'none'
      })
    })
  },

  addToCart(e) {
    e.stopPropagation()
    const { index } = e.currentTarget.dataset
    const product = this.data.favorites[index]
    
    app.addToCart(product, 1)
  }
})
