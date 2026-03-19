const RECIPE_MAP = {
  姜薯: [
    {
      name: '姜薯瘦肉汤',
      sides: '瘦肉、红枣、姜片、盐',
      steps: ['姜薯去皮切块，瘦肉焯水。', '全部材料入锅加水炖40分钟。', '出锅前加盐调味即可。']
    },
    {
      name: '清炒姜薯片',
      sides: '蒜末、青椒、盐、食用油',
      steps: ['姜薯切薄片，清水冲洗去淀粉。', '热锅下蒜末爆香后下姜薯片。', '大火快炒3分钟，调味出锅。']
    },
    {
      name: '姜薯蒸排骨',
      sides: '排骨、生抽、淀粉、葱花',
      steps: ['排骨腌制10分钟，姜薯切块垫底。', '排骨铺在姜薯上，水开后蒸20分钟。', '撒葱花即可上桌。']
    }
  ],
  淮山: [
    {
      name: '淮山玉米排骨汤',
      sides: '排骨、玉米、枸杞、盐',
      steps: ['排骨焯水，淮山和玉米切段。', '加足量清水炖50分钟。', '最后加盐和枸杞即可。']
    },
    {
      name: '淮山炒木耳',
      sides: '木耳、胡萝卜、蒜末、盐',
      steps: ['淮山切片，木耳泡发撕小朵。', '蒜末爆香后依次下木耳和淮山。', '翻炒均匀后加盐出锅。']
    },
    {
      name: '淮山小米粥',
      sides: '小米、红枣、冰糖',
      steps: ['小米淘洗后与淮山丁同煮。', '中小火煮至浓稠。', '按口味加入红枣和少量冰糖。']
    }
  ],
  南瓜: [
    {
      name: '南瓜蒸蛋',
      sides: '鸡蛋、温水、盐、葱花',
      steps: ['南瓜切块蒸8分钟备用。', '鸡蛋液加温水与盐过滤。', '与南瓜同蒸12分钟撒葱花。']
    },
    {
      name: '南瓜焖饭',
      sides: '大米、香菇、酱油、食用油',
      steps: ['南瓜和香菇切丁。', '与大米同入电饭煲加调味。', '焖熟后拌匀即可。']
    },
    {
      name: '蒜香南瓜片',
      sides: '蒜末、辣椒、盐',
      steps: ['南瓜切薄片备用。', '蒜末爆香后下南瓜片翻炒。', '加少量水焖2分钟调味出锅。']
    }
  ]
}

Page({
  data: {
    ingredient: '',
    recipes: []
  },

  onLoad(options) {
    const ingredient = options.ingredient || '未知食材'
    const recipes = RECIPE_MAP[ingredient] || []
    if (!recipes.length) {
      wx.redirectTo({
        url: `/pages/ai-recipe-empty/ai-recipe-empty?ingredient=${ingredient}`
      })
      return
    }
    this.setData({ ingredient, recipes })
  },

  handleSave() {
    wx.showToast({ title: '已保存到我的菜谱', icon: 'success' })
  },

  handleRetry() {
    wx.redirectTo({ url: '/pages/ai-recipe-capture/ai-recipe-capture' })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.ingredient}的家常吃法`,
      path: '/pages/ai-recipe-intro/ai-recipe-intro'
    }
  }
})
// pages/ai-recipe-result/ai-recipe-result.js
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