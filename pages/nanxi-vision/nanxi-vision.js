// pages/nanxi-vision/nanxi-vision.js

Page({
  data: {
    
  },

  onLoad(options) {
    wx.setNavigationBarTitle({
      title: '普宁南溪发展图景'
    });
  },

  navBack() {
    wx.navigateBack();
  },

  onShareAppMessage() {
    return {
      title: '普宁南溪发展图景 - 生态宜居·产业兴旺·文化繁荣',
      path: '/pages/nanxi-vision/nanxi-vision',
      imageUrl: ''
    };
  }
});
