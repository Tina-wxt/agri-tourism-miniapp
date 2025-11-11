// pages/privacy-policy/privacy-policy.js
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
















