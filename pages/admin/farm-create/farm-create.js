Page({
  data: {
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

  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail
    this.setData({
      [`form.${field}`]: value
    })
  },

  async onSubmit() {
    const { form } = this.data
    if (!form.name || !form.town || !form.longitude || !form.latitude) {
      wx.showToast({ title: '请填写名称、所属镇、经纬度', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })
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
        status: 'active',
        createdAt: Date.now()
      }

      await wx.cloud.callFunction({
        name: 'adminCreateFarm',
        data: payload
      })

      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })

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
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  }
})
