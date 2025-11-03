// pages/cart/cart.js
const app = getApp()
const util = require('../../utils/util')

Page({
  data: {
    showAIFloat: false, // AI悬浮按钮
    cart: [],
    totalPrice: 0,
    totalPoints: 0, // 总积分
    selectedCount: 0,
    allSelected: false,
    isEmpty: false,
    
    // 支付方式选择弹窗
    showPaymentPopup: false,
    paymentMethod: 'normal' // normal-普通支付，points-积分兑换
  },

  onShow() {
    this.loadCart()
    // 购物车页面不再是TabBar页面，不需要设置selected
    // 显示AI悬浮按钮
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 加载购物车
  loadCart() {
    const cart = wx.getStorageSync('cart') || []
    
    this.setData({
      cart: cart,
      isEmpty: cart.length === 0
    }, () => {
      this.calculateTotal()
    })
  },

  // 计算总价
  calculateTotal() {
    const { cart } = this.data
    let totalPrice = 0
    let totalPoints = 0
    let selectedCount = 0
    let allSelected = true

    cart.forEach(item => {
      if (item.selected) {
        totalPrice += item.price * item.quantity
        selectedCount += item.quantity
        // 计算积分：价格*10*数量
        totalPoints += Math.floor(item.price * 10) * item.quantity
      } else {
        allSelected = false
      }
    })

    // 如果购物车为空，allSelected应该为false
    if (cart.length === 0) {
      allSelected = false
    }

    this.setData({
      totalPrice: totalPrice.toFixed(2),
      totalPoints: totalPoints,
      selectedCount,
      allSelected
    })
  },

  // 全选/取消全选
  toggleSelectAll() {
    const { cart, allSelected } = this.data
    const newCart = cart.map(item => ({
      ...item,
      selected: !allSelected
    }))

    this.setData({
      cart: newCart
    }, () => {
      wx.setStorageSync('cart', newCart)
      this.calculateTotal()
    })
  },

  // 选择/取消选择商品
  toggleSelect(e) {
    const index = e.currentTarget.dataset.index
    const { cart } = this.data
    
    cart[index].selected = !cart[index].selected

    this.setData({
      cart: cart
    }, () => {
      wx.setStorageSync('cart', cart)
      this.calculateTotal()
    })
  },

  // 数量改变
  onQuantityChange(e) {
    const index = e.currentTarget.dataset.index
    const { cart } = this.data
    const newQuantity = e.detail

    // 检查库存
    if (newQuantity > cart[index].stock) {
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      })
      return
    }

    cart[index].quantity = newQuantity

    this.setData({
      cart: cart
    }, () => {
      wx.setStorageSync('cart', cart)
      this.calculateTotal()
    })
  },

  // 删除商品
  deleteItem(e) {
    const index = e.currentTarget.dataset.index
    const { cart } = this.data

    wx.showModal({
      title: '提示',
      content: '确定要删除该商品吗？',
      success: (res) => {
        if (res.confirm) {
          cart.splice(index, 1)
          
          this.setData({
            cart: cart,
            isEmpty: cart.length === 0
          }, () => {
            wx.setStorageSync('cart', cart)
            this.calculateTotal()
            
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
          })
        }
      }
    })
  },

  // 清空购物车
  clearCart() {
    wx.showModal({
      title: '提示',
      content: '确定要清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            cart: [],
            isEmpty: true
          }, () => {
            wx.setStorageSync('cart', [])
            this.calculateTotal()
            
            wx.showToast({
              title: '已清空',
              icon: 'success'
            })
          })
        }
      }
    })
  },

  // 显示支付方式选择弹窗
  showPaymentModal() {
    const { selectedCount } = this.data

    if (selectedCount === 0) {
      wx.showToast({
        title: '请选择商品',
        icon: 'none'
      })
      return
    }

    this.setData({
      showPaymentPopup: true,
      paymentMethod: 'normal' // 默认普通支付
    })
  },

  // 关闭支付方式弹窗
  closePaymentPopup() {
    this.setData({
      showPaymentPopup: false
    })
  },

  // 选择支付方式
  selectPaymentMethod(e) {
    const method = e.currentTarget.dataset.method
    this.setData({
      paymentMethod: method
    })
  },

  // 确认结算
  confirmCheckout() {
    const { cart, paymentMethod } = this.data

    // 获取选中的商品
    const selectedProducts = cart.filter(item => item.selected)

    // 关闭弹窗
    this.setData({
      showPaymentPopup: false
    })

    // 将选中的商品存储到临时变量
    wx.setStorageSync('checkoutProducts', selectedProducts)

    // 根据支付方式跳转
    if (paymentMethod === 'points') {
      // 积分兑换
      wx.navigateTo({
        url: '/pages/points-exchange/points-exchange?type=cart'
      })
    } else {
      // 普通支付，跳转到订单确认页
      wx.navigateTo({
        url: '/pages/order-confirm/order-confirm?type=cart'
      })
    }
  },

  // 跳转到商品详情
  goToDetail(e) {
    const productId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${productId}`
    })
  },

  // 去首页逛逛
  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})

