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
    this.loadPointsHistory() // 每次显示时重新加载，确保数据同步
  },

  // 加载用户积分
  loadUserPoints() {
    // 优先从云数据库获取
    const db = wx.cloud.database()
    db.collection('users')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          const userInfo = res.data[0]
          const points = userInfo.points || 0
          
          // 更新本地存储
          const localUserInfo = wx.getStorageSync('userInfo') || {}
          localUserInfo.points = points
          wx.setStorageSync('userInfo', localUserInfo)
          
          this.setData({
            userPoints: points
          })
        } else {
          // 降级：从本地存储获取
          const userInfo = wx.getStorageSync('userInfo')
          if (userInfo) {
            this.setData({
              userPoints: userInfo.points || 0
            })
          }
        }
      })
      .catch(err => {
        console.error('获取用户积分失败:', err)
        // 降级：从本地存储获取
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          this.setData({
            userPoints: userInfo.points || 0
          })
        }
      })
  },

  // 加载积分历史
  loadPointsHistory() {
    // 优先从云数据库获取积分历史
    const db = wx.cloud.database()
    db.collection('pointsHistory')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .orderBy('time', 'desc')
      .limit(200)
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          // 格式化历史记录
          const history = res.data.map(item => ({
            id: item._id,
            type: item.type || 'other',
            points: item.points || `+${item.amount || 0}`,
            description: item.description || '',
            time: item.time ? new Date(item.time).toLocaleString() : new Date().toLocaleString(),
            balance: item.balance || 0
          }))
          
          this.setData({
            pointsHistory: history
          })
          
          // 同步到本地存储（用于离线访问）
          wx.setStorageSync('pointsHistory', history)
        } else {
          // 降级：从本地存储获取
          const history = wx.getStorageSync('pointsHistory') || []
          
          // 如果没有历史记录，添加一条初始记录
          if (history.length === 0) {
            const initRecord = {
              id: Date.now(),
              type: 'init',
              points: '+1000',
              description: '新用户注册赠送',
              time: new Date().toLocaleString(),
              balance: 1000
            }
            history.push(initRecord)
            wx.setStorageSync('pointsHistory', history)
          }
          
          this.setData({
            pointsHistory: history.reverse() // 最新的在前面
          })
        }
      })
      .catch(err => {
        console.error('获取积分历史失败:', err)
        // 降级：从本地存储获取
        const history = wx.getStorageSync('pointsHistory') || []
        
        // 如果没有历史记录，添加一条初始记录
        if (history.length === 0) {
          const initRecord = {
            id: Date.now(),
            type: 'init',
            points: '+1000',
            description: '新用户注册赠送',
            time: new Date().toLocaleString(),
            balance: 1000
          }
          history.push(initRecord)
          wx.setStorageSync('pointsHistory', history)
        }
        
        this.setData({
          pointsHistory: history.reverse() // 最新的在前面
        })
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

