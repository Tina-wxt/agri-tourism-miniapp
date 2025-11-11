// pages/user-agreement/user-agreement.js
const app = getApp()

Page({
  data: {
    showAIFloat: false
  },

  onLoad() {
    
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  }
})
















