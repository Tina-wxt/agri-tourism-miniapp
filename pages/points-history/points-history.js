// pages/points-history/points-history.js
Page({
  data: {
    userPoints: 1000,
    pointsHistory: []
  },

  onLoad() {
    this.loadUserPoints()
    this.loadPointsHistory()
  },

  onShow() {
    this.loadUserPoints()
  },

  // 加载用户积分
  loadUserPoints() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.setData({
        userPoints: userInfo.points || 1000
      })
    }
  },

  // 加载积分历史
  loadPointsHistory() {
    // 从缓存获取积分历史
    const history = wx.getStorageSync('pointsHistory') || []
    
    // 如果没有历史记录，添加一条初始记录
    if (history.length === 0) {
      history.push({
        id: Date.now(),
        type: 'init',
        amount: 1000,
        description: '新用户注册赠送',
        createTime: new Date().toLocaleString()
      })
      wx.setStorageSync('pointsHistory', history)
    }
    
    this.setData({
      pointsHistory: history.reverse() // 最新的在前面
    })
  },

  // 跳转到积分商城
  goToExchange() {
    wx.navigateTo({
      url: '/pages/points-exchange/points-exchange',
      fail: () => {
        wx.showToast({
          title: '积分商城功能开发中',
          icon: 'none'
        })
      }
    })
  }
})

