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
    ticketStatus: 'unused' // unused, used, expired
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
      this.setData({ order })
      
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
    wx.setClipboardData({
      data: this.data.orderId,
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
    const ticketData = {
      type: 'TICKET',
      orderId: order.id,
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
  }
})
