Page({
  data: {
    adminKey: '',
    isAdminMode: false,
    currentType: 'scenic',
    navItems: [
      { id: 'scenic', name: '景点' },
      { id: 'activities', name: '活动' },
      { id: 'farms', name: '农场' },
      { id: 'products', name: '商品' }
    ],
    createTitle: '新增景点',
    createDesc: '填写名称、坐标、图文、视频',
    listTitle: '景点列表',
    searchKeyword: '',
    rows: [],
    filteredRows: [],
    isLoading: false
  },

  onLoad() {
    const isAdminMode = wx.getStorageSync('isAdminMode') || false
    this.setData({ isAdminMode }, () => {
      if (isAdminMode) this.switchType('scenic')
    })
  },

  onShow() {
    const isAdminMode = wx.getStorageSync('isAdminMode') || false
    this.setData({ isAdminMode }, () => {
      if (isAdminMode) this.switchType(this.data.currentType || 'scenic')
    })
  },

  onKeyChange(e) {
    this.setData({ adminKey: e.detail })
  },

  verifyAdmin() {
    const adminKey = (this.data.adminKey || '').trim()
    if (!adminKey) {
      wx.showToast({ title: '请输入管理员密钥', icon: 'none' })
      return
    }

    if (adminKey === 'admin123') {
      wx.setStorageSync('isAdminMode', true)
      this.setData({ isAdminMode: true, adminKey: '' })
      this.switchType('scenic')
      wx.showToast({ title: '进入管理员模式', icon: 'success' })
    } else {
      wx.showToast({ title: '密钥错误', icon: 'none' })
    }
  },

  exitAdmin() {
    wx.setStorageSync('isAdminMode', false)
    this.setData({ isAdminMode: false })
    wx.showToast({ title: '已退出管理员模式', icon: 'none', duration: 1200 })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/user/user' })
    }, 1200)
  },

  onNavTap(e) {
    const type = e.currentTarget.dataset.id
    this.switchType(type)
  },

  async switchType(type) {
    const panelMap = {
      scenic: {
        createTitle: '新增景点',
        createDesc: '填写名称、坐标、图文、视频',
        listTitle: '景点列表'
      },
      activities: {
        createTitle: '新增活动',
        createDesc: '填写活动时间、地点、图文信息',
        listTitle: '活动列表'
      },
      farms: {
        createTitle: '新增农场',
        createDesc: '填写农场信息、经纬度、配图',
        listTitle: '农场列表'
      },
      products: {
        createTitle: '新增商品',
        createDesc: '填写商品名称、价格、库存、图片',
        listTitle: '商品列表'
      }
    }

    const panel = panelMap[type] || panelMap.scenic
    this.setData({
      currentType: type,
      createTitle: panel.createTitle,
      createDesc: panel.createDesc,
      listTitle: panel.listTitle,
      searchKeyword: '',
      rows: [],
      filteredRows: []
    })

    await this.fetchListByType(type)
  },

  async fetchListByType(type) {
    this.setData({ isLoading: true })
    try {
      const res = await wx.cloud.callFunction({
        name: 'getData',
        data: {
          collection: type,
          action: 'list',
          page: 1,
          pageSize: 200,
          orderBy: { field: 'createdAt', order: 'desc' }
        }
      })

      const list = (res.result && res.result.data) || []

      // 1) 按当前分类做一次前端兜底过滤，避免历史脏数据串类型
      const typedList = list.filter(item => this.isItemMatchType(item, type))

      // 2) 去重：同名+同地址只保留一条，解决你提到的“搜索结果重复”
      const dedupMap = new Map()
      typedList.forEach(item => {
        const name = String(item.name || item.title || '').trim()
        const location = String(item.address || item.location || item.town || item.desc || '').trim()
        const key = `${name}__${location}`
        if (!dedupMap.has(key)) {
          dedupMap.set(key, item)
        }
      })

      const rows = Array.from(dedupMap.values()).map(item => ({
        id: item._id || item.id,
        name: item.name || item.title || '未命名',
        location: item.address || item.location || item.town || item.desc || '',
        img: item.cover || item.image || item.img || (item.images && item.images[0]) || '/images/default.png'
      }))

      this.setData({
        rows,
        filteredRows: rows,
        isLoading: false
      })
    } catch (e) {
      this.setData({
        rows: [],
        filteredRows: [],
        isLoading: false
      })
      wx.showToast({ title: '列表加载失败', icon: 'none' })
    }
  },

  isItemMatchType(item, type) {
    if (!item || !type) return false

    // 优先使用显式类型字段
    const explicitType = item.type || item.contentType || item.categoryType
    if (explicitType) {
      const t = String(explicitType).toLowerCase()
      if (type === 'activities') return t.includes('activity') || t.includes('活动')
      if (type === 'products') return t.includes('product') || t.includes('商品')
      if (type === 'farms') return t.includes('farm') || t.includes('农场')
      if (type === 'scenic') return t.includes('scenic') || t.includes('spot') || t.includes('景点')
    }

    // 无显式类型时用字段特征兜底判断
    if (type === 'activities') {
      return !!(item.time || item.startTime || item.place || item.enrollCount)
    }
    if (type === 'products') {
      return !!(item.price || item.sales || item.stock)
    }
    if (type === 'farms') {
      return !!(item.farmType || item.farmName || item.area)
    }

    // scenic 默认放宽，避免漏掉原有景点数据
    return true
  },

  onSearchInput(e) {
    const keyword = String((e.detail && e.detail.value) || '').trim()
    const rows = this.data.rows || []
    const type = this.data.currentType

    if (!keyword) {
      this.setData({
        searchKeyword: '',
        filteredRows: rows
      })
      return
    }

    const lowerKeyword = keyword.toLowerCase()

    // 景点搜索只按名称优先匹配，避免地址字段过宽导致“搜什么都命中”
    const matched = rows.filter(item => {
      const name = String(item.name || '').toLowerCase()
      const location = String(item.location || '').toLowerCase()

      if (type === 'scenic') {
        return name.includes(lowerKeyword)
      }

      return name.includes(lowerKeyword) || location.includes(lowerKeyword)
    })

    // 再做一次去重，避免渲染层出现重复
    const uniq = []
    const seen = new Set()
    matched.forEach(item => {
      const key = type === 'scenic'
        ? String(item.name || '').trim()
        : `${item.id || ''}-${item.name || ''}-${item.location || ''}`
      if (!seen.has(key)) {
        seen.add(key)
        uniq.push(item)
      }
    })

    this.setData({
      searchKeyword: keyword,
      filteredRows: uniq
    })
  },

  getCreatePage(type) {
    const pathMap = {
      scenic: '/pages/admin/spot-create/spot-create',
      activities: '/pages/admin/activity-create/activity-create',
      farms: '/pages/admin/farm-create/farm-create',
      products: '/pages/admin/product-create/product-create'
    }
    return pathMap[type] || pathMap.scenic
  },

  onCreateTap() {
    wx.navigateTo({ url: this.getCreatePage(this.data.currentType) })
  },

  onDeleteTap(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return

    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确认继续？',
      success: async (res) => {
        if (!res.confirm) return
        wx.showLoading({ title: '删除中...' })
        try {
          await wx.cloud.callFunction({
            name: 'adminDeleteItem',
            data: {
              collection: this.data.currentType,
              id
            }
          })
          wx.hideLoading()
          wx.showToast({ title: '已删除', icon: 'success' })
          this.fetchListByType(this.data.currentType)
        } catch (error) {
          wx.hideLoading()
          wx.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    })
  },

  onRowTap(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const page = this.getCreatePage(this.data.currentType)
    wx.navigateTo({ url: `${page}?id=${id}&type=${this.data.currentType}` })
  }
})