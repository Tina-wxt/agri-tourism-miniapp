// pages/planting-game/planting-game.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    gameStage: 0, // 0-播种, 1-浇水, 2-施肥, 3-生长中, 4-成熟, 5-采摘
    stageNames: ['播种', '浇水', '施肥', '生长中', '成熟啦', '采摘'],
    stageImages: [
      'https://via.placeholder.com/400x400/8B4513/FFFFFF?text=🌱\n播种期',
      'https://via.placeholder.com/400x400/87CEEB/FFFFFF?text=💧\n浇水',
      'https://via.placeholder.com/400x400/90EE90/FFFFFF?text=🌿\n施肥',
      'https://via.placeholder.com/400x400/98FB98/FFFFFF?text=🌲\n生长中',
      'https://via.placeholder.com/400x400/D2691E/FFFFFF?text=🍄\n成熟啦',
      'https://via.placeholder.com/400x400/CD853F/FFFFFF?text=🎉\n采摘'
    ],
    progress: 0,
    knowledge: [
      {
        title: '第一步：播种',
        content: '红松茸生长在海拔1500-3000米的山区，需要与松树根共生。播种前要精心选择菌种，确保纯正无污染。',
        tips: '🌱 最佳播种时间：春季3-4月或秋季9-10月\n🌡️ 适宜温度：15-20℃'
      },
      {
        title: '第二步：浇水',
        content: '松茸喜湿润环境，但不耐积水。保持土壤湿度60%-70%最佳，使用清洁山泉水效果更好。',
        tips: '💧 每天浇水1-2次\n☔ 避免暴雨冲刷\n🌊 不能有积水'
      },
      {
        title: '第三步：施肥',
        content: '使用有机肥料，避免化学肥料破坏菌丝。腐熟的松针、松叶是最好的肥料，能为松茸提供充足营养。',
        tips: '🍂 优先使用松针堆肥\n🚫 严禁化学肥料\n⚖️ 适量施肥，过量反而有害'
      },
      {
        title: '第四步：静待生长',
        content: '松茸生长周期约30-45天。这个阶段需要耐心等待，保持环境稳定，温度15-18℃，湿度70%-80%。',
        tips: '⏳ 生长周期：30-45天\n🌡️ 适宜温度：15-18℃\n💨 需要良好通风'
      },
      {
        title: '第五步：成熟采摘',
        content: '当松茸菌盖展开但未完全打开时，是最佳采摘时机。采摘时要轻柔操作，保护根部菌丝，确保来年继续生长。',
        tips: '✋ 手工采摘，避免损伤\n🔪 保留根部菌丝\n📦 及时冷藏保鲜'
      }
    ],
    currentKnowledge: null,
    showKnowledge: false,
    actionText: ['开始播种', '立即浇水', '施肥', '查看生长', '准备采摘', '收获成功'],
    waterCount: 0,
    fertilizeCount: 0,
    growthDays: 0,
    growthTimer: null
  },

  onLoad() {
    // 检查是否有进度保存
    const savedGame = wx.getStorageSync('plantingGame')
    if (savedGame) {
      this.setData({
        gameStage: savedGame.stage,
        progress: savedGame.progress,
        waterCount: savedGame.waterCount || 0,
        fertilizeCount: savedGame.fertilizeCount || 0,
        growthDays: savedGame.growthDays || 0
      })
      
      if (savedGame.stage === 3) {
        this.startGrowthTimer()
      }
    }
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  onUnload() {
    // 清除计时器
    if (this.data.growthTimer) {
      clearInterval(this.data.growthTimer)
    }
  },

  // 执行操作
  doAction() {
    const stage = this.data.gameStage
    
    if (stage >= 5) {
      // 游戏完成
      this.completeGame()
      return
    }
    
    // 显示知识卡片
    this.setData({
      currentKnowledge: this.data.knowledge[stage],
      showKnowledge: true
    })
  },

  // 关闭知识卡片并进入下一阶段
  closeKnowledge() {
    const newStage = this.data.gameStage + 1
    const newProgress = (newStage / 6) * 100
    
    this.setData({
      showKnowledge: false,
      gameStage: newStage,
      progress: Math.round(newProgress)
    })
    
    // 特殊处理
    if (newStage === 1) {
      this.setData({ waterCount: this.data.waterCount + 1 })
    } else if (newStage === 2) {
      this.setData({ fertilizeCount: this.data.fertilizeCount + 1 })
    } else if (newStage === 3) {
      // 开始生长计时
      this.startGrowthTimer()
    }
    
    // 保存进度
    this.saveGameProgress()
  },

  // 开始生长计时
  startGrowthTimer() {
    const timer = setInterval(() => {
      const days = this.data.growthDays + 1
      this.setData({ growthDays: days })
      
      if (days >= 5) {
        // 模拟生长5天后成熟（实际30-45天）
        clearInterval(timer)
        this.setData({
          gameStage: 4,
          progress: 80,
          growthTimer: null
        })
        this.saveGameProgress()
      } else {
        this.saveGameProgress()
      }
    }, 2000) // 每2秒增加1天（模拟）
    
    this.setData({ growthTimer: timer })
  },

  // 保存游戏进度
  saveGameProgress() {
    wx.setStorageSync('plantingGame', {
      stage: this.data.gameStage,
      progress: this.data.progress,
      waterCount: this.data.waterCount,
      fertilizeCount: this.data.fertilizeCount,
      growthDays: this.data.growthDays
    })
  },

  // 完成游戏
  completeGame() {
    // 清除进度
    wx.removeStorageSync('plantingGame')
    
    // 奖励积分
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      userInfo.points = (userInfo.points || 0) + 50
      wx.setStorageSync('userInfo', userInfo)
    }
    
    wx.showModal({
      title: '🎉 恭喜通关！',
      content: '您已了解红松茸种植全过程，获得50积分奖励！\n\n您想重新开始游戏吗？',
      confirmText: '重新开始',
      cancelText: '查看商城',
      success: (res) => {
        if (res.confirm) {
          // 重新开始
          this.setData({
            gameStage: 0,
            progress: 0,
            waterCount: 0,
            fertilizeCount: 0,
            growthDays: 0
          })
        } else {
          // 跳转到商城
          wx.switchTab({ url: '/pages/category/category' })
        }
      }
    })
  },

  // 阻止事件冒泡（空函数）
  doNothing() {
    // 阻止点击模态框内容时关闭弹窗
  },

  // 重置游戏
  resetGame() {
    wx.showModal({
      title: '确认重置',
      content: '确定要重新开始游戏吗？当前进度将丢失。',
      success: (res) => {
        if (res.confirm) {
          // 清除计时器
          if (this.data.growthTimer) {
            clearInterval(this.data.growthTimer)
          }
          
          wx.removeStorageSync('plantingGame')
          this.setData({
            gameStage: 0,
            progress: 0,
            waterCount: 0,
            fertilizeCount: 0,
            growthDays: 0,
            growthTimer: null
          })
          
          wx.showToast({
            title: '已重置',
            icon: 'success'
          })
        }
      }
    })
  }
})

