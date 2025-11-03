// pages/my-activities/my-activities.js
// 页面名称：我的活动/预约
// 页面定位：管理用户的活动报名和酒店预订

const app = getApp()

Page({
  data: {
    showAIFloat: false,
    
    // Tab配置
    tabs: [
      { key: 'activity', name: '活动报名' },
      { key: 'hotel', name: '酒店预订' }
    ],
    activeTab: 'activity',
    
    // 活动列表
    activities: [],
    
    // 酒店预订列表
    hotels: [],
    
    // 加载状态
    loading: false
  },

  onLoad(options) {
    const tab = options.tab || 'activity'
    this.setData({ activeTab: tab })
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadData()
  },

  // Tab切换
  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
  },

  // 加载数据
  loadData() {
    this.setData({ loading: true })
    
    const db = wx.cloud.database()
    
    // 从云数据库查询订单
    db.collection('orders')
      .where({
        orderType: db.command.in(['activity', 'hotel'])
      })
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        const orders = res.data || []
        
        // 筛选活动和酒店订单
        const activities = orders
          .filter(order => order.orderType === 'activity')
          .map(order => ({
            id: order.targetId,
            orderId: order._id,
            name: order.targetName,
            date: order.bookingDate,
            time: order.bookingTime || '',
            status: order.status,
            totalAmount: order.totalAmount,
            visitorName: order.visitorName,
            visitorPhone: order.visitorPhone,
            ...order
          }))
        
        const hotels = orders
          .filter(order => order.orderType === 'hotel')
          .map(order => ({
            id: order.targetId,
            orderId: order._id,
            name: order.targetName,
            checkInDate: order.bookingDate,
            checkOutDate: order.checkoutDate || '',
            roomType: order.roomType || '',
            status: order.status,
            totalAmount: order.totalAmount,
            visitorName: order.visitorName,
            visitorPhone: order.visitorPhone,
            ...order
          }))
        
        this.setData({
          activities,
          hotels,
          loading: false
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载预约数据失败:', err)
        
        this.setData({ loading: false })
        
        wx.showToast({
          title: '加载失败，请重试',
          icon: 'none'
        })
      })
  },

  // 查看详情
  viewDetail(e) {
    const { id, type } = e.currentTarget.dataset
    
    if (type === 'activity') {
      wx.navigateTo({
        url: `/pages/activity-detail/activity-detail?id=${id}`
      })
    } else if (type === 'hotel') {
      wx.navigateTo({
        url: `/pages/hotel-detail/hotel-detail?id=${id}`
      })
    }
  },

  // 取消预约
  cancelBooking(e) {
    const { orderid, type } = e.currentTarget.dataset
    
    wx.showModal({
      title: '确认取消',
      content: '取消后将自动退款到原支付账户，确定要取消吗？',
      confirmText: '确认取消',
      cancelText: '再想想',
      confirmColor: '#F44336',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...' })
          
          // 调用云函数取消订单
          wx.cloud.callFunction({
            name: 'cancelOrder',
            data: {
              orderId: orderid
            }
          }).then(res => {
            wx.hideLoading()
            
            if (res.result && res.result.success) {
              const refundAmount = res.result.refundAmount || 0
              
              wx.showModal({
                title: '取消成功',
                content: `已取消${type === 'activity' ? '活动报名' : '酒店预订'}，¥${refundAmount}将在1-3个工作日退回原支付账户`,
                showCancel: false,
                confirmText: '我知道了',
                success: () => {
                  // 刷新列表
                  this.loadData()
                }
              })
            } else {
              wx.showToast({
                title: res.result?.message || '取消失败',
                icon: 'none'
              })
            }
          }).catch(err => {
            wx.hideLoading()
            console.error('取消订单失败:', err)
            wx.showToast({
              title: '取消失败，请重试',
              icon: 'none'
            })
          })
        }
      }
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

  // 删除记录（只能删除已取消或已完成的订单）
  deleteRecord(e) {
    const { orderid } = e.currentTarget.dataset
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该记录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          
          const db = wx.cloud.database()
          
          // 删除订单记录
          db.collection('orders')
            .doc(orderid)
            .remove()
            .then(res => {
              wx.hideLoading()
              
              wx.showToast({
                title: '已删除',
                icon: 'success'
              })
              
              setTimeout(() => {
                this.loadData()
              }, 500)
            })
            .catch(err => {
              wx.hideLoading()
              console.error('删除失败:', err)
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              })
            })
        }
      }
    })
  }
})

