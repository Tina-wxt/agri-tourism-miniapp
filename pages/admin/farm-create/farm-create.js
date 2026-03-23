Page({
  data: {
    editId: '',
    uploading: false,
    form: {
      name: '',
      category: '',
      town: '',
      address: '',
      longitude: '',
      latitude: '',
      phone: '',
      openTime: '',
      cover: '',
      images: '',
      tags: '',
      description: ''
    }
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
        data: { collection: 'farms', action: 'detail', id }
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
          town: data.town || '',
          address: data.address || data.location || '',
          longitude: String(data.longitude || data.lng || ''),
          latitude: String(data.latitude || data.lat || ''),
          phone: data.phone || '',
          openTime: data.openTime || '',
          cover: data.cover || data.image || data.img || '',
          images: Array.isArray(data.images) ? data.images.join(',') : '',
          tags: Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || ''),
          description: data.description || data.desc || ''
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
    const value = e.detail && e.detail.value !== undefined ? e.detail.value : e.detail
    this.setData({ [`form.${field}`]: value })
  },

  uploadImage(filePath) {
    const cloudPath = `admin/farms/${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`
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
    } catch (error) {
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
      const uploaded = await Promise.all(files.map((p) => this.uploadImage(p)))
      const current = (this.data.form.images || '').split(',').map(item => item.trim()).filter(Boolean)
      this.setData({ 'form.images': [...current, ...uploaded].join(',') })
    } catch (error) {
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      this.setData({ uploading: false })
    }
  },

  async onSubmit() {
    const { form, editId } = this.data
    if (!form.name || !form.town || !form.longitude || !form.latitude) {
      wx.showToast({ title: '请填写名称、所属镇、经纬度', icon: 'none' })
      return
    }

    wx.showLoading({ title: editId ? '更新中...' : '保存中...' })
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        town: form.town.trim(),
        address: form.address.trim(),
        longitude: Number(form.longitude),
        latitude: Number(form.latitude),
        phone: form.phone.trim(),
        openTime: form.openTime.trim(),
        cover: form.cover.trim(),
        images: form.images ? form.images.split(',').map(item => item.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(',').map(item => item.trim()).filter(Boolean) : [],
        description: form.description.trim(),
        status: 'active'
      }

      if (editId) {
        const updateRes = await wx.cloud.callFunction({
          name: 'adminUpdateItem',
          data: { collection: 'farms', id: editId, data: payload }
        })
        if (!(updateRes.result && updateRes.result.success)) {
          throw new Error((updateRes.result && updateRes.result.message) || '更新失败')
        }
      } else {
        await wx.cloud.callFunction({
          name: 'adminCreateFarm',
          data: { ...payload, createdAt: Date.now() }
        })
      }

      wx.hideLoading()
      wx.showToast({ title: editId ? '更新成功' : '保存成功', icon: 'success' })
      if (!editId) {
        this.setData({
          form: {
            name: '',
            category: '',
            town: '',
            address: '',
            longitude: '',
            latitude: '',
            phone: '',
            openTime: '',
            cover: '',
            images: '',
            tags: '',
            description: ''
          }
        })
      }
    } catch (error) {
      wx.hideLoading()
      const msg = (error && (error.message || error.errMsg)) ? String(error.message || error.errMsg).slice(0, 18) : (editId ? '更新失败' : '保存失败')
      wx.showToast({ title: msg, icon: 'none' })
      console.error('farm-create 提交失败:', { editId, error })
    }
  }
})
