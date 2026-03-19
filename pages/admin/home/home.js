Page({
  data: {
    adminKey: '',
    isAdminMode: false
  },

  onLoad() {
    const isAdminMode = wx.getStorageSync('isAdminMode') || false
    this.setData({ isAdminMode })
  },

  onShow() {
    const isAdminMode = wx.getStorageSync('isAdminMode') || false
    this.setData({ isAdminMode })
  },

  onKeyChange(e) {
    this.setData({ adminKey: e.detail })
  },

  verifyAdmin() {
    const adminKey = (this.data.adminKey || '').trim()
    if (!adminKey) {
      wx.showToast({ title: '请输入管理员密钥', icon: 'none' })
      return
    }

    // 简化验证，直接在前端验证
    if (adminKey === 'admin123') {
      wx.setStorageSync('isAdminMode', true)
      this.setData({ isAdminMode: true, adminKey: '' })
      wx.showToast({ title: '进入管理员模式', icon: 'success' })
    } else {
      wx.showToast({ title: '密钥错误', icon: 'none' })
    }
  },

  exitAdmin() {
    wx.setStorageSync('isAdminMode', false)
    this.setData({ isAdminMode: false })
    wx.showToast({ 
      title: '已退出管理员模式', 
      icon: 'none',
      duration: 1500
    })
    
    // 延迟一下再跳转，让用户看到提示
    setTimeout(() => {
      wx.switchTab({ url: '/pages/user/user' })
    }, 1500)
  },

  goToCreateSpot() {
    wx.navigateTo({ url: '/pages/admin/spot-create/spot-create' })
  },

  goToCreateProduct() {
    wx.navigateTo({ url: '/pages/admin/product-create/product-create' })
  }
})
