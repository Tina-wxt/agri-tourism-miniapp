// pages/coupon/coupon.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    
    // Tab配置
    tabs: [
      { key: 'available', name: '可使用' },
      { key: 'used', name: '已使用' },
      { key: 'expired', name: '已过期' }
    ],
    activeTab: 'available',
    
    // 优惠券列表
    coupons: [],
    
    // 可领取优惠券
    availableCoupons: []
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadCoupons()
    this.loadAvailableCoupons()
  },

  // Tab切换
  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
    this.loadCoupons()
  },

  // 加载用户优惠券
  loadCoupons() {
    let allCoupons = wx.getStorageSync('userCoupons') || []
    const { activeTab } = this.data
    
    // 按状态筛选
    const coupons = allCoupons.filter(coupon => coupon.status === activeTab)
    
    this.setData({ coupons })
  },

  // 加载可领取优惠券
  loadAvailableCoupons() {
    // Mock可领取优惠券
    const availableCoupons = [
      { id: 'c_pro', name: '随心省Pro', amount: 125, condition: 0, desc: '125元通用券', source: '会员专享', icon: '🎁' },
      { id: 'c1', name: '新人专享券', amount: 10, condition: 50, desc: '满50可用', source: '新人礼包' },
      { id: 'c2', name: '农产品优惠券', amount: 20, condition: 100, desc: '满100可用', source: '商城活动' },
      { id: 'c3', name: '无门槛券', amount: 5, condition: 0, desc: '无门槛使用', source: '积分兑换' }
    ]
    
    this.setData({ availableCoupons })
  },

  // 领取优惠券
  receiveCoupon(e) {
    const { id, index } = e.currentTarget.dataset
    const coupon = this.data.availableCoupons.find(c => c.id === id)
    
    if (!coupon) return
    
    // 检查是否已领取
    let userCoupons = wx.getStorageSync('userCoupons') || []
    const alreadyReceived = userCoupons.some(c => c.id === id)
    
    if (alreadyReceived) {
      wx.showToast({
        title: '已领取过该优惠券',
        icon: 'none'
      })
      return
    }
    
    // 保存到用户优惠券
    const newCoupon = {
      ...coupon,
      couponId: 'UC' + Date.now(),
      receiveTime: new Date().toISOString(),
      expireDate: this.getExpireDate(30), // 30天有效期
      status: 'available'
    }
    
    userCoupons.push(newCoupon)
    wx.setStorageSync('userCoupons', userCoupons)
    
    // 更新可领取列表（标记为已领取）
    let availableCoupons = this.data.availableCoupons
    availableCoupons[index].received = true
    
    this.setData({ availableCoupons })
    
    wx.showToast({
      title: '领取成功！',
      icon: 'success',
      duration: 2000
    })
    
    // 刷新用户优惠券列表
    setTimeout(() => {
      this.loadCoupons()
      // 自动切换到"可使用"Tab
      this.setData({ activeTab: 'available' })
    }, 1000)
  },

  // 获取过期日期
  getExpireDate(days) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return date.toISOString().split('T')[0]
  },

  // 使用优惠券
  useCoupon(e) {
    const { id } = e.currentTarget.dataset
    
    // 跳转到商城，携带优惠券ID
    wx.switchTab({
      url: '/pages/category/category',
      success: () => {
        // 将选中的优惠券ID存储到全局
        app.globalData.selectedCoupon = id
        wx.showToast({
          title: '优惠券已选中',
          icon: 'success'
        })
      }
    })
  }
})

