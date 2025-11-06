// pages/order-list/order-list.js
// 页面名称：订单列表
// 页面定位：展示用户的所有订单

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // Tab标签
    tabs: [
      { key: 'all', name: '全部' },
      { key: 'pending', name: '待付款' },
      { key: 'paid', name: '待发货' },
      { key: 'shipped', name: '配送中' },
      { key: 'completed', name: '已完成' }
    ],
    activeTab: 'all',
    
    // 订单列表
    orders: [],
    
    // 加载状态
    loading: false,
    
    // 空状态
    isEmpty: false
  },

  onLoad(options) {
    const tab = parseInt(options.tab) || 0
    const activeTab = this.data.tabs[tab].key
    
    this.setData({ activeTab })
    this.loadOrders(activeTab)
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 刷新订单列表
    this.loadOrders(this.data.activeTab)
  },

  // Tab切换
  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
    this.loadOrders(key)
  },

  // 加载订单列表
  loadOrders(status) {
    this.setData({ loading: true })
    
    // 从云数据库读取订单（排除酒店订单，只显示商品订单）
    // 注意：云数据库会自动过滤当前用户的订单（_openid）
    const db = wx.cloud.database()
    
    // 构建查询条件：排除酒店订单，只查询商品订单
    // 注意：如果 orderType 字段不存在，则认为是商品订单（兼容旧数据）
    let whereCondition = {}
    
    // 按状态筛选
    if (status !== 'all') {
      whereCondition.status = status
    }
    
    // 云数据库会自动添加 _openid 条件，只查询当前用户的订单
    db.collection('orders')
      .where(whereCondition)
      .orderBy('createTime', 'desc')
      .limit(50)
      .get()
      .then(res => {
      console.log('查询到的订单总数:', res.data.length)
      console.log('订单详情:', res.data.map(o => ({
        id: o._id,
        orderType: o.orderType,
        status: o.status
      })))
      
      // 处理订单数据，排除酒店订单，只保留商品订单
      const orders = (res.data || [])
        .filter(order => {
          // 排除酒店订单（orderType === 'hotel'）
          // 如果 orderType 不存在或为空，则认为是商品订单（兼容旧数据）
          const isNotHotel = !order.orderType || order.orderType !== 'hotel'
          console.log('订单', order._id, 'orderType:', order.orderType, '是否保留:', isNotHotel)
          return isNotHotel
        })
        .map(order => {
          // 如果订单没有 id 字段，使用 _id
          if (!order.id && order._id) {
            order.id = order._id
          }
          return order
        })
      
      console.log('过滤后的商品订单数:', orders.length)
      console.log('订单数据:', orders)
      
      this.setData({
        orders: orders,
        loading: false,
        isEmpty: orders.length === 0
      }, () => {
        console.log('setData完成，当前orders数量:', this.data.orders.length)
        console.log('当前loading状态:', this.data.loading)
        console.log('当前isEmpty状态:', this.data.isEmpty)
        console.log('orders数组:', this.data.orders)
      })
    }).catch(err => {
      console.error('加载订单失败:', err)
      this.setData({
        orders: [],
        loading: false,
        isEmpty: true
      })
      wx.showToast({
        title: '加载订单失败',
        icon: 'none'
      })
    })
  },

  // 查看订单详情
  viewOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${orderId}`,
      fail: () => {
        wx.showToast({
          title: '订单详情开发中',
          icon: 'none'
        })
      }
    })
  },

  // 取消订单
  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '提示',
      content: '确定要取消订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus(orderId, 'cancelled')
          wx.showToast({
            title: '已取消',
            icon: 'success'
          })
          
          // 刷新列表
          setTimeout(() => {
            this.loadOrders(this.data.activeTab)
          }, 500)
        }
      }
    })
  },

  // 去支付
  payOrder(e) {
    const { id, amount } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${id}&amount=${amount}`
    })
  },

  // 确认收货
  confirmReceive(e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '提示',
      content: '确认已收到商品吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus(orderId, 'completed')
          wx.showToast({
            title: '确认成功',
            icon: 'success'
          })
          
          // 刷新列表
          setTimeout(() => {
            this.loadOrders(this.data.activeTab)
          }, 500)
        }
      }
    })
  },

  // 删除订单
  deleteOrder(e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.showModal({
      title: '提示',
      content: '确定要删除订单吗？',
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database()
          db.collection('orders').doc(orderId).remove().then(() => {
            wx.showToast({
              title: '已删除',
              icon: 'success'
            })
            
            // 刷新列表
            setTimeout(() => {
              this.loadOrders(this.data.activeTab)
            }, 500)
          }).catch(err => {
            console.error('删除订单失败:', err)
            wx.showToast({
              title: '删除失败，请重试',
              icon: 'none'
            })
          })
        }
      }
    })
  },

  // 更新订单状态
  updateOrderStatus(orderId, status) {
    wx.cloud.callFunction({
      name: 'updateOrderStatus',
      data: {
        orderId: orderId,
        status: status
      }
    }).then(res => {
      if (res.result && res.result.success) {
        // 刷新订单列表
        this.loadOrders(this.data.activeTab)
      } else {
        wx.showToast({
          title: res.result.message || '操作失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      console.error('更新订单状态失败:', err)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      })
    })
  },

  // 联系客服
  contactService() {
    wx.makePhoneCall({
      phoneNumber: '0663-2831234',
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        })
      }
    })
  }
})
