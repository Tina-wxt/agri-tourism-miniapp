Page({
  data: {
    editId: '',
    form: {
      name: '',
      category: '',
      time: '',
      place: '',
      longitude: '',
      latitude: '',
      startDate: '',
      endDate: '',
      cover: '',
      images: [],
      description: ''
    },
    uploading: false
  },

  onLoad(options) {
    if (options && options.id) {
      this.setData({ editId: options.id })
      this.loadDetail(options.id)
    }
  },

  async loadDetail(id) {
    try {
      wx.showLoading({ title: '加载中...' })
      const res = await wx.cloud.callFunction({
        name: 'getData',
        data: { collection: 'activities', action: 'detail', id }
      })
      const data = res.result && res.result.data
      if (!data) {
        wx.hideLoading()
        wx.showToast({ title: '未找到数据', icon: 'none' })
        return
      }
      this.setData({
        form: {
          name: data.name || '',
          category: data.category || '',
          time: data.time || '',
          place: data.place || '',
          longitude: String(data.longitude || data.lng || ''),
          latitude: String(data.latitude || data.lat || ''),
          startDate: data.startDate || '',
          endDate: data.endDate || '',
          cover: data.img || data.cover || '',
          images: Array.isArray(data.images) ? data.images : [],
          description: data.description || ''
        }
      })
      wx.hideLoading()
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail
    this.setData({ [`form.${field}`]: value })
  },

  uploadImage(filePath) {
    const cloudPath = `admin/activities/${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`
    return new Promise((resolve, reject) => {
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => resolve(res.fileID),
        fail: reject
      })
    })
  },

  async chooseCover() {
    if (this.data.uploading) return
    const res = await wx.chooseImage({ count: 1, sizeType: ['compressed'] })
    const filePath = (res.tempFilePaths || [])[0]
    if (!filePath) return
    this.setData({ uploading: true })
    try {
      const fileID = await this.uploadImage(filePath)
      this.setData({ 'form.cover': fileID })
    } catch (e) {
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      this.setData({ uploading: false })
    }
  },

  async addImages() {
    if (this.data.uploading) return
    const res = await wx.chooseImage({ count: 6, sizeType: ['compressed'] })
    const files = res.tempFilePaths || []
    if (!files.length) return
    this.setData({ uploading: true })
    try {
      const result = await Promise.all(files.map((p) => this.uploadImage(p)))
      this.setData({ 'form.images': [...(this.data.form.images || []), ...result] })
    } catch (e) {
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      this.setData({ uploading: false })
    }
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index
    const list = [...(this.data.form.images || [])]
    list.splice(index, 1)
    this.setData({ 'form.images': list })
  },

  async onSubmit() {
    const { form, editId } = this.data
    if (!form.name || !form.startDate || !form.place || !form.longitude || !form.latitude) {
      wx.showToast({ title: '请填写名称、地点、开始日期、经纬度', icon: 'none' })
      return
    }

    wx.showLoading({ title: editId ? '更新中...' : '保存中...' })
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        time: form.time.trim(),
        place: form.place.trim(),
        longitude: Number(form.longitude),
        latitude: Number(form.latitude),
        startDate: form.startDate.trim(),
        endDate: form.endDate.trim(),
        img: form.cover || '',
        images: form.images || [],
        description: form.description.trim(),
        status: 'active'
      }

      if (editId) {
        const updateRes = await wx.cloud.callFunction({
          name: 'adminUpdateItem',
          data: { collection: 'activities', id: editId, data: payload }
        })
        if (!(updateRes.result && updateRes.result.success)) {
          throw new Error((updateRes.result && updateRes.result.message) || '更新失败')
        }
      } else {
        await wx.cloud.callFunction({
          name: 'adminCreateActivity',
          data: payload
        })
      }

      wx.hideLoading()
      wx.showToast({ title: editId ? '更新成功' : '保存成功', icon: 'success' })
      if (!editId) {
        this.setData({
          form: {
            name: '',
            category: '',
            time: '',
            place: '',
            longitude: '',
            latitude: '',
            startDate: '',
            endDate: '',
            cover: '',
            images: [],
            description: ''
          }
        })
      }
    } catch (error) {
      wx.hideLoading()
      const msg = (error && (error.message || error.errMsg)) ? String(error.message || error.errMsg).slice(0, 18) : (editId ? '更新失败' : '保存失败')
      wx.showToast({ title: msg, icon: 'none' })
      console.error('activity-create 提交失败:', { editId, error })
    }
  }
})
