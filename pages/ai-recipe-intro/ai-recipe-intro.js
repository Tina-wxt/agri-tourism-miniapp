Page({
  handleStart() {
    wx.navigateTo({ url: '/pages/ai-recipe-permission/ai-recipe-permission' })
  },

  handleGoPhoto() {
    wx.navigateTo({ url: '/pages/ai-recipe-capture/ai-recipe-capture' })
  }
})
