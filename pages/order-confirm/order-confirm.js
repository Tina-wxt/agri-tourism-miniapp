// pages/order-confirm/order-confirm.js
// 页面名称：订单确认页
// 页面定位：用户确认订单信息并提交订单

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 订单类型：cart-购物车结算，buy-立即购买，activity-活动报名，hotel-酒店预订
    orderType: 'buy',
    
    // 商品列表
    products: [],
    
    // 收货地址
    address: null,
    
    // 备注
    remark: '',
    
    // 配送方式
    deliveryMethod: 'express', // express-快递配送，pickup-自提
    
    // 费用明细
    goodsAmount: 0, // 商品总额
    deliveryFee: 0, // 配送费
    couponDiscount: 0, // 优惠券优惠
    totalAmount: 0, // 总计
    
    // 优惠券相关
    showCouponPopup: false,
    selectedCoupon: null,
    availableCoupons: [],
    unavailableCoupons: [],
    
    // 是否显示地址选择器
    showAddressPicker: false,
    
    // 联系方式
    contactPhone: '',
    contactName: ''
  },

  onLoad(options) {
    const { type, productId, quantity, spec } = options
    
    this.setData({ orderType: type || 'buy' })
    
    if (type === 'cart') {
      // 从购物车结算
      this.loadCartProducts()
    } else if (type === 'buy' && productId) {
      // 立即购买
      this.loadSingleProduct(productId, quantity || 1, spec)
    }
    
    // 加载默认收货地址
    this.loadDefaultAddress()
    
    // 检查是否有预选优惠券
    this.checkPreselectedCoupon()
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 从地址选择页返回时，重新加载地址
    const selectedAddress = wx.getStorageSync('selectedAddress')
    if (selectedAddress) {
      this.setData({ address: selectedAddress })
      wx.removeStorageSync('selectedAddress')
      this.calculateFees()
    }
  },

  // 加载购物车商品
  loadCartProducts() {
    const checkoutProducts = wx.getStorageSync('checkoutProducts') || []
    this.setData({ products: checkoutProducts })
    this.calculateFees()
  },

  // 加载单个商品
  loadSingleProduct(productId, quantity, spec) {
    // Mock商品数据
    const product = {
      _id: productId,
      name: '登峰村红松茸',
      price: 39.9,
      quantity: parseInt(quantity),
      spec: spec || '500g/份',
      image: 'https://via.placeholder.com/150x150/D2691E/FFFFFF?text=红松茸'
    }
    
    this.setData({ products: [product] })
    this.calculateFees()
  },

  // 加载默认收货地址
  loadDefaultAddress() {
    wx.cloud.callFunction({
      name: 'getAddresses'
    }).then(res => {
      if (res.result && res.result.success && res.result.data.length > 0) {
        const addresses = res.result.data
        const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0]
        
        if (defaultAddress) {
          this.setData({ address: defaultAddress })
          this.calculateFees()
        }
      }
    }).catch(err => {
      console.error('加载地址失败:', err)
      // 降级到本地存储
      const addresses = wx.getStorageSync('addresses') || []
      const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0]
      
      if (defaultAddress) {
        this.setData({ address: defaultAddress })
        this.calculateFees()
      }
    })
  },

  // 计算费用
  calculateFees() {
    const { products, deliveryMethod, selectedCoupon } = this.data
    
    // 计算商品总额
    let goodsAmount = 0
    products.forEach(product => {
      goodsAmount += product.price * product.quantity
    })
    
    // 计算配送费（满50免运费，自提免运费）
    let deliveryFee = 0
    if (deliveryMethod === 'express') {
      deliveryFee = goodsAmount >= 50 ? 0 : 6
    }
    
    // 计算优惠券优惠
    let couponDiscount = 0
    if (selectedCoupon && goodsAmount >= selectedCoupon.condition) {
      couponDiscount = selectedCoupon.amount
    }
    
    // 计算总计
    const totalAmount = Math.max(0, goodsAmount + deliveryFee - couponDiscount)
    
    this.setData({
      goodsAmount: goodsAmount.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      couponDiscount: couponDiscount.toFixed(2),
      totalAmount: totalAmount.toFixed(2)
    })
    
    // 加载可用优惠券
    this.loadAvailableCoupons(goodsAmount)
  },

  // 选择收货地址
  selectAddress() {
    wx.navigateTo({
      url: '/pages/address-list/address-list?from=order',
      fail: () => {
        wx.showToast({
          title: '地址管理开发中',
          icon: 'none'
        })
      }
    })
  },

  // 添加收货地址
  addAddress() {
    wx.navigateTo({
      url: '/pages/address-edit/address-edit',
      fail: () => {
        wx.showToast({
          title: '地址管理开发中',
          icon: 'none'
        })
      }
    })
  },

  // 选择配送方式
  selectDelivery(e) {
    const method = e.currentTarget.dataset.method
    this.setData({ deliveryMethod: method })
    this.calculateFees()
  },

  // 备注输入
  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  // 检查预选优惠券
  checkPreselectedCoupon() {
    const app = getApp()
    const selectedCouponId = app.globalData.selectedCoupon
    
    if (selectedCouponId) {
      const userCoupons = wx.getStorageSync('userCoupons') || []
      const coupon = userCoupons.find(c => c.couponId === selectedCouponId && c.status === 'available')
      
      if (coupon) {
        this.setData({ selectedCoupon: coupon })
        this.calculateFees()
      }
      
      // 清除全局状态
      app.globalData.selectedCoupon = null
    }
  },

  // 加载可用优惠券
  loadAvailableCoupons(goodsAmount) {
    const userCoupons = wx.getStorageSync('userCoupons') || []
    const available = userCoupons.filter(c => c.status === 'available')
    
    const availableCoupons = available.filter(c => goodsAmount >= c.condition)
    const unavailableCoupons = available.filter(c => goodsAmount < c.condition)
    
    this.setData({
      availableCoupons,
      unavailableCoupons
    })
  },

  // 打开优惠券选择弹窗
  openCouponPopup() {
    this.setData({ showCouponPopup: true })
  },

  // 关闭优惠券选择弹窗
  closeCouponPopup() {
    this.setData({ showCouponPopup: false })
  },

  // 选择优惠券
  selectCoupon(e) {
    const { id } = e.currentTarget.dataset
    const coupon = this.data.availableCoupons.find(c => c.couponId === id)
    
    if (coupon) {
      this.setData({ selectedCoupon: coupon })
      this.calculateFees()
    }
  },

  // 不使用优惠券
  notUseCoupon() {
    this.setData({ selectedCoupon: null })
    this.calculateFees()
    this.closeCouponPopup()
  },

  // 确认使用优惠券
  confirmCoupon() {
    this.closeCouponPopup()
    
    if (this.data.selectedCoupon) {
      wx.showToast({
        title: `已优惠¥${this.data.couponDiscount}`,
        icon: 'success'
      })
    }
  },

  // 去领取优惠券
  goToCoupon() {
    wx.navigateTo({
      url: '/pages/coupon/coupon'
    })
  },

  // 联系人姓名输入
  onNameInput(e) {
    this.setData({ contactName: e.detail.value })
  },

  // 联系电话输入
  onPhoneInput(e) {
    this.setData({ contactPhone: e.detail.value })
  },

  // 提交订单
  submitOrder() {
    const { products, address, totalAmount, deliveryMethod, remark, contactName, contactPhone } = this.data
    
    // 验证
    if (products.length === 0) {
      wx.showToast({ title: '订单为空', icon: 'none' })
      return
    }
    
    if (deliveryMethod === 'express' && !address) {
      wx.showToast({ title: '请选择收货地址', icon: 'none' })
      return
    }
    
    if (deliveryMethod === 'pickup') {
      if (!contactName) {
        wx.showToast({ title: '请输入联系人姓名', icon: 'none' })
        return
      }
      if (!contactPhone || !/^1[3-9]\d{9}$/.test(contactPhone)) {
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }
    }
    
    // 创建订单
    const orderId = 'ORD' + Date.now()
    const order = {
      _id: orderId,
      id: orderId,
      type: this.data.orderType,
      products: products,
      address: address,
      deliveryMethod: deliveryMethod,
      contactName: contactName,
      contactPhone: contactPhone,
      remark: remark,
      goodsAmount: parseFloat(this.data.goodsAmount),
      deliveryFee: parseFloat(this.data.deliveryFee),
      totalAmount: parseFloat(totalAmount),
      status: 'pending', // pending-待付款，paid-待发货，shipped-配送中，completed-已完成，cancelled-已取消
      createTime: new Date().toISOString()
    }
    
    // 创建订单到云数据库
    wx.showLoading({ title: '创建订单...' })
    
    const db = wx.cloud.database()
    const orderData = {
      ...order,
      createTime: new Date()
    }
    delete orderData.id // 移除本地生成的 id，使用云数据库的 _id
    
    db.collection('orders').add({
      data: orderData
    }).then(res => {
      wx.hideLoading()
      const orderId = res._id
      
      // 如果是购物车结算，清空购物车中已结算的商品
      if (this.data.orderType === 'cart') {
        let cart = wx.getStorageSync('cart') || []
        const checkoutProductIds = products.map(p => p._id)
        cart = cart.filter(item => !checkoutProductIds.includes(item._id))
        wx.setStorageSync('cart', cart)
        wx.removeStorageSync('checkoutProducts')
      }
      
      // 跳转到支付页面
      wx.redirectTo({
        url: `/pages/payment/payment?orderId=${orderId}&amount=${totalAmount}`,
        fail: () => {
          wx.showToast({
            title: '跳转失败',
            icon: 'none'
          })
        }
      })
    }).catch(err => {
      wx.hideLoading()
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '创建订单失败，请重试',
        icon: 'none'
      })
    })
  }
})
