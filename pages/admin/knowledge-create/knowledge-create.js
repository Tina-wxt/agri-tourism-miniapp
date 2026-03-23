Page({
  data: {
    editId: '',
    form: {
      name: '',
      category: '',
      img: '',
      desc: '',
      content: ''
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
        data: { collection: 'knowledge', action: 'detail', id }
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
          img: data.img || data.image || data.cover || '',
          desc: data.desc || data.description || '',
          content: data.content || ''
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
    const cloudPath = `admin/knowledge/${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`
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
    const res = await wx.chooseImage({ count: 1, sizeType: ['compressed'] })
    const filePath = (res.tempFilePaths || [])[0]
    if (!filePath) return
    try {
      wx.showLoading({ title: '上传中...' })
      const fileID = await this.uploadImage(filePath)
      this.setData({ 'form.img': fileID })
      wx.hideLoading()
      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '上传失败', icon: 'none' })
    }
  },

  async onSubmit() {
    const { form, editId } = this.data
    if (!form.name || !form.desc) {
      wx.showToast({ title: '请填写标题和简介', icon: 'none' })
      return
    }

    wx.showLoading({ title: editId ? '更新中...' : '保存中...' })
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        img: form.img.trim(),
        desc: form.desc.trim(),
        description: form.desc.trim(),
        content: form.content.trim(),
        status: 'active'
      }

      if (editId) {
        const updateRes = await wx.cloud.callFunction({
          name: 'adminUpdateItem',
          data: { collection: 'knowledge', id: editId, data: payload }
        })
        if (!(updateRes.result && updateRes.result.success)) {
          throw new Error((updateRes.result && updateRes.result.message) || '更新失败')
        }
      } else {
        await wx.cloud.callFunction({
          name: 'adminCreateKnowledge',
          data: { ...payload, createdAt: Date.now() }
        })
      }

      wx.hideLoading()
      wx.showToast({ title: editId ? '更新成功' : '保存成功', icon: 'success' })
      if (!editId) {
        this.setData({ form: { name: '', category: '', img: '', desc: '', content: '' } })
      }
    } catch (error) {
      wx.hideLoading()
      const msg = (error && (error.message || error.errMsg)) ? String(error.message || error.errMsg).slice(0, 18) : (editId ? '更新失败' : '保存失败')
      wx.showToast({ title: msg, icon: 'none' })
      console.error('knowledge-create 提交失败:', { editId, error })
    }
  }
})
