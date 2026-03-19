Page({
  data: {
    form: {
      name: '',
      town: '',
      lng: '',
      lat: '',
      address: '',
      phone: '',
      openTime: '',
      cover: '',
      images: '',
      tags: '',
      description: ''
    }
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail;
    this.setData({
      [`form.${field}`]: value
    });
  },

  async onSubmit() {
    const { form } = this.data;

    if (!form.name || !form.town || !form.lng || !form.lat) {
      wx.showToast({
        title: '请填写名称、镇、经纬度',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    try {
      const payload = {
        name: form.name.trim(),
        town: form.town.trim(),
        location: {
          longitude: Number(form.lng),
          latitude: Number(form.lat)
        },
        address: form.address.trim(),
        phone: form.phone.trim(),
        openTime: form.openTime.trim(),
        cover: form.cover.trim(),
        images: form.images ? form.images.split(',').map(item => item.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(',').map(item => item.trim()).filter(Boolean) : [],
        description: form.description.trim(),
        createdAt: Date.now()
      };

      await wx.cloud.callFunction({
        name: 'adminCreateSpot',
        data: payload
      });

      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });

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
          images: '',
          tags: '',
          description: ''
        }
      });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  }
});
