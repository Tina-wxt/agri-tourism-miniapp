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
    const order = this.data.orders.find(o => (o._id || o.id) === orderId)
    
    wx.showModal({
      title: '提示',
      content: '确认已收到商品吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus(orderId, 'completed')
          // 同步到"我拥有的"列表
          if (order && order.orderType === 'product') {
            this.syncToOwnedItems(order)
          }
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

  // 同步订单到"我拥有的"列表
  syncToOwnedItems(order) {
    if (!order || order.orderType !== 'product' || !order.products || order.products.length === 0) {
      return
    }
    
    // 只同步已付款的订单
    if (order.status !== 'paid' && order.status !== 'shipped' && order.status !== 'completed') {
      return
    }

    // 获取收货人信息
    const recipient = order.address?.name || order.visitorName || order.contactName || '匿名'
    const phone = order.address?.phone || order.visitorPhone || order.contactPhone || ''
    const maskedPhone = phone ? phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''
    
    // 格式化订单时间（优先使用支付时间）
    const orderTime = this.formatDate(order.payTime || order.completeTime || new Date())
    const purchaseDate = orderTime
    
    // 获取现有的拥有的物品列表
    let ownedItems = wx.getStorageSync('ownedItems') || []
    const existingIds = new Set(ownedItems.map(item => item.id))
    
    // 遍历订单中的每个商品
    order.products.forEach((product, productIndex) => {
      // 获取商品数量（如果quantity存在且大于0，否则默认为1）
      const quantity = (product.quantity && product.quantity > 0) ? product.quantity : 1
      
      // 为每个商品创建多个卡片（根据quantity）
      for (let i = 0; i < quantity; i++) {
        // 为每个商品实例创建唯一的ID（订单ID + 商品索引 + 实例索引）
        const itemId = `${order._id || order.id}_${productIndex}_${i}`
        
        // 如果已经存在，跳过
        if (existingIds.has(itemId)) continue
        existingIds.add(itemId)
        
        // 确定商品分类
        let category = 'food'
        if (product.category) {
          category = product.category
        } else if (product.name && (product.name.includes('包') || product.name.includes('袋'))) {
          category = 'bag'
        }
        
        // 创建拥有的物品对象
        const ownedItem = {
          id: itemId,
          productId: product._id || product.id || '',
          name: product.name || '商品',
          image: product.image || product.img || '',
          spec: product.spec || product.specification || '',
          price: product.price || 0,
          quantity: 1, // 每个卡片代表1个商品
          purchaseDate: purchaseDate,
          orderTime: orderTime,
          category: category,
          recipient: recipient,
          phone: maskedPhone,
          orderId: order._id || order.id,
          orderNo: order.orderNo || order._id || order.id
        }
        
        ownedItems.push(ownedItem)
      }
    })
    
    // 保存到本地存储
    wx.setStorageSync('ownedItems', ownedItems)
  },

  // 格式化日期
  formatDate(date) {
    if (!date) return ''
    
    const d = date instanceof Date ? date : new Date(date)
    if (isNaN(d.getTime())) return ''
    
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    
    return `${year}.${month}.${day}`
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
