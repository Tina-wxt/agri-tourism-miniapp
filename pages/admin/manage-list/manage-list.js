Page({
  data: {
    type: '',
    title: '内容管理',
    list: [],
    isLoading: false
  },

  onLoad(options) {
    const type = options.type || 'scenic'
    const titleMap = {
      scenic: '景点管理',
      activities: '活动管理',
      farms: '农场管理',
      products: '商品管理'
    }
    this.setData({
      type,
      title: titleMap[type] || '内容管理'
    })
    wx.setNavigationBarTitle({ title: titleMap[type] || '内容管理' })
    this.fetchList()
  },

  onPullDownRefresh() {
    this.fetchList().finally(() => wx.stopPullDownRefresh())
  },

  async fetchList() {
    this.setData({ isLoading: true })
    try {
      const res = await wx.cloud.callFunction({
        name: 'getData',
        data: {
          collection: this.data.type,
          action: 'list',
          page: 1,
          pageSize: 200,
          orderBy: { field: 'createdAt', order: 'desc' }
        }
      })
      const result = res.result || {}
      this.setData({
        list: result.data || [],
        isLoading: false
      })
    } catch (error) {
      this.setData({ isLoading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  getCreatePage(type) {
    const map = {
      scenic: '/pages/admin/spot-create/spot-create',
      activities: '/pages/admin/activity-create/activity-create',
      farms: '/pages/admin/farm-create/farm-create',
      products: '/pages/admin/product-create/product-create'
    }
    return map[type] || ''
  },

  onCreateTap() {
    const page = this.getCreatePage(this.data.type)
    if (!page) return
    wx.navigateTo({ url: page })
  },

  onCardTap(e) {
    const id = e.currentTarget.dataset.id
    const page = this.getCreatePage(this.data.type)
    if (!page || !id) return
    wx.navigateTo({ url: `${page}?id=${id}&type=${this.data.type}` })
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
          const res = await wx.cloud.callFunction({
            name: 'adminDeleteItemV2',
            data: {
              collection: this.data.type,
              id
            }
          })
          wx.hideLoading()
          if (res.result && res.result.success) {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.fetchList()
          } else {
            wx.showToast({ title: (res.result && res.result.message) || '删除失败', icon: 'none' })
          }
        } catch (error) {
          wx.hideLoading()
          const msg = (error && (error.errMsg || error.message)) ? String(error.errMsg || error.message).slice(0, 18) : '删除失败'
          wx.showToast({ title: msg, icon: 'none' })
          console.error('adminDeleteItem 调用失败:', {
            collection: this.data.type,
            id,
            error
          })
        }
      }
    })
  }
})
