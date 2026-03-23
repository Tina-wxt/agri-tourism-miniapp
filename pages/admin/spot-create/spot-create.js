Page({
  data: {
    editId: '',
    form: {
      name: '',
      town: '',
      lng: '',
      lat: '',
      address: '',
      phone: '',
      openTime: '',
      cover: '',
      images: [],
      tags: '',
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
        data: {
          collection: 'scenic',
          action: 'detail',
          id
        }
      })
      const data = res.result?.data
      if (!data) {
        wx.hideLoading()
        wx.showToast({ title: '未找到数据', icon: 'none' })
        return
      }
      this.setData({
        form: {
          name: data.name || '',
          town: data.town || '',
          lng: String(data.lng || data.longitude || ''),
          lat: String(data.lat || data.latitude || ''),
          address: data.address || '',
          phone: data.phone || '',
          openTime: data.openTime || '',
          cover: data.img || data.cover || '',
          images: Array.isArray(data.images) ? data.images : [],
          tags: Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || ''),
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
    this.setData({
      [`form.${field}`]: value
    })
  },

  async chooseCover() {
    if (this.data.uploading) return
    const res = await wx.chooseImage({ count: 1, sizeType: ['compressed'] })
    if (!res.tempFilePaths || !res.tempFilePaths.length) return
    const filePath = res.tempFilePaths[0]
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
      const uploads = []
      for (const filePath of files) {
        uploads.push(this.uploadImage(filePath))
      }
      const newFileIds = await Promise.all(uploads)
      const current = this.data.form.images || []
      this.setData({ 'form.images': [...current, ...newFileIds] })
    } catch (error) {
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      this.setData({ uploading: false })
    }
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index
    const list = this.data.form.images || []
    if (index === undefined) return
    list.splice(index, 1)
    this.setData({ 'form.images': list })
  },

  uploadImage(filePath) {
    const cloudPath = `admin/scenic/${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`
    return new Promise((resolve, reject) => {
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => resolve(res.fileID),
        fail: reject
      })
    })
  },

  async onSubmit() {
    const { form, editId } = this.data

    if (!form.name || !form.town || !form.lng || !form.lat) {
      wx.showToast({
        title: '请填写名称、镇、经纬度',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: editId ? '更新中...' : '保存中...' })

    try {
      const payload = {
        name: form.name.trim(),
        town: form.town.trim(),
        location: {
          longitude: Number(form.lng),
          latitude: Number(form.lat)
        },
        longitude: Number(form.lng),
        latitude: Number(form.lat),
        address: form.address.trim(),
        phone: form.phone.trim(),
        openTime: form.openTime.trim(),
        cover: form.cover || '',
        images: form.images || [],
        tags: form.tags ? form.tags.split(',').map(item => item.trim()).filter(Boolean) : [],
        description: form.description.trim(),
        updatedAt: Date.now()
      }

      if (editId) {
        const updateRes = await wx.cloud.callFunction({
          name: 'adminUpdateItem',
          data: {
            collection: 'scenic',
            id: editId,
            data: payload
          }
        })
        if (!(updateRes.result && updateRes.result.success)) {
          throw new Error((updateRes.result && updateRes.result.message) || '更新失败')
        }
      } else {
        await wx.cloud.callFunction({
          name: 'adminCreateSpot',
          data: {
            ...payload,
            createdAt: Date.now()
          }
        })
      }

      wx.hideLoading()
      wx.showToast({
        title: editId ? '更新成功' : '保存成功',
        icon: 'success'
      })

      if (!editId) {
        this.setData({
          form: {
            name: '',
            town: '',
            lng: '',
            lat: '',
            address: '',
            phone: '',
            openTime: '',
            cover: '',
            images: [],
            tags: '',
            description: ''
          }
        })
      }
    } catch (error) {
      wx.hideLoading()
      const msg = (error && (error.message || error.errMsg)) ? String(error.message || error.errMsg).slice(0, 18) : (editId ? '更新失败' : '保存失败')
      wx.showToast({
        title: msg,
        icon: 'none'
      })
      console.error('spot-create 提交失败:', { editId, error })
    }
  }
})
