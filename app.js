// 农产品销售小程序 - 主入口文件
App({
  onLaunch: function () {
    // 添加全局错误处理
    this.setupGlobalErrorHandler()
    
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        // 此处请填写环境 ID, 环境 ID 可打开云控制台查看
        env: 'cloud1-6gipsb7i25b7525c', // TODO: 替换为您的云环境ID
        traceUser: true,
      })
    }

    // 检查并初始化用户
    this.initUser()
    
    // 获取系统信息
    this.getSystemInfo()
  },

  // 设置全局错误处理
  setupGlobalErrorHandler() {
    // 捕获未处理的Promise错误
    wx.onUnhandledRejection((res) => {
      console.warn('未处理的Promise错误:', res.reason)
      // 不显示错误提示，避免影响用户体验
    })

    // 捕获JS错误
    wx.onError((error) => {
      console.warn('JS运行错误:', error)
      // 如果是WebAssembly相关错误，静默处理
      if (error.includes('WebAssembly') || error.includes('WASM') || error.includes('draco')) {
        console.warn('WebAssembly相关错误，AR功能可能不可用')
        return
      }
    })
  },

  // 初始化用户（新用户赠送积分）
  initUser() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.nickName) {
      this.globalData.userInfo = userInfo
      console.log('已登录用户:', userInfo.nickName)
    } else {
      // 首次使用，引导用户授权（但不立即弹窗，在需要时再弹）
      console.log('用户未登录，将在需要时请求授权')
    }
  },
  
  // 获取用户信息（供页面调用）
  getUserProfile(callback) {
    wx.getUserProfile({
      desc: '用于完善会员资料',
      success: (res) => {
        const userInfo = res.userInfo
        // 添加初始积分和注册时间
        userInfo.points = userInfo.points || 1000 // 新用户赠送1000积分
        userInfo.registerTime = userInfo.registerTime || new Date().toISOString()
        userInfo.level = userInfo.level || 1
        
        // 保存用户信息
        wx.setStorageSync('userInfo', userInfo)
        this.globalData.userInfo = userInfo
        
        wx.showToast({
          title: '登录成功！获得1000积分',
          icon: 'success',
          duration: 2000
        })
        
        if (callback) callback(userInfo)
      },
      fail: (err) => {
        console.log('获取用户信息失败', err)
        wx.showToast({
          title: '取消登录',
          icon: 'none'
        })
        if (callback) callback(null)
      }
    })
  },

  // 获取系统信息
  getSystemInfo() {
    try {
      const windowInfo = wx.getWindowInfo()
      const deviceInfo = wx.getDeviceInfo()
      
      this.globalData.systemInfo = {
        ...windowInfo,
        ...deviceInfo
      }
      this.globalData.statusBarHeight = windowInfo.statusBarHeight
    } catch (e) {
      console.error('获取系统信息失败', e)
    }
  },

  // 全局数据
  globalData: {
    userInfo: null,
    systemInfo: null,
    statusBarHeight: 0,
    cart: [], // 购物车数据
    showAIFloat: false, // AI悬浮按钮显示状态（启动时不显示，只有离开AI页面后才显示）
    navigationParams: null, // TabBar页面跳转参数（用于传递type等参数）
    currentFilter: null,
    currentTripId: ''
  },

  // 获取购物车数量
  getCartCount() {
    const cart = wx.getStorageSync('cart') || []
    return cart.reduce((total, item) => total + item.quantity, 0)
  },

  // 添加到购物车
  addToCart(product, quantity = 1) {
    let cart = wx.getStorageSync('cart') || []
    const pid = String(product._id || product.id || '')
    if (!pid) {
      wx.showToast({ title: '商品信息异常', icon: 'none' })
      return cart
    }

    const normalized = {
      ...product,
      _id: pid,
      id: product.id || pid,
      image: product.image || product.img || (Array.isArray(product.images) ? product.images[0] : ''),
      images: Array.isArray(product.images) ? product.images : (product.image ? [product.image] : []),
      quantity,
      selected: true
    }

    const existIndex = cart.findIndex(item => String(item._id || item.id || '') === pid)
    
    if (existIndex > -1) {
      // 已存在，增加数量
      cart[existIndex].quantity += quantity
    } else {
      // 新商品
      cart.push(normalized)
    }
    
    wx.setStorageSync('cart', cart)
    this.globalData.cart = cart
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    })
    
    return cart
  },

  // 增加用户积分
  addPoints(amount, description, type = 'other') {
    try {
      // 获取当前用户信息
      let userInfo = wx.getStorageSync('userInfo') || { points: 1000 }
      const currentPoints = userInfo.points || 1000
      const newPoints = currentPoints + amount
      
      // 更新本地存储
      userInfo.points = newPoints
      wx.setStorageSync('userInfo', userInfo)
      
      // 记录积分历史（本地）
      let pointsHistory = wx.getStorageSync('pointsHistory') || []
      const record = {
        id: Date.now(),
        type: type,
        points: `+${amount}`,
        description: description,
        time: new Date().toLocaleString(),
        balance: newPoints
      }
      pointsHistory.unshift(record) // 新记录放在前面
      wx.setStorageSync('pointsHistory', pointsHistory)
      
      // 尝试同步到云数据库（可选，如果集合存在）
      this.syncPointsToCloud(amount, description, type, newPoints)
      
      return newPoints
    } catch (err) {
      console.error('增加积分失败:', err)
      return null
    }
  },

  // 同步积分到云数据库
  syncPointsToCloud(amount, description, type, balance) {
    try {
      const db = wx.cloud.database()
      const _ = db.command
      
      // 先更新用户的积分
      db.collection('users')
        .where({ _openid: wx.cloud.getOpenId || '{auto}' })
        .update({
          data: {
            points: balance,
            lastPointsUpdate: new Date()
          }
        })
        .catch(err => {
          console.warn('更新云数据库用户积分失败（可能集合不存在）:', err)
        })
      
      // 记录积分历史（如果集合存在）
      db.collection('pointsHistory')
        .add({
          data: {
            amount: amount,
            description: description,
            type: type,
            balance: balance,
            time: new Date(),
            _openid: wx.cloud.getOpenId || '{auto}'
          }
        })
        .catch(err => {
          console.warn('记录积分历史失败（可能集合不存在）:', err)
        })
    } catch (err) {
      console.warn('同步积分到云数据库失败:', err)
    }
  },

  // 获取用户积分
  getUserPoints() {
    const userInfo = wx.getStorageSync('userInfo') || { points: 1000 }
    return userInfo.points || 1000
  }
})

