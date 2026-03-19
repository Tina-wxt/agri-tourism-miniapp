Page({
  data: {
    form: {
      name: '',
      category: '',
      price: '',
      originalPrice: '',
      stock: '',
      cover: '',
      images: '',
      origin: '',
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

    if (!form.name || !form.price) {
      wx.showToast({
        title: '请填写名称和价格',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : 0,
        stock: form.stock ? Number(form.stock) : 0,
        cover: form.cover.trim(),
        images: form.images ? form.images.split(',').map(item => item.trim()).filter(Boolean) : [],
        origin: form.origin.trim(),
        description: form.description.trim(),
        createdAt: Date.now()
      };

      await wx.cloud.callFunction({
        name: 'adminCreateProduct',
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
          category: '',
          price: '',
          originalPrice: '',
          stock: '',
          cover: '',
          images: '',
          origin: '',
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
