// pages/traffic/traffic.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    trafficExpanded: {
      drive: false,
      public: false,
      charter: false
    }
  },

  onLoad() {
    
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 切换交通方式展开/收起
  toggleTraffic(e) {
    const { type } = e.currentTarget.dataset
    const trafficExpanded = { ...this.data.trafficExpanded }
    trafficExpanded[type] = !trafficExpanded[type]
    this.setData({ trafficExpanded })
  },

  // 打开导航
  openMap() {
    const latitude = 23.2993  // 南溪镇大致纬度
    const longitude = 116.0849 // 南溪镇大致经度
    const name = '南溪水乡'
    
    wx.openLocation({
      latitude: latitude,
      longitude: longitude,
      name: name,
      address: '广东省揭阳市普宁市南溪镇',
      scale: 18,
      success: () => {
        console.log('打开地图成功')
      },
      fail: (err) => {
        console.error('打开地图失败:', err)
        wx.showToast({
          title: '请先授权位置信息',
          icon: 'none'
        })
      }
    })
  },

  // 联系包车
  contactCharter() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        })
      }
    })
  }
})
















