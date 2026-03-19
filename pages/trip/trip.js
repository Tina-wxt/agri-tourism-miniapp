const app = getApp()
const db = wx.cloud.database()

Page({
  data: {
    loading: true,
    currentTrip: null,
    activeDayIndex: 0
  },

  onLoad() {
    this.loadCurrentTrip()
  },

  onShow() {
    this.loadCurrentTrip()
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      })
    }
  },

  async loadCurrentTrip() {
    this.setData({ loading: true })
    try {
      const res = await db.collection('trips')
        .where({ status: 'active' })
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get()

      const currentTrip = res.data && res.data.length > 0 ? res.data[0] : null
      this.setData({
        currentTrip,
        loading: false,
        activeDayIndex: 0
      })
    } catch (error) {
      console.error('加载行程失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: '行程加载失败',
        icon: 'none'
      })
    }
  },

  goToGuide() {
    wx.switchTab({
      url: '/pages/guide/guide'
    })
  },

  openItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item) {
      return
    }
    if (item.type === 'spot' && item.refId) {
      wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${item.refId}` })
      return
    }
    if (item.type === 'activity' && item.refId) {
      wx.navigateTo({ url: `/pages/activity-detail/activity-detail?id=${item.refId}` })
      return
    }
    if (item.type === 'product' && item.refId) {
      wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${item.refId}` })
      return
    }
    wx.showToast({
      title: '详情完善中',
      icon: 'none'
    })
  },

  switchDay(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (Number.isNaN(index)) return
    this.setData({ activeDayIndex: index })
  },

  addTripItem() {
    wx.showToast({
      title: '添加行程开发中',
      icon: 'none'
    })
  },

  reserveItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item) {
      return
    }
    wx.navigateTo({
      url: `/pages/order-confirm/order-confirm?type=experience&name=${encodeURIComponent(item.name || '')}`
    })
  },

  editTrip() {
    wx.showToast({
      title: '行程调整开发中',
      icon: 'none'
    })
  },

  openTripDetail(e) {
    const item = e.currentTarget.dataset.item
    if (!item) {
      return
    }
    wx.navigateTo({
      url: `/pages/checkin-progress/checkin-progress?name=${encodeURIComponent(item.name || '')}`
    })
  },

  openAiOptimize() {
    wx.showToast({
      title: 'AI优化开发中',
      icon: 'none'
    })
  },

  openNavigation(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.latitude || !item.longitude) {
      wx.showToast({
        title: '暂无定位信息',
        icon: 'none'
      })
      return
    }
    wx.openLocation({
      latitude: item.latitude,
      longitude: item.longitude,
      name: item.name || '目的地',
      address: item.address || ''
    })
  },

  openAiOptimize() {
    wx.showToast({
      title: 'AI优化开发中',
      icon: 'none'
    })
  }
})
