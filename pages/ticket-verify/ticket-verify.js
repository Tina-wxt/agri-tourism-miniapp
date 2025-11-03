// pages/ticket-verify/ticket-verify.js
// 门票验证页面（工作人员使用）

Page({
  data: {
    showAIFloat: false,
    
    // 验证结果
    verifyResult: null, // null | 'success' | 'used' | 'expired' | 'invalid'
    ticketInfo: null,
    
    // 验证记录
    todayCount: 0,
    totalCount: 0,
    recentRecords: []
  },

  onLoad() {
    this.loadStatistics()
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 加载统计数据
  loadStatistics() {
    const records = wx.getStorageSync('verifyRecords') || []
    const today = new Date().toDateString()
    const todayRecords = records.filter(r => new Date(r.verifyTime).toDateString() === today)
    
    this.setData({
      todayCount: todayRecords.length,
      totalCount: records.length,
      recentRecords: records.slice(0, 10)
    })
  },

  // 扫码验证
  scanTicket() {
    wx.scanCode({
      onlyFromCamera: true,
      scanType: ['qrCode'],
      success: (res) => {
        this.verifyTicket(res.result)
      },
      fail: () => {
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        })
      }
    })
  },

  // 验证门票
  verifyTicket(qrcode) {
    console.log('扫描到的二维码:', qrcode)
    
    // 检查是否为门票二维码
    if (!qrcode.startsWith('TICKET_')) {
      this.setData({
        verifyResult: 'invalid',
        ticketInfo: null
      })
      return
    }

    try {
      // 解析门票数据
      const jsonStr = qrcode.replace('TICKET_', '')
      const ticketData = JSON.parse(jsonStr)
      
      console.log('门票数据:', ticketData)
      
      // 检查门票状态
      if (ticketData.ticketStatus === 'used') {
        this.setData({
          verifyResult: 'used',
          ticketInfo: ticketData
        })
        return
      }
      
      if (ticketData.ticketStatus === 'expired') {
        this.setData({
          verifyResult: 'expired',
          ticketInfo: ticketData
        })
        return
      }
      
      // 验证成功，更新门票状态
      this.updateTicketStatus(ticketData.orderId, 'used')
      
      // 保存验证记录
      this.saveVerifyRecord(ticketData)
      
      this.setData({
        verifyResult: 'success',
        ticketInfo: ticketData
      })
      
      // 播放成功提示音
      wx.vibrateShort()
      
    } catch (error) {
      console.error('解析门票失败:', error)
      this.setData({
        verifyResult: 'invalid',
        ticketInfo: null
      })
    }
  },

  // 更新门票状态
  updateTicketStatus(orderId, status) {
    // 更新订单中的门票状态到云数据库
    const db = wx.cloud.database()
    db.collection('orders').doc(orderId).update({
      data: {
        ticketStatus: status,
        validateTime: new Date(),
        updateTime: new Date()
      }
    }).then(() => {
      console.log('门票状态更新成功')
    }).catch(err => {
      console.error('更新门票状态失败:', err)
    })
  },

  // 保存验证记录
  saveVerifyRecord(ticketData) {
    let records = wx.getStorageSync('verifyRecords') || []
    
    const newRecord = {
      orderId: ticketData.orderId,
      orderType: ticketData.orderType,
      targetName: ticketData.targetName,
      visitorName: ticketData.visitorName,
      visitorCount: ticketData.visitorCount,
      verifyTime: new Date().toISOString(),
      operator: '工作人员' // 可以扩展为登录的工作人员姓名
    }
    
    records.unshift(newRecord)
    
    // 只保留最近500条记录
    if (records.length > 500) {
      records = records.slice(0, 500)
    }
    
    wx.setStorageSync('verifyRecords', records)
    
    // 更新统计数据
    this.loadStatistics()
  },

  // 重新扫码
  scanAgain() {
    this.setData({
      verifyResult: null,
      ticketInfo: null
    })
    this.scanTicket()
  },

  // 关闭结果
  closeResult() {
    this.setData({
      verifyResult: null,
      ticketInfo: null
    })
  },

  // 查看验证记录
  viewRecords() {
    wx.navigateTo({
      url: '/pages/verify-records/verify-records'
    })
  },

  // 格式化日期时间
  formatDateTime(dateStr) {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }
})

