/**
 * 工具函数库
 */

/**
 * 格式化时间
 */
const formatTime = (date, format = 'YYYY-MM-DD hh:mm:ss') => {
  if (!date) return ''
  
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours()
  const minute = d.getMinutes()
  const second = d.getSeconds()

  const formatNumber = n => {
    n = n.toString()
    return n[1] ? n : '0' + n
  }

  return format
    .replace('YYYY', year)
    .replace('MM', formatNumber(month))
    .replace('DD', formatNumber(day))
    .replace('hh', formatNumber(hour))
    .replace('mm', formatNumber(minute))
    .replace('ss', formatNumber(second))
}

/**
 * 格式化价格
 */
const formatPrice = (price) => {
  if (price === undefined || price === null) return '0.00'
  return Number(price).toFixed(2)
}

/**
 * 格式化积分
 */
const formatPoints = (points) => {
  if (points === undefined || points === null) return '0'
  return Number(points).toFixed(0)
}

/**
 * 防抖函数
 */
const debounce = (fn, delay = 500) => {
  let timer = null
  return function (...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

/**
 * 节流函数
 */
const throttle = (fn, delay = 500) => {
  let lastTime = 0
  return function (...args) {
    const now = Date.now()
    if (now - lastTime > delay) {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

/**
 * 订单状态文本映射
 */
const orderStatusMap = {
  'pending': '待支付',
  'paid': '待发货',
  'shipped': '配送中',
  'completed': '已完成',
  'cancelled': '已取消',
  'refunding': '退款中',
  'refunded': '已退款'
}

/**
 * 获取订单状态文本
 */
const getOrderStatusText = (status) => {
  return orderStatusMap[status] || '未知状态'
}

/**
 * 支付方式文本映射
 */
const paymentMethodMap = {
  'wechat': '微信支付',
  'alipay': '支付宝',
  'points': '积分兑换',
  'cod': '货到付款'
}

/**
 * 获取支付方式文本
 */
const getPaymentMethodText = (method) => {
  return paymentMethodMap[method] || '未知方式'
}

/**
 * 图片预览
 */
const previewImage = (current, urls) => {
  wx.previewImage({
    current: current,
    urls: urls
  })
}

/**
 * 拨打电话
 */
const makePhoneCall = (phoneNumber) => {
  wx.makePhoneCall({
    phoneNumber: phoneNumber
  })
}

/**
 * 复制到剪贴板
 */
const copyToClipboard = (data, tip = '复制成功') => {
  wx.setClipboardData({
    data: data,
    success: () => {
      wx.showToast({
        title: tip,
        icon: 'success'
      })
    }
  })
}

/**
 * 显示加载提示
 */
const showLoading = (title = '加载中...') => {
  wx.showLoading({
    title: title,
    mask: true
  })
}

/**
 * 隐藏加载提示
 */
const hideLoading = () => {
  wx.hideLoading()
}

/**
 * 显示成功提示
 */
const showSuccess = (title = '操作成功') => {
  wx.showToast({
    title: title,
    icon: 'success',
    duration: 2000
  })
}

/**
 * 显示失败提示
 */
const showError = (title = '操作失败') => {
  wx.showToast({
    title: title,
    icon: 'none',
    duration: 2000
  })
}

/**
 * 显示确认对话框
 */
const showConfirm = (content, title = '提示') => {
  return new Promise((resolve, reject) => {
    wx.showModal({
      title: title,
      content: content,
      success: (res) => {
        if (res.confirm) {
          resolve(true)
        } else {
          reject(false)
        }
      }
    })
  })
}

/**
 * 获取购物车总数量
 */
const getCartCount = () => {
  const cart = wx.getStorageSync('cart') || []
  return cart.reduce((total, item) => total + item.quantity, 0)
}

/**
 * 获取购物车总价
 */
const getCartTotalPrice = () => {
  const cart = wx.getStorageSync('cart') || []
  return cart
    .filter(item => item.selected)
    .reduce((total, item) => total + item.price * item.quantity, 0)
}

/**
 * 生成订单号
 */
const generateOrderNo = () => {
  const timestamp = Date.now()
  const random = Math.floor(Math.random() * 10000)
  return `${timestamp}${random}`
}

/**
 * 验证手机号
 */
const validatePhone = (phone) => {
  return /^1[3-9]\d{9}$/.test(phone)
}

/**
 * 获取相对时间（如：刚刚、5分钟前）
 */
const getRelativeTime = (timestamp) => {
  const now = Date.now()
  const diff = now - timestamp
  
  if (diff < 60000) {
    return '刚刚'
  } else if (diff < 3600000) {
    return `${Math.floor(diff / 60000)}分钟前`
  } else if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)}小时前`
  } else if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)}天前`
  } else {
    return formatTime(timestamp, 'YYYY-MM-DD')
  }
}

module.exports = {
  formatTime,
  formatPrice,
  formatPoints,
  debounce,
  throttle,
  getOrderStatusText,
  getPaymentMethodText,
  previewImage,
  makePhoneCall,
  copyToClipboard,
  showLoading,
  hideLoading,
  showSuccess,
  showError,
  showConfirm,
  getCartCount,
  getCartTotalPrice,
  generateOrderNo,
  validatePhone,
  getRelativeTime
}

