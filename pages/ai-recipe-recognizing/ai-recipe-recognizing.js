const INGREDIENTS = [
  { name: '姜薯', confidence: 98 },
  { name: '淮山', confidence: 96 },
  { name: '南瓜', confidence: 94 }
]

Page({
  data: {
    imagePath: ''
  },

  onLoad(options) {
    const imagePath = decodeURIComponent(options.imagePath || '')
    this.setData({ imagePath })

    setTimeout(() => {
      const roll = Math.random()
      if (roll < 0.2) {
        wx.redirectTo({
          url: `/pages/ai-recipe-recognition-result/ai-recipe-recognition-result?status=fail&imagePath=${encodeURIComponent(imagePath)}`
        })
        return
      }

      const picked = INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)]
      wx.redirectTo({
        url: `/pages/ai-recipe-recognition-result/ai-recipe-recognition-result?status=success&ingredient=${picked.name}&confidence=${picked.confidence}&imagePath=${encodeURIComponent(imagePath)}`
      })
    }, 1600)
  }
})
// pages/ai-recipe-recognizing/ai-recipe-recognizing.js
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