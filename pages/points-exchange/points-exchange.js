// pages/points-exchange/points-exchange.js
// 页面名称：积分兑换
// 页面定位：使用积分兑换商品

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 用户积分
    userPoints: 0,
    
    // 兑换类型：cart-购物车结算，product-单品兑换
    exchangeType: 'product',
    
    // 商品信息
    products: [],
    
    // 所需积分
    requiredPoints: 0,
    
    // 是否积分足够
    isEnough: false
  },

  onLoad(options) {
    const { type, productId, quantity, spec } = options
    
    // 加载用户积分
    this.loadUserPoints()
    
    if (type === 'cart') {
      // 购物车结算
      this.loadCartProducts()
    } else if (productId) {
      // 单品兑换
      this.loadSingleProduct(productId, quantity || 1, spec)
    }
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 加载用户积分
  loadUserPoints() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const userPoints = userInfo.points || 0
    
    this.setData({ userPoints })
  },

  // 加载购物车商品
  loadCartProducts() {
    const checkoutProducts = wx.getStorageSync('checkoutProducts') || []
    
    // 计算所需积分
    let requiredPoints = 0
    checkoutProducts.forEach(product => {
      const productPoints = (product.points || Math.floor(product.price * 10))
      requiredPoints += productPoints * product.quantity
    })
    
    const isEnough = this.data.userPoints >= requiredPoints
    
    this.setData({
      exchangeType: 'cart',
      products: checkoutProducts,
      requiredPoints,
      isEnough
    })
  },

  // 加载单个商品
  loadSingleProduct(productId, quantity, spec) {
    // 从商品详情页传递的临时数据中获取商品信息
    const tempProduct = wx.getStorageSync('tempProduct') || null
    
    let product
    if (tempProduct && (tempProduct._id === productId || tempProduct._id === String(productId))) {
      // 使用从商品详情页传递的商品数据
      product = {
        ...tempProduct,
        quantity: parseInt(quantity),
        spec: spec || '500g/份',
        image: tempProduct.images && tempProduct.images[0] ? tempProduct.images[0] : ''
      }
    } else {
      // 如果没有临时数据，使用默认商品
      product = {
        _id: productId,
        name: '登峰村红松茸',
        price: 39.9,
        points: 200,
        quantity: parseInt(quantity),
        spec: spec || '500g/份',
        image: ''
      }
    }
    
    const requiredPoints = product.points * parseInt(quantity)
    const isEnough = this.data.userPoints >= requiredPoints
    
    this.setData({
      exchangeType: 'product',
      products: [product],
      requiredPoints,
      isEnough
    })
  },

  // 确认兑换
  confirmExchange() {
    const { isEnough, requiredPoints, userPoints, products } = this.data
    
    if (!isEnough) {
      wx.showModal({
        title: '积分不足',
        content: `您当前有${userPoints}积分，还需要${requiredPoints - userPoints}积分`,
        showCancel: false
      })
      return
    }
    
    // 扣除积分
    const userInfo = wx.getStorageSync('userInfo') || {}
    userInfo.points = userPoints - requiredPoints
    wx.setStorageSync('userInfo', userInfo)
    app.globalData.userInfo = userInfo
    
    // 添加积分历史记录
    let pointsHistory = wx.getStorageSync('pointsHistory') || []
    pointsHistory.unshift({
      id: 'PH' + Date.now(),
      type: 'exchange',
      points: -requiredPoints,
      reason: `兑换商品`,
      balance: userInfo.points,
      time: new Date().toISOString()
    })
    wx.setStorageSync('pointsHistory', pointsHistory)
    
    // 创建订单
    const orderId = 'ORD' + Date.now()
    const order = {
      _id: orderId,
      id: orderId,
      type: 'points',
      products: products,
      totalAmount: 0, // 积分兑换不需要支付
      totalPoints: requiredPoints,
      status: 'paid', // 积分兑换直接为已付款状态
      createTime: new Date().toISOString(),
      payTime: new Date().toISOString()
    }
    
    // 创建订单到云数据库
    wx.showLoading({ title: '创建订单...' })
    
    const db = wx.cloud.database()
    const orderData = {
      ...order,
      createTime: new Date()
    }
    delete orderData.id // 移除本地生成的 id
    
    db.collection('orders').add({
      data: orderData
    }).then(res => {
      wx.hideLoading()
      const orderId = res._id
      
      // 如果是购物车结算，清空购物车
      if (this.data.exchangeType === 'cart') {
        let cart = wx.getStorageSync('cart') || []
        const checkoutProductIds = products.map(p => p._id)
        cart = cart.filter(item => !checkoutProductIds.includes(item._id))
        wx.setStorageSync('cart', cart)
        wx.removeStorageSync('checkoutProducts')
      }
      
      // 显示成功提示
      wx.showToast({
        title: '兑换成功',
        icon: 'success',
        duration: 2000
      })
      
      // 跳转到订单详情
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/order-detail/order-detail?id=${orderId}`,
          fail: () => {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        })
      }, 2000)
    }).catch(err => {
      wx.hideLoading()
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '兑换失败，请重试',
        icon: 'none'
      })
    })
  },

  // 查看积分明细
  viewPointsHistory() {
    wx.navigateTo({
      url: '/pages/points-history/points-history'
    })
  }
})
