const DataService = require('../../utils/dataService')

Page({
  data: {
    id: '',
    loading: true,
    spot: null,
    currentImage: 0,
    recommendedHotels: [],
    reviews: [],
    reviewStats: {
      averageScore: 0,
      totalCount: 0
    }
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ id })
    this.loadSpotDetail(id)
  },

  async loadSpotDetail(id) {
    if (!id) {
      this.setData({ loading: false, spot: null })
      return
    }

    this.setData({ loading: true })
    try {
      const res = await DataService.getScenicDetail(id)
      let spot = res && res.data ? res.data : null

      // 兜底保护：如果详情接口返回的不是当前请求ID，按列表精确匹配一次，避免串详情
      const requestId = String(id)
      if (spot) {
        const detailId = String(spot._id || spot.id || spot.legacyId || '')
        if (!detailId || detailId !== requestId) {
          spot = null
        }
      }

      if (!spot) {
        const listRes = await DataService.getScenic({ pageSize: 200 })
        const list = listRes.data || []
        spot = list.find(item => String(item._id || item.id || item.legacyId) === requestId) || null
      }

      if (!spot) {
        this.setData({ loading: false, spot: null })
        return
      }

      const images = this.normalizeImages(spot)
            this.setData({
        loading: false,
        spot: {
          id: spot._id || spot.id || id,
          name: spot.name || '景点详情',
          category: spot.category || '景点',
          description: spot.description || spot.desc || '暂无介绍',
          address: spot.address || spot.location || spot.town || '暂无地址',
          openTime: spot.openTime || '以现场为准',
          phone: spot.phone || '',
          price: spot.price,
          rating: spot.rating || 0,
          checkIns: spot.checkIns || 0,
          lat: spot.lat || spot.latitude,
          lng: spot.lng || spot.longitude,
          images
        }
      })

      this.loadRecommendedHotels()
      this.loadSpotReviews(requestId)
    } catch (error) {
      console.error('加载景点详情失败:', error)
      this.setData({ loading: false, spot: null })
      wx.showToast({ title: '景点详情加载失败', icon: 'none' })
    }
  },

  normalizeImages(spot) {
    const arr = []
    if (Array.isArray(spot.images)) {
      arr.push(...spot.images.filter(Boolean))
    }
    if (spot.image) arr.unshift(spot.image)
    if (spot.img) arr.unshift(spot.img)
    if (spot.cover) arr.unshift(spot.cover)

    const uniq = []
    const set = new Set()
    arr.forEach(url => {
      const key = String(url).trim()
      if (key && !set.has(key)) {
        set.add(key)
        uniq.push(key)
      }
    })

    return uniq.length ? uniq : ['/images/default.png']
  },

  async loadRecommendedHotels() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getHotels',
        data: { page: 1, pageSize: 3, type: 'all' }
      })
      const list = (res.result && res.result.success && res.result.data && res.result.data.list) || []
      const recommendedHotels = list.map(item => ({
        id: item._id || item.id,
        name: item.name || '精选住宿',
        image: item.coverImg || item.image || item.img || '/images/default.png',
        price: item.price || 0,
        rating: item.rating || 0,
        address: item.address || item.location || ''
      }))
      this.setData({ recommendedHotels })
    } catch (e) {
      this.setData({ recommendedHotels: [] })
    }
  },

  async loadSpotReviews(spotId) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getSpotReviews',
        data: { spotId: String(spotId), pageNum: 1, pageSize: 20 }
      })
      const data = (res.result && res.result.success && res.result.data) || {}
      this.setData({
        reviews: data.reviews || [],
        reviewStats: data.stats || { averageScore: 0, totalCount: 0 }
      })
    } catch (e) {
      this.setData({
        reviews: [],
        reviewStats: { averageScore: 0, totalCount: 0 }
      })
    }
  },

  goHotelDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/hotel-detail/hotel-detail?id=${id}` })
  },

  onSwiperChange(e) {
    this.setData({ currentImage: e.detail.current || 0 })
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/guide/guide' })
    })
  },

  goMap() {
    const spot = this.data.spot
    if (!spot || !spot.lat || !spot.lng) {
      wx.showToast({ title: '暂无坐标信息', icon: 'none' })
      return
    }
    wx.openLocation({
      latitude: Number(spot.lat),
      longitude: Number(spot.lng),
      name: spot.name || '景点',
      address: spot.address || '',
      scale: 16
    })
  },

  callPhone() {
    const phone = (this.data.spot && this.data.spot.phone) || ''
    if (!phone) {
      wx.showToast({ title: '暂无联系电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: String(phone) })
  }
})
