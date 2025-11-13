// pages/checkin-progress/checkin-progress.js
const app = getApp()
const { XI_XIAOYOU_DIALOGS } = require('../../utils/xiXiaoyouConfig');

Page({
  data: {
    showAIFloat: false,
    checkPoints: [
      { id: 'dagang', name: '大港码头', lat: 23.1475, lng: 111.5631, points: 10, desc: '千年古港，见证南溪繁华' },
      { id: 'xiawei', name: '下尾王村古村落', lat: 23.1580, lng: 111.5720, points: 10, desc: '岭南古村，文化瑰宝' },
      { id: 'guzhen', name: '南溪古镇', lat: 23.1455, lng: 111.5612, points: 10, desc: '水乡古镇，岭南明珠' },
      { id: 'lanzhai', name: '兰寨南江文化基地', lat: 23.1390, lng: 111.5550, points: 10, desc: '文化创意，艺术殿堂' },
      { id: 'dawan', name: '大湾古村', lat: 23.1520, lng: 111.5680, points: 10, desc: '古韵悠长，人文荟萃' },
      { id: 'hongshan', name: '洪山洞自然保护区', lat: 23.1123, lng: 111.5234, points: 10, desc: '天然氧吧，生态秘境' },
      { id: 'farm', name: '生态农场', lat: 23.1400, lng: 111.5600, points: 10, desc: '绿色农业，健康生活' },
      { id: 'temple', name: '南岩古寺', lat: 23.1350, lng: 111.5500, points: 10, desc: '佛教圣地，心灵净土' },
      { id: 'river', name: '南江河畔', lat: 23.1420, lng: 111.5580, points: 10, desc: '碧水悠悠，诗画江南' },
      { id: 'museum', name: '南溪文化馆', lat: 23.1460, lng: 111.5620, points: 10, desc: '文化宝库，传承历史' }
    ],
    checkinList: [],
    totalPoints: 100,
    currentPoints: 0,
    progress: 0,
    showSuccessPopup: false, // 显示成功弹窗
    lastCheckinPoints: 10 // 最后打卡获得的积分
  },

  onLoad(options) {
    this.loadCheckinData()
    
    // 如果从扫码进入，自动处理打卡
    if (options.qrcode) {
      this.handleCheckin(options.qrcode)
    }
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadCheckinData()
  },

  // 加载打卡数据
  loadCheckinData() {
    const checkinList = wx.getStorageSync('checkinList') || []
    const currentPoints = checkinList.length * 10
    const progress = (checkinList.length / this.data.checkPoints.length) * 100
    
    this.setData({
      checkinList: checkinList,
      currentPoints: currentPoints,
      progress: Math.round(progress)
    })
  },

  // 检查是否已打卡
  isCheckedIn(pointId) {
    return this.data.checkinList.some(item => item.pointId === pointId)
  },

  // 查看打卡点详情
  viewPoint(e) {
    const { id, name, lat, lng } = e.currentTarget.dataset
    
    wx.showModal({
      title: name,
      content: `是否前往${name}打卡？`,
      confirmText: '导航前往',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.openLocation({
            latitude: lat,
            longitude: lng,
            name: name,
            address: '广东省云浮市郁南县南溪镇',
            scale: 15
          })
        }
      }
    })
  },

  // 扫码打卡
  scanToCheckin() {
    wx.scanCode({
      success: (res) => {
        if (res.result.startsWith('CHECKIN_')) {
          this.handleCheckin(res.result)
        } else {
          wx.showToast({
            title: '这不是打卡二维码',
            icon: 'none'
          })
        }
      },
      fail: () => {
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        })
      }
    })
  },

  // 处理打卡
  async handleCheckin(qrcode) {
    const pointId = qrcode.split('_')[1]
    const point = this.data.checkPoints.find(p => p.id === pointId)
    
    if (!point) {
      wx.showToast({ title: '无效的打卡点', icon: 'none' })
      return
    }
    
    // 检查是否已打卡
    if (this.isCheckedIn(pointId)) {
      wx.showToast({ title: '该点已打卡过了', icon: 'none' })
      return
    }
    
    // 获取用户位置（可选验证）
    let location = null
    try {
      location = await this.getLocation()
    } catch (err) {
      console.warn('获取位置失败，使用默认位置:', err)
      // 使用打卡点位置作为默认位置（开发环境）
      location = {
        latitude: point.lat,
        longitude: point.lng
      }
    }
    
    // 验证距离（5000米范围内，开发环境宽松）
    const distance = this.calculateDistance(
      location.latitude, location.longitude,
      point.lat, point.lng
    )
    
    if (distance > 5000) {
      wx.showModal({
        title: '打卡失败',
        content: `您距离打卡点${point.name}还有${Math.round(distance)}米，请到达打卡点附近再扫码`,
        showCancel: false
      })
      return
    }
    
    // 记录打卡
    let checkinList = wx.getStorageSync('checkinList') || []
    checkinList.push({
      pointId: pointId,
      name: point.name,
      time: new Date().toLocaleString(),
      location: location
    })
    wx.setStorageSync('checkinList', checkinList)
    
    // 奖励积分
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      userInfo.points = (userInfo.points || 0) + point.points
      wx.setStorageSync('userInfo', userInfo)
    }
    
    // 刷新页面
    this.loadCheckinData()
    
    // 显示溪小柚庆祝动画
    this.showCheckinSuccessPopup(point.points)
    
    // 检查是否集齐
    if (checkinList.length === this.data.checkPoints.length) {
      // 延迟显示集齐奖励，让用户先看到庆祝动画
      setTimeout(() => {
        this.rewardCheckinComplete()
      }, 3500)
    }
  },

  // 获取用户位置
  getLocation() {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: resolve,
        fail: reject
      })
    })
  },

  // 计算两点距离（单位：米）
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  },

  // 集齐奖励
  rewardCheckinComplete() {
    wx.showModal({
      title: '🎉 恭喜集齐所有打卡点！',
      content: '您已获得"水乡寻宝大师"称号\n奖励：50元农产品优惠券\n+100积分',
      confirmText: '立即使用',
      cancelText: '查看排行榜',
      success: (res) => {
        // 发放优惠券
        let userCoupons = wx.getStorageSync('userCoupons') || []
        userCoupons.push({
          couponId: 'CHECKIN_REWARD_' + Date.now(),
          name: '寻宝大师奖励券',
          amount: 50,
          condition: 0,
          status: 'available',
          expireDate: this.getExpireDate(30),
          received: false
        })
        wx.setStorageSync('userCoupons', userCoupons)
        
        // 额外积分奖励
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          userInfo.points = (userInfo.points || 0) + 100
          wx.setStorageSync('userInfo', userInfo)
        }
        
        if (res.confirm) {
          wx.switchTab({ url: '/pages/category/category' })
        } else {
          wx.navigateTo({ url: '/pages/leaderboard/leaderboard' })
        }
      }
    })
  },

  // 获取过期日期
  getExpireDate(days) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return date.toISOString().split('T')[0]
  },

  // 查看排行榜
  goToLeaderboard() {
    wx.navigateTo({
      url: '/pages/leaderboard/leaderboard'
    })
  },

  // 关闭成功弹窗
  closeSuccessPopup() {
    this.setData({
      showSuccessPopup: false
    })
  },

  // 显示打卡成功弹窗（溪小柚庆祝）
  showCheckinSuccessPopup(points = 10) {
    this.setData({
      showSuccessPopup: true,
      lastCheckinPoints: points
    })
    
    // 3秒后自动关闭
    setTimeout(() => {
      this.setData({
        showSuccessPopup: false
      })
    }, 3000)
  }
})

