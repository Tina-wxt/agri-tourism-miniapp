// pages/order-detail/order-detail.js
// 页面名称：订单详情
// 页面定位：展示订单的完整信息

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 订单ID
    orderId: '',
    
    // 订单详情
    order: null,
    
    // 物流信息
    logistics: [],
    
    // 电子门票二维码
    showTicketQRCode: false,
    ticketQRCodeData: '',
    ticketStatus: 'unused', // unused, used, expired
    // 短订单号（仅用于展示，不用于复制或二维码）
    displayOrderNo: ''
  },

  onLoad(options) {
    const { id, orderId } = options
    const orderIdValue = id || orderId  // 兼容两种参数名
    
    if (!orderIdValue) {
      wx.showModal({
        title: '提示',
        content: '订单不存在',
        showCancel: false,
        success: () => {
          wx.navigateBack()
        }
      })
      return
    }
    
    this.setData({ orderId: orderIdValue })
    this.loadOrderDetail(orderIdValue)
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 加载订单详情
  loadOrderDetail(orderId) {
    wx.showLoading({ title: '加载中...' })
    
    const db = wx.cloud.database()
    db.collection('orders').doc(orderId).get().then(res => {
      wx.hideLoading()
      
      if (!res.data) {
        wx.showModal({
          title: '提示',
          content: '订单不存在',
          showCancel: false,
          success: () => {
            wx.navigateBack()
          }
        })
        return
      }
      
      const order = res.data
      
      // 确保订单有 id 字段（兼容性处理）
      if (!order.id && order._id) {
        order.id = order._id
      }
      
      // 格式化时间字段
      if (order.createTime) {
        order.createTime = this.formatTime(order.createTime)
      }
      if (order.payTime) {
        order.payTime = this.formatTime(order.payTime)
      }
      
      // 如果是活动订单，优先从products中获取图片
      if (order.orderType === 'activity') {
        // 如果products中有图片，直接使用
        if (order.products && order.products.length > 0 && order.products[0].image) {
          order.coverImg = order.products[0].image
          order.targetImage = order.products[0].image
        }
        // 如果还是没有图片且有targetId，从活动详情中获取图片
        if (!order.coverImg && !order.targetImage && order.targetId) {
          this.loadActivityImage(order.targetId, order)
        } else {
          this.setData({ order })
        }
      } else {
        this.setData({ order })
      }
      
      // 计算用于展示的短订单号
      const fullOrderNo = order.orderNo || order._id || order.id || ''
      const displayOrderNo = fullOrderNo && fullOrderNo.length > 10
        ? fullOrderNo.slice(-8)
        : fullOrderNo
      this.setData({ displayOrderNo })

      // 如果是景点/活动/酒店订单，生成电子门票二维码
      if (order.orderType && ['spot', 'activity', 'hotel'].includes(order.orderType) && order.status === 'paid') {
        this.generateTicketQRCode(order)
      }
      
      // 如果订单已发货，加载物流信息
      if (order.status === 'shipped' || order.status === 'completed') {
        this.loadLogistics(orderId)
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载订单详情失败:', err)
      wx.showModal({
        title: '提示',
        content: '订单加载失败，请重试',
        showCancel: false,
        success: () => {
          wx.navigateBack()
        }
      })
    })
  },

  // 加载物流信息（模拟数据）
  loadLogistics(orderId) {
    const mockLogistics = [
      { time: '2025-01-15 10:30', desc: '【南溪镇】您的包裹已签收，感谢使用顺丰速运' },
      { time: '2025-01-15 08:00', desc: '【南溪镇】快递员正在派件中，请保持电话畅通' },
      { time: '2025-01-14 20:30', desc: '【南溪镇】快件到达南溪营业点' },
      { time: '2025-01-14 15:00', desc: '【揭阳市】快件已从揭阳转运中心发出' },
      { time: '2025-01-14 10:00', desc: '【揭阳市】快件到达揭阳转运中心' },
      { time: '2025-01-13 18:00', desc: '【南溪镇】商家已发货' }
    ]
    
    this.setData({ logistics: mockLogistics })
  },

  // 复制订单号
  copyOrderNo() {
    const { order } = this.data
    const orderNo = order.orderNo || order._id || order.id || this.data.orderId
    wx.setClipboardData({
      data: orderNo,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success'
        })
      }
    })
  },

  // 取消订单
  cancelOrder() {
    wx.showModal({
      title: '提示',
      content: '确定要取消订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus('cancelled')
          wx.showToast({
            title: '已取消',
            icon: 'success'
          })
          
          setTimeout(() => {
            wx.navigateBack()
          }, 1000)
        }
      }
    })
  },

  // 去支付
  payOrder() {
    const { orderId, order } = this.data
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${orderId}&amount=${order.totalAmount}`
    })
  },

  // 确认收货
  confirmReceive() {
    wx.showModal({
      title: '提示',
      content: '确认已收到商品吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus('completed')
          wx.showToast({
            title: '确认成功',
            icon: 'success'
          })
          
          setTimeout(() => {
            this.loadOrderDetail(this.data.orderId)
          }, 1000)
        }
      }
    })
  },

  // 查看物流
  viewLogistics() {
    wx.showToast({
      title: '物流信息已展示',
      icon: 'none'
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
  },

  // 更新订单状态
  updateOrderStatus(status) {
    wx.cloud.callFunction({
      name: 'updateOrderStatus',
      data: {
        orderId: this.data.orderId,
        status: status
      }
    }).then(res => {
      if (res.result && res.result.success) {
        // 更新当前页面数据
        const order = {...this.data.order, status}
        this.setData({ order })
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

  // 生成电子门票二维码
  generateTicketQRCode(order) {
    // 生成包含订单信息的二维码数据
    const orderId = order.orderNo || order._id || order.id
    const ticketData = {
      type: 'TICKET',
      orderId: orderId,
      orderType: order.orderType, // spot, activity, hotel
      targetId: order.targetId, // 景点ID/活动ID/酒店ID
      targetName: order.targetName, // 名称
      visitorName: order.visitorName || order.contactName || '',
      visitorPhone: order.visitorPhone || order.contactPhone || '',
      visitorCount: order.visitorCount || order.roomCount || 1,
      bookingDate: order.bookingDate || order.checkInDate || '',
      createTime: order.createTime,
      validateTime: null, // 验票时间
      ticketStatus: 'unused' // unused, used, expired
    }
    
    // 将数据转为JSON字符串作为二维码内容
    const qrcodeContent = `TICKET_${JSON.stringify(ticketData)}`
    
    this.setData({
      ticketQRCodeData: qrcodeContent,
      ticketStatus: ticketData.ticketStatus
    })
  },

  // 显示电子门票
  showTicket() {
    this.setData({ showTicketQRCode: true })
  },

  // 关闭电子门票
  closeTicket() {
    this.setData({ showTicketQRCode: false })
  },

  // 保存二维码到相册
  saveTicketToAlbum() {
    wx.showToast({
      title: '请截图保存',
      icon: 'none'
    })
  },

  // 格式化时间
  formatTime(time) {
    if (!time) return '-'
    
    // 如果是对象（可能是云数据库返回的 Date 对象）
    if (typeof time === 'object' && time !== null) {
      // 检查是否是云数据库的 Date 对象（有 getTime 方法）
      if (typeof time.getTime === 'function') {
        time = time.getTime()
      } else if (time.constructor && time.constructor.name === 'Date') {
        // 尝试转换为时间戳
        try {
          time = new Date(time).getTime()
        } catch (e) {
          return String(time)
        }
      } else {
        // 如果是普通对象，尝试转换为字符串
        return String(time)
      }
    }
    
    // 如果是字符串，尝试解析
    if (typeof time === 'string') {
      // 检查是否已经是格式化好的时间字符串
      if (/^\d{4}-\d{2}-\d{2}/.test(time)) {
        return time
      }
      const date = new Date(time)
      if (isNaN(date.getTime())) {
        return time // 如果无法解析，返回原字符串
      }
      time = date.getTime()
    }
    
    // 如果是 Date 对象
    if (time instanceof Date) {
      time = time.getTime()
    }
    
    // 如果是时间戳（数字）
    if (typeof time === 'number') {
      const date = new Date(time)
      if (isNaN(date.getTime())) {
        return '-'
      }
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}`
    }
    
    return String(time)
  },

  // 加载活动图片
  loadActivityImage(activityId, order) {
    // 先设置订单数据，避免等待
    this.setData({ order })
    
    if (!activityId) {
      return
    }
    
    const db = wx.cloud.database()
    
    // 先尝试使用doc().get()方式
    db.collection('activities').doc(activityId).get().then(activityRes => {
      if (activityRes.data) {
        const activity = activityRes.data
        // 尝试多种图片字段
        const imageUrl = activity.coverImg || activity.coverImage || 
                        (activity.images && activity.images.length > 0 ? activity.images[0] : null) ||
                        activity.banner
        
        if (imageUrl) {
          // 如果活动详情中有图片，更新订单数据
          order.coverImg = imageUrl
          order.targetImage = imageUrl
          // 如果还没有targetName，也设置一下
          if (!order.targetName && (activity.name || activity.title)) {
            order.targetName = activity.name || activity.title
          }
          this.setData({ order })
        }
      }
    }).catch(err => {
      // 如果doc().get()失败，可能是ID不存在或格式不匹配
      // 静默处理，不影响页面显示
      // 订单数据已经设置，可以正常显示其他信息
    })
  }
})
