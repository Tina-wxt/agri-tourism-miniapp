Page({
  data: {
    uploading: false,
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
    const value = e.detail && e.detail.value !== undefined ? e.detail.value : e.detail;
    this.setData({
      [`form.${field}`]: value
    });
  },

  uploadImage(filePath) {
    const cloudPath = `admin/products/${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`;
    return new Promise((resolve, reject) => {
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => resolve(res.fileID),
        fail: reject
      });
    });
  },

  async chooseCover() {
    if (this.data.uploading) return;
    const res = await wx.chooseImage({ count: 1, sizeType: ['compressed'] });
    const filePath = (res.tempFilePaths || [])[0];
    if (!filePath) return;

    this.setData({ uploading: true });
    try {
      const fileID = await this.uploadImage(filePath);
      this.setData({ 'form.cover': fileID });
    } catch (error) {
      wx.showToast({ title: '上传失败', icon: 'none' });
    } finally {
      this.setData({ uploading: false });
    }
  },

  async addImages() {
    if (this.data.uploading) return;
    const res = await wx.chooseImage({ count: 6, sizeType: ['compressed'] });
    const files = res.tempFilePaths || [];
    if (!files.length) return;

    this.setData({ uploading: true });
    try {
      const uploaded = await Promise.all(files.map((p) => this.uploadImage(p)));
      const current = (this.data.form.images || '').split(',').map(item => item.trim()).filter(Boolean);
      this.setData({ 'form.images': [...current, ...uploaded].join(',') });
    } catch (error) {
      wx.showToast({ title: '上传失败', icon: 'none' });
    } finally {
      this.setData({ uploading: false });
    }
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
