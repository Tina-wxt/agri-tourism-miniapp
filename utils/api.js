/**
 * 云函数API封装
 */

// 调用云函数的通用方法
const callCloudFunction = (name, data = {}) => {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: name,
      data: data
    }).then(res => {
      if (res.result.success) {
        resolve(res.result)
      } else {
        wx.showToast({
          title: res.result.message || '操作失败',
          icon: 'none'
        })
        reject(res.result)
      }
    }).catch(err => {
      console.error(`云函数${name}调用失败:`, err)
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      })
      reject(err)
    })
  })
}

/**
 * 用户相关API
 */
const userApi = {
  // 初始化用户
  initUser: () => callCloudFunction('initUser', { initPoints: 1000 }),
  
  // 获取用户信息
  getUserInfo: () => callCloudFunction('getUserInfo'),
  
  // 更新用户信息
  updateUserInfo: (data) => callCloudFunction('updateUserInfo', data)
}

/**
 * 商品相关API
 */
const productApi = {
  // 获取商品列表
  getProducts: (params = {}) => callCloudFunction('getProducts', params),
  
  // 获取商品详情
  getProductDetail: (productId) => callCloudFunction('getProductDetail', { productId }),
  
  // 按分类获取商品
  getProductsByCategory: (category) => callCloudFunction('getProducts', { category }),
  
  // 搜索商品
  searchProducts: (keyword) => callCloudFunction('getProducts', { keyword })
}

/**
 * 订单相关API
 */
const orderApi = {
  // 创建订单
  createOrder: (orderData) => callCloudFunction('createOrder', orderData),
  
  // 获取我的订单列表
  getMyOrders: (status) => callCloudFunction('getMyOrders', { status }),
  
  // 获取订单详情
  getOrderDetail: (orderId) => callCloudFunction('getOrderDetail', { orderId }),
  
  // 更新订单状态
  updateOrderStatus: (orderId, status) => callCloudFunction('updateOrderStatus', { orderId, status }),
  
  // 取消订单
  cancelOrder: (orderId) => callCloudFunction('cancelOrder', { orderId })
}

/**
 * 支付相关API
 */
const paymentApi = {
  // 模拟支付
  mockPay: (orderId, payMethod) => callCloudFunction('mockPay', { orderId, payMethod }),
  
  // 积分支付
  payWithPoints: (orderId) => callCloudFunction('payWithPoints', { orderId })
}

/**
 * 积分相关API
 */
const pointsApi = {
  // 获取积分记录
  getPointsHistory: () => callCloudFunction('getPointsHistory'),
  
  // 积分兑换商品
  exchangeWithPoints: (productId, quantity) => callCloudFunction('exchangeWithPoints', { productId, quantity })
}

/**
 * 地址相关API
 */
const addressApi = {
  // 获取地址列表
  getAddressList: () => callCloudFunction('getAddressList'),
  
  // 获取默认地址
  getDefaultAddress: () => callCloudFunction('getDefaultAddress'),
  
  // 添加地址
  addAddress: (address) => callCloudFunction('addAddress', address),
  
  // 更新地址
  updateAddress: (addressId, address) => callCloudFunction('updateAddress', { addressId, ...address }),
  
  // 删除地址
  deleteAddress: (addressId) => callCloudFunction('deleteAddress', { addressId }),
  
  // 设置默认地址
  setDefaultAddress: (addressId) => callCloudFunction('setDefaultAddress', { addressId })
}

module.exports = {
  userApi,
  productApi,
  orderApi,
  paymentApi,
  pointsApi,
  addressApi
}

