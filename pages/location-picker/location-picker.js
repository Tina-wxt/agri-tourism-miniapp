const amapService = require('../../utils/amapService')

Page({
  data: {
    keyword: '',
    cityName: '定位中',
    cityFilter: '',
    cityFilterLabel: '定位中',
    cityFilterMode: 'auto', // auto: 跟随当前位置城市, all: 全国
    poiList: [],
    selectedIndex: -1,
    loading: false,
    lat: 0,
    lng: 0,
    statusBarHeight: 20,
    navBarHeight: 44
  },

  onLoad(options) {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : {}
    const appBase = wx.getAppBaseInfo ? wx.getAppBaseInfo() : {}
    this.setData({
      statusBarHeight: Number(win.statusBarHeight || appBase.statusBarHeight || 20),
      navBarHeight: 44
    })

    const lat = Number(options.lat || 0)
    const lng = Number(options.lng || 0)
    if (lat && lng) {
      this.setData({ lat, lng })
      this.fetchNearby()
    } else {
      this.relocateCurrent()
    }
  },

  formatDistance(v) {
    const d = Number(v || 0)
    if (!d) return ''
    if (d < 1000) return `${Math.round(d)}m`
    return `${(d / 1000).toFixed(1)}km`
  },

  shortCityName(city = '') {
    return String(city || '').replace(/市$/, '') || '当前位置'
  },

  async fetchCityName() {
    const { lng, lat } = this.data
    if (!lng || !lat) return ''
    try {
      const regeo = await amapService.reverseGeocode(lng, lat)
      const c = (regeo && regeo.addressComponent) || {}
      const city = Array.isArray(c.city) ? '' : c.city
      const finalCity = city || c.district || c.province || '当前位置'
      this.setData({ cityName: finalCity })
      return finalCity
    } catch (error) {
      console.error('获取城市失败:', error)
      this.setData({ cityName: '当前位置' })
      return '当前位置'
    }
  },

  async fetchNearby(keyword = '') {
    const { lng, lat, cityFilterMode } = this.data
    if (!lng || !lat) return
    this.setData({ loading: true })

    try {
      const currentCity = await this.fetchCityName()

      const cityFilter = cityFilterMode === 'all' ? '' : currentCity
      const cityFilterLabel = cityFilterMode === 'all' ? '全部' : this.shortCityName(currentCity)
      this.setData({ cityFilter, cityFilterLabel })

      const aroundPois = await amapService.searchNearbyPOI(lng, lat, keyword, 10000, 1, 40)

      let textPois = []
      if (keyword) {
        textPois = await amapService.searchPOI(keyword, cityFilter, 1, 40)
      }

      const merged = [...(aroundPois || []), ...(textPois || [])]
      const seen = new Set()
      const list = merged
        .map((item, idx) => {
          const [plng, plat] = String(item.location || '').split(',')
          const key = `${item.name || ''}_${item.address || ''}_${item.location || idx}`
          if (seen.has(key)) return null
          seen.add(key)
          return {
            id: item.id || `${idx}_${item.name}`,
            name: item.name || '未知地点',
            address: item.address || item.pname || '',
            distance: Number(item.distance || 0),
            distanceText: this.formatDistance(item.distance),
            latitude: Number(plat || 0),
            longitude: Number(plng || 0),
            adname: item.adname || '',
            cityname: item.cityname || ''
          }
        })
        .filter(Boolean)

      this.setData({
        poiList: list,
        selectedIndex: list.length ? 0 : -1
      })
    } catch (error) {
      console.error('获取地点失败:', error)
      wx.showToast({ title: '地点获取失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  relocateCurrent() {
    this.setData({ loading: true })
    wx.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 5000,
      success: (loc) => {
        this.setData({
          lat: Number(loc.latitude || 0),
          lng: Number(loc.longitude || 0)
        })
        this.fetchNearby(this.data.keyword.trim())
      },
      fail: () => {
        this.setData({ loading: false })
        wx.showToast({ title: '定位失败，请开启定位权限', icon: 'none' })
      }
    })
  },

  chooseCityFilter() {
    const currentCityLabel = this.shortCityName(this.data.cityName)
    wx.showActionSheet({
      itemList: [currentCityLabel, '全部'],
      success: (res) => {
        const mode = res.tapIndex === 1 ? 'all' : 'auto'
        this.setData({ cityFilterMode: mode })
        this.fetchNearby(this.data.keyword.trim())
      }
    })
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value })
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.fetchNearby(this.data.keyword.trim())
    }, 300)
  },

  onSearch() {
    this.fetchNearby(this.data.keyword.trim())
  },

  selectPoi(e) {
    this.setData({ selectedIndex: Number(e.currentTarget.dataset.index) })
  },

  confirmLocation() {
    const { poiList, selectedIndex, lat, lng } = this.data
    if (!poiList.length || selectedIndex < 0) {
      wx.showToast({ title: '请选择地点', icon: 'none' })
      return
    }

    const poi = poiList[selectedIndex]
    const detail = {
      name: poi.name,
      address: poi.address,
      latitude: poi.latitude || lat,
      longitude: poi.longitude || lng,
      city: poi.cityname,
      district: poi.adname,
      source: 'amap-poi'
    }
    const displayText = poi.name + (poi.address ? ` · ${poi.address}` : '')

    const eventChannel = this.getOpenerEventChannel()
    eventChannel.emit('locationSelected', { detail, displayText })
    wx.navigateBack()
  },

  goBack() {
    wx.navigateBack()
  }
})
