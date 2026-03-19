Page({
  data: {
    form: {
      name: '',
      type: '',
      address: '',
      price: '',
      originalPrice: '',
      phone: '',
      cover: '',
      images: '',
      tags: '',
      description: '',
      latitude: '',
      longitude: ''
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
    if (!form.name || !form.address) {
      wx.showToast({ title: '请填写名称和地址', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type.trim(),
        address: form.address.trim(),
        price: form.price ? Number(form.price) : 0,
        originalPrice: form.originalPrice ? Number(form.originalPrice) : 0,
        phone: form.phone.trim(),
        image: form.cover.trim(),
        images: form.images ? form.images.split(',').map(item => item.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(',').map(item => item.trim()).filter(Boolean) : [],
        description: form.description.trim(),
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        status: 'active'
      }

      await wx.cloud.callFunction({
        name: 'adminCreateHotel',
        data: payload
      })

      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })

      this.setData({
        form: {
          name: '',
          type: '',
          address: '',
          price: '',
          originalPrice: '',
          phone: '',
          cover: '',
          images: '',
          tags: '',
          description: '',
          latitude: '',
          longitude: ''
        }
      })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  }
})
