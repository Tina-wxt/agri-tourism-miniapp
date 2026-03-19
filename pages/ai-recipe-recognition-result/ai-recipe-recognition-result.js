Page({
  data: {
    status: 'fail',
    ingredient: '',
    confidence: '',
    imagePath: ''
  },

  onLoad(options) {
    this.setData({
      status: options.status || 'fail',
      ingredient: options.ingredient || '',
      confidence: options.confidence || '',
      imagePath: decodeURIComponent(options.imagePath || '')
    })
  },

  handleConfirm() {
    const { ingredient, imagePath } = this.data
    const encodedImage = encodeURIComponent(imagePath || '')
    if (!ingredient) {
      wx.redirectTo({ url: '/pages/ai-recipe-empty/ai-recipe-empty?ingredient=未知食材' })
      return
    }
    wx.redirectTo({
      url: `/pages/ai-recipe-result/ai-recipe-result?ingredient=${ingredient}&imagePath=${encodedImage}`
    })
  },

  handleRetry() {
    wx.redirectTo({ url: '/pages/ai-recipe-capture/ai-recipe-capture' })
  },

  handleAlbum() {
    wx.redirectTo({ url: '/pages/ai-recipe-capture/ai-recipe-capture' })
  }
})
// pages/ai-recipe-recognition-result/ai-recipe-recognition-result.js
Page({

  /**
   * 页面的初始数据
   */
  data: {

  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {

  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})