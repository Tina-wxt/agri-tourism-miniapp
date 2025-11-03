// pages/qrcode-generator/qrcode-generator.js
// 二维码生成器（管理员工具）

Page({
  data: {
    qrcodeTypes: [
      { name: '打卡点', value: 'checkin' },
      { name: '景点', value: 'spot' },
      { name: '活动', value: 'activity' },
      { name: '产品溯源', value: 'product' }
    ],
    selectedType: 'checkin',
    
    // 打卡点列表
    checkinPoints: [
      { id: 'dagang', name: '大港码头' },
      { id: 'xiawei', name: '下尾王村古村落' },
      { id: 'guzhen', name: '南溪古镇' },
      { id: 'lanzhai', name: '兰寨南江文化基地' },
      { id: 'dawan', name: '大湾古村' },
      { id: 'hongshan', name: '洪山洞自然保护区' },
      { id: 'farm', name: '生态农场' },
      { id: 'temple', name: '南岩古寺' },
      { id: 'river', name: '南江河畔' },
      { id: 'museum', name: '南溪文化馆' }
    ],
    
    // 景点列表
    spots: [
      { id: '1', name: '南溪古镇' },
      { id: '2', name: '兰寨南江文化创意基地' },
      { id: '3', name: '大湾古村' },
      { id: '4', name: '洪山洞自然保护区' }
    ],
    
    generatedQRCodes: []
  },

  onLoad() {
    // 生成所有打卡点二维码
    this.generateAllCheckinQRCodes()
  },

  // 类型切换
  onTypeChange(e) {
    this.setData({
      selectedType: e.detail.value
    })
  },

  // 生成所有打卡点二维码
  generateAllCheckinQRCodes() {
    const qrcodes = this.data.checkinPoints.map(point => ({
      name: point.name,
      content: `CHECKIN_${point.id}`,
      type: 'checkin'
    }))
    
    this.setData({
      generatedQRCodes: qrcodes
    })
  },

  // 生成所有景点二维码
  generateAllSpotQRCodes() {
    const qrcodes = this.data.spots.map(spot => ({
      name: spot.name,
      content: `SPOT_${spot.id}`,
      type: 'spot'
    }))
    
    this.setData({
      generatedQRCodes: qrcodes
    })
  },

  // 复制二维码内容
  copyContent(e) {
    const { content } = e.currentTarget.dataset
    wx.setClipboardData({
      data: content,
      success: () => {
        wx.showToast({
          title: '已复制到剪贴板',
          icon: 'success'
        })
      }
    })
  },

  // 导出说明
  exportGuide() {
    wx.showModal({
      title: '二维码制作说明',
      content: '1. 复制二维码内容\n2. 访问在线二维码生成器（如 cli.im）\n3. 粘贴内容生成二维码\n4. 下载并打印\n5. 放置在对应景点',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})

