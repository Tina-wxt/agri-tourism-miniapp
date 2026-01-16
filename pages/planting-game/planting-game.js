// pages/planting-game/planting-game.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    userInfo: null, // 用户信息
    // 资源数据
    points: 0, // 积分
    water: 10, // 水滴
    fertilizer: 5, // 肥料
    // 地块数据
    plots: [], // 地块列表
    unlockedPlots: 14, // 已解锁地块数量（初始14块，2x7布局）
    // 种子数据（普宁南溪特色农作物）
    seeds: [
      {
        id: 'wuganlan',
        name: '乌橄榄',
        icon: '🫒',
        description: '普宁南溪特色乌橄榄，口感独特，营养丰富',
        unlockCost: 0, // 初始解锁
        pointsReward: 50, // 收获奖励积分
        growthTime: 120, // 生长时间（秒），实际游戏中可调整
        waterNeeded: 3, // 需要浇水次数
        fertilizerNeeded: 1 // 需要施肥次数
      },
      {
        id: 'nangxi_shucai',
        name: '南溪特色蔬菜',
        icon: '🥬',
        description: '南溪水乡特色时令蔬菜，新鲜健康',
        unlockCost: 100, // 需要100积分解锁
        pointsReward: 30,
        growthTime: 90,
        waterNeeded: 2,
        fertilizerNeeded: 1
      },
      {
        id: 'shuiguo',
        name: '特色水果',
        icon: '🍊',
        description: '南溪特色水果，香甜可口',
        unlockCost: 200,
        pointsReward: 80,
        growthTime: 180,
        waterNeeded: 4,
        fertilizerNeeded: 2
      }
    ],
    unlockedSeeds: ['wuganlan'], // 已解锁的种子ID列表
    // 签到数据
    checkinData: {
      lastCheckinDate: null, // 最后签到日期
      consecutiveDays: 0, // 连续签到天数（七日签到周期内）
      consecutiveWeeks: 0, // 连续签到周数
      totalDays: 0, // 累计签到天数
      weekStartDate: null, // 本周签到周期开始日期
      claimedDays: [], // 本周已领取的签到天数 [1,2,3...]
      todayChecked: false // 今日是否已签到
    },
    // 七日签到奖励配置
    weeklyCheckinRewards: [
      {
        day: 1,
        name: '第1天',
        icon: '💰',
        reward: { type: 'points', amount: 200, name: '200积分' },
        bgColor: '#FFF9C4'
      },
      {
        day: 2,
        name: '第2天',
        icon: '💧',
        reward: { type: 'water', amount: 20, name: '20水滴' },
        bgColor: '#BBDEFB'
      },
      {
        day: 3,
        name: '第3天',
        icon: '🌿',
        reward: { type: 'fertilizer', amount: 10, name: '10肥料' },
        bgColor: '#C8E6C9'
      },
      {
        day: 4,
        name: '第4天',
        icon: '🫒',
        reward: { type: 'seed', amount: 1, seedId: 'wuganlan', name: '乌橄榄种子' },
        bgColor: '#C8E6C9'
      },
      {
        day: 5,
        name: '第5天',
        icon: '💰',
        reward: { type: 'points', amount: 500, name: '500积分' },
        bgColor: '#FFE0B2'
      },
      {
        day: 6,
        name: '第6天',
        icon: '⚡',
        reward: { type: 'fast_fertilizer', amount: 3, name: '快速肥料x3' },
        bgColor: '#C8E6C9'
      },
      {
        day: 7,
        name: '第7天',
        icon: '🏆',
        reward: { type: 'premium', name: '全勤奖', items: [
          { type: 'points', amount: 1000 },
          { type: 'water', amount: 50 },
          { type: 'fertilizer', amount: 20 },
          { type: 'seed', seedId: 'nangxi_shucai', amount: 1 }
        ]},
        bgColor: '#FFE0B2',
        isPerfect: true // 全勤奖标记
      }
    ],
    // 仓库数据
    warehouse: {
      fruits: [], // 果实列表 [{id, name, icon, count}]
      materials: [] // 材料列表 [{id, name, icon, count}]
    },
    warehouseActiveTab: 'fruits', // 当前激活的仓库分类
    showWarehouseModal: false, // 显示仓库弹窗
    // UI状态
    showSeedSelector: false, // 显示种子选择器
    selectedPlotIndex: -1, // 当前选中的地块索引
    showCheckinModal: false, // 显示签到弹窗
    checkinReward: { water: 0, fertilizer: 0, points: 0, extraRewards: [] }, // 签到奖励
    showShopModal: false, // 显示商城弹窗
    showHarvestAnim: false, // 显示收获动画
    harvestReward: 0, // 收获奖励
    // 动画状态
    wateringPlot: -1, // 正在浇水的地块
    fertilizingPlot: -1, // 正在施肥的地块
    // 商店商品
    shopItems: [
      // 种子区
      { type: 'seed', id: 'nangxi_shucai', name: '南溪特色蔬菜种子', icon: '🥬', cost: 100, description: '解锁南溪特色蔬菜' },
      { type: 'seed', id: 'shuiguo', name: '特色水果种子', icon: '🍊', cost: 200, description: '解锁特色水果' },
      // 资源区
      { type: 'resource', id: 'water', name: '水滴礼包', icon: '💧', cost: 50, amount: 10, description: '获得10滴水滴' },
      { type: 'resource', id: 'fertilizer', name: '肥料礼包', icon: '🌿', cost: 80, amount: 5, description: '获得5包肥料' },
      { type: 'resource', id: 'water_large', name: '水滴大礼包', icon: '💧', cost: 200, amount: 30, description: '获得30滴水滴' },
      { type: 'resource', id: 'fertilizer_large', name: '肥料大礼包', icon: '🌿', cost: 300, amount: 15, description: '获得15包肥料' },
      // 地块解锁
      { type: 'plot', id: 'plot_3', name: '解锁第3块地', icon: '🌾', cost: 500, description: '解锁新的种植地块' },
      { type: 'plot', id: 'plot_4', name: '解锁第4块地', icon: '🌾', cost: 1000, description: '解锁新的种植地块' },
      { type: 'plot', id: 'plot_5', name: '解锁第5块地', icon: '🌾', cost: 2000, description: '解锁新的种植地块' }
    ]
  },

  onLoad() {
    this.loadUserInfo()
    this.loadGameData()
    this.checkCheckinStatus()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    // 刷新用户积分和信息
    this.loadUserInfo()
    this.loadUserPoints()
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.setData({
        userInfo: userInfo
      })
    }
  },

  // 加载游戏数据
  loadGameData() {
    const savedData = wx.getStorageSync('plantingGameData')
    const minPlots = 14 // 最少显示14块地
    if (savedData) {
      const unlockedPlots = Math.max(savedData.unlockedPlots || 14, minPlots)
      let plots = savedData.plots || []
      
      // 确保地块数组长度至少为14块
      while (plots.length < minPlots) {
        plots.push({
          id: plots.length,
          status: 'empty',
          seedId: null,
          seedName: null,
          seedIcon: null,
          progress: 0,
          stage: 'empty',
          waterCount: 0,
          fertilizerCount: 0,
          plantTime: null,
          growthTimer: null
        })
      }
      
      // 如果地块数量超过14块，只保留前14块
      if (plots.length > minPlots) {
        plots = plots.slice(0, minPlots)
      }
      
      this.setData({
        plots: plots,
        unlockedPlots: Math.max(unlockedPlots, minPlots),
        unlockedSeeds: savedData.unlockedSeeds || ['wuganlan'],
        water: savedData.water || 10,
        fertilizer: savedData.fertilizer || 5,
        warehouse: savedData.warehouse || {
          fruits: [],
          materials: []
        },
    checkinData: savedData.checkinData || {
      lastCheckinDate: null,
      consecutiveDays: 0,
      consecutiveWeeks: 0,
      totalDays: 0,
      weekStartDate: null,
      claimedDays: [],
      todayChecked: false
    }
      })
    } else {
      // 初始化地块
      this.initPlots()
    }
    
    // 加载用户积分
    this.loadUserPoints()
    
    // 检查地块生长进度
    this.checkGrowthProgress()
  },

  // 加载用户积分
  loadUserPoints() {
    // 优先从云数据库获取
    const db = wx.cloud.database()
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          const userInfo = res.data[0]
          const points = userInfo.points || 0
          
          // 更新本地存储
          const localUserInfo = wx.getStorageSync('userInfo') || {}
          localUserInfo.points = points
          wx.setStorageSync('userInfo', localUserInfo)
          
          this.setData({
            points: points,
            userInfo: localUserInfo
          })
        } else {
          // 降级：从本地存储获取
          const userInfo = wx.getStorageSync('userInfo')
          if (userInfo) {
            this.setData({
              points: userInfo.points || 0,
              userInfo: userInfo
            })
          }
        }
      })
      .catch(err => {
        console.error('获取用户积分失败:', err)
        // 降级：从本地存储获取
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          this.setData({
            points: userInfo.points || 0,
            userInfo: userInfo
          })
        }
      })
  },

  // 更新积分到云数据库和本地存储
  updatePointsToCloud(points, type, description, amount) {
    const db = wx.cloud.database()
    const userInfo = wx.getStorageSync('userInfo') || {}
    
    // 更新本地存储
    userInfo.points = points
    wx.setStorageSync('userInfo', userInfo)
    
    // 更新云数据库
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .update({
        data: {
          points: points,
          updateTime: new Date()
        }
      })
      .catch(err => {
        console.error('更新积分到云数据库失败:', err)
      })
    
    // 记录积分历史到云数据库
    if (type && description) {
      const pointsHistoryRecord = {
        type: type,
        points: amount > 0 ? `+${amount}` : `${amount}`,
        description: description,
        time: new Date(),
        balance: points,
        amount: Math.abs(amount)
      }
      
      // 保存到云数据库
      db.collection('pointsHistory')
        .add({
          data: pointsHistoryRecord
        })
        .catch(err => {
          console.error('保存积分历史到云数据库失败:', err)
        })
      
      // 同时保存到本地存储（用于离线访问）
      let pointsHistory = wx.getStorageSync('pointsHistory') || []
      pointsHistory.unshift({
        ...pointsHistoryRecord,
        id: Date.now(),
        time: new Date().toISOString()
      })
      if (pointsHistory.length > 200) {
        pointsHistory = pointsHistory.slice(0, 200)
      }
      wx.setStorageSync('pointsHistory', pointsHistory)
    }
    
    // 更新页面显示
    this.setData({
      points: points,
      userInfo: userInfo
    })
  },

  // 初始化地块（初始14块，显示2x7布局）
  initPlots() {
    const plots = []
    const initialPlots = 14 // 初始显示14块地
    for (let i = 0; i < initialPlots; i++) {
      plots.push({
        id: i,
        status: 'empty', // empty, planting, growing, ready
        seedId: null,
        seedName: null,
        seedIcon: null,
        progress: 0, // 0-100
        stage: 'empty', // empty, sowing, growing, ready
        waterCount: 0,
        fertilizerCount: 0,
        plantTime: null, // 播种时间
        growthTimer: null
      })
    }
    this.setData({ 
      plots,
      unlockedPlots: initialPlots
    })
    this.saveGameData()
  },

  // 检查签到状态
  checkCheckinStatus() {
    const today = new Date().toDateString()
    const checkinData = this.data.checkinData
    const lastCheckin = checkinData.lastCheckinDate
    
    if (lastCheckin) {
      const lastDate = new Date(lastCheckin).toDateString()
      const todayDate = new Date().toDateString()
      
      if (lastDate === todayDate) {
        // 今天已签到
        this.setData({
          'checkinData.todayChecked': true
        })
      } else {
        // 检查是否连续签到
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayDate = yesterday.toDateString()
        
        if (lastDate === yesterdayDate) {
          // 连续签到
          this.setData({
            'checkinData.todayChecked': false
          })
        } else {
          // 中断连续签到
          this.setData({
            'checkinData.consecutiveDays': 0,
            'checkinData.todayChecked': false
          })
        }
      }
    } else {
      this.setData({
        'checkinData.todayChecked': false
      })
    }
    this.saveGameData()
  },

  // 检查地块生长进度
  checkGrowthProgress() {
    const plots = this.data.plots
    const now = Date.now()
    
    plots.forEach((plot, index) => {
      if (plot.status === 'growing' && plot.plantTime) {
        const seed = this.data.seeds.find(s => s.id === plot.seedId)
        if (seed) {
          const elapsed = (now - plot.plantTime) / 1000 // 已过秒数
          const maxProgress = Math.min(100, (elapsed / seed.growthTime) * 100)
          
          // 根据浇水施肥次数计算实际进度
          let actualProgress = maxProgress
          if (plot.waterCount > 0) {
            actualProgress = Math.min(100, actualProgress + (plot.waterCount * 10))
          }
          if (plot.fertilizerCount > 0) {
            actualProgress = Math.min(100, actualProgress + (plot.fertilizerCount * 30))
          }
          
          // 更新进度
          if (actualProgress >= 100 && plot.stage !== 'ready') {
            // 进入收获阶段
            plots[index].status = 'ready'
            plots[index].stage = 'ready'
            plots[index].progress = 100
          } else if (actualProgress < 100 && plot.stage === 'growing') {
            plots[index].progress = Math.round(actualProgress)
          }
        }
      }
    })
    
    this.setData({ plots })
    this.saveGameData()
  },

  // 点击地块
  onPlotTap(e) {
    const index = e.currentTarget.dataset.index
    const plot = this.data.plots[index]
    
    if (index >= this.data.unlockedPlots) {
      wx.showToast({
        title: '该地块未解锁',
        icon: 'none'
      })
      return
    }
    
    if (plot.status === 'empty') {
      // 空地块，显示种子选择器
      this.setData({
        selectedPlotIndex: index,
        showSeedSelector: true
      })
    } else if (plot.status === 'ready') {
      // 可收获
      this.harvest(index)
    } else {
      // 生长中，显示地块信息
      wx.showModal({
        title: plot.seedName || '种植中',
        content: `当前阶段：${this.getStageText(plot.stage)}\n进度：${plot.progress}%\n浇水：${plot.waterCount}次\n施肥：${plot.fertilizerCount}次`,
        showCancel: false
      })
    }
  },

  // 获取阶段文本
  getStageText(stage) {
    const stageMap = {
      'empty': '空地',
      'sowing': '播种阶段',
      'growing': '生长期',
      'ready': '可收获'
    }
    return stageMap[stage] || '未知'
  },

  // 选择种子
  selectSeed(e) {
    const seedId = e.currentTarget.dataset.seedid
    const plotIndex = this.data.selectedPlotIndex
    
    if (plotIndex < 0) return
    
    // 检查种子是否已解锁
    if (!this.data.unlockedSeeds.includes(seedId)) {
      wx.showToast({
        title: '该种子未解锁',
        icon: 'none'
      })
      return
    }
    
    const seed = this.data.seeds.find(s => s.id === seedId)
    if (!seed) return
    
    // 播种
    const plots = this.data.plots
    plots[plotIndex] = {
      ...plots[plotIndex],
      status: 'planting',
      stage: 'sowing',
      seedId: seed.id,
      seedName: seed.name,
      seedIcon: seed.icon,
      progress: 0,
      waterCount: 0,
      fertilizerCount: 0,
      plantTime: Date.now()
    }
    
    // 延迟进入生长期
    setTimeout(() => {
      plots[plotIndex].status = 'growing'
      plots[plotIndex].stage = 'growing'
      this.setData({ plots })
      this.saveGameData()
    }, 500)
    
    this.setData({
      plots,
      showSeedSelector: false,
      selectedPlotIndex: -1
    })
    this.saveGameData()
    
    wx.showToast({
      title: '播种成功！',
      icon: 'success'
    })
  },

  // 关闭种子选择器
  closeSeedSelector() {
    this.setData({
      showSeedSelector: false,
      selectedPlotIndex: -1
    })
  },

  // 浇水
  water() {
    if (this.data.water <= 0) {
      wx.showToast({
        title: '水滴不足，去商城购买吧',
        icon: 'none'
      })
      return
    }
    
    // 检查是否有可浇水的地块
    const hasGrowingPlot = this.data.plots.some(plot => 
      plot.status === 'growing' || plot.status === 'planting'
    )
    
    if (!hasGrowingPlot) {
      wx.showToast({
        title: '没有正在生长的作物',
        icon: 'none'
      })
      return
    }
    
    // 让用户选择地块
    const growingPlots = this.data.plots
      .map((plot, index) => ({ plot, index }))
      .filter(item => item.plot.status === 'growing' || item.plot.status === 'planting')
    
    if (growingPlots.length === 1) {
      // 只有一个地块，直接浇水
      this.doWater(growingPlots[0].index)
    } else {
      // 多个地块，弹出选择
      const itemList = growingPlots.map(item => `${item.plot.seedName} (${item.plot.progress}%)`)
      wx.showActionSheet({
        itemList: itemList,
        success: (res) => {
          this.doWater(growingPlots[res.tapIndex].index)
        }
      })
    }
  },

  // 执行浇水
  doWater(plotIndex) {
    if (this.data.water <= 0) return
    
    const plots = this.data.plots
    const plot = plots[plotIndex]
    
    if (plot.status !== 'growing' && plot.status !== 'planting') {
      wx.showToast({
        title: '该地块无需浇水',
        icon: 'none'
      })
      return
    }
    
    // 消耗水滴
    this.setData({
      water: this.data.water - 1,
      wateringPlot: plotIndex
    })
    
    // 更新地块进度
    plots[plotIndex].waterCount = (plots[plotIndex].waterCount || 0) + 1
    plots[plotIndex].progress = Math.min(100, plots[plotIndex].progress + 10)
    
    // 检查是否进入收获阶段
    if (plots[plotIndex].progress >= 100) {
      plots[plotIndex].status = 'ready'
      plots[plotIndex].stage = 'ready'
      plots[plotIndex].progress = 100
    }
    
    this.setData({ plots })
    this.saveGameData()
    
    // 浇水动画
    setTimeout(() => {
      this.setData({ wateringPlot: -1 })
    }, 1000)
    
    wx.showToast({
      title: '浇水成功！',
      icon: 'success'
    })
  },

  // 施肥
  fertilize() {
    if (this.data.fertilizer <= 0) {
      wx.showToast({
        title: '肥料不足，去商城购买吧',
        icon: 'none'
      })
      return
    }
    
    // 检查是否有可施肥的地块
    const hasGrowingPlot = this.data.plots.some(plot => 
      plot.status === 'growing' || plot.status === 'planting'
    )
    
    if (!hasGrowingPlot) {
      wx.showToast({
        title: '没有正在生长的作物',
        icon: 'none'
      })
      return
    }
    
    // 让用户选择地块
    const growingPlots = this.data.plots
      .map((plot, index) => ({ plot, index }))
      .filter(item => item.plot.status === 'growing' || item.plot.status === 'planting')
    
    if (growingPlots.length === 1) {
      this.doFertilize(growingPlots[0].index)
    } else {
      const itemList = growingPlots.map(item => `${item.plot.seedName} (${item.plot.progress}%)`)
      wx.showActionSheet({
        itemList: itemList,
        success: (res) => {
          this.doFertilize(growingPlots[res.tapIndex].index)
        }
      })
    }
  },

  // 执行施肥
  doFertilize(plotIndex) {
    if (this.data.fertilizer <= 0) return
    
    const plots = this.data.plots
    const plot = plots[plotIndex]
    
    if (plot.status !== 'growing' && plot.status !== 'planting') {
      wx.showToast({
        title: '该地块无需施肥',
        icon: 'none'
      })
      return
    }
    
    // 消耗肥料
    this.setData({
      fertilizer: this.data.fertilizer - 1,
      fertilizingPlot: plotIndex
    })
    
    // 更新地块进度
    plots[plotIndex].fertilizerCount = (plots[plotIndex].fertilizerCount || 0) + 1
    plots[plotIndex].progress = Math.min(100, plots[plotIndex].progress + 30)
    
    // 检查是否进入收获阶段
    if (plots[plotIndex].progress >= 100) {
      plots[plotIndex].status = 'ready'
      plots[plotIndex].stage = 'ready'
      plots[plotIndex].progress = 100
    }
    
    this.setData({ plots })
    this.saveGameData()
    
    // 施肥动画
    setTimeout(() => {
      this.setData({ fertilizingPlot: -1 })
    }, 1000)
    
    wx.showToast({
      title: '施肥成功！',
      icon: 'success'
    })
  },

  // 收获
  harvest(plotIndex) {
    const plots = this.data.plots
    const plot = plots[plotIndex]
    
    if (plot.status !== 'ready') return
    
    const seed = this.data.seeds.find(s => s.id === plot.seedId)
    if (!seed) return
    
    // 收获奖励
    const reward = seed.pointsReward || 50
    
    // 将收获的农作物存入仓库（果实分类）
    this.addToWarehouse({
      id: plot.seedId,
      name: plot.seedName,
      icon: plot.seedIcon || seed.icon || '🌾',
      category: 'fruits'
    })
    
    // 更新积分（同步到云数据库）
    const userInfo = wx.getStorageSync('userInfo') || {}
    const newPoints = (userInfo.points || 0) + reward
    this.updatePointsToCloud(newPoints, 'harvest', `收获${plot.seedName}`, reward)
    
    // 显示收获动画
    this.setData({
      showHarvestAnim: true,
      harvestReward: reward
    })
    
    // 重置地块
    plots[plotIndex] = {
      id: plotIndex,
      status: 'empty',
      seedId: null,
      seedName: null,
      seedIcon: null,
      progress: 0,
      stage: 'empty',
      waterCount: 0,
      fertilizerCount: 0,
      plantTime: null,
      growthTimer: null
    }
    
    this.setData({
      plots
    })
    this.saveGameData()
    
    // 关闭收获动画
    setTimeout(() => {
      this.setData({ showHarvestAnim: false })
    }, 2000)
  },

  // 添加物品到仓库
  addToWarehouse(item) {
    const warehouse = this.data.warehouse
    const category = item.category === 'fruits' ? 'fruits' : 'materials'
    const categoryItems = warehouse[category] || []
    
    // 查找是否已存在该物品
    const existingItem = categoryItems.find(i => i.id === item.id)
    
    if (existingItem) {
      // 增加数量
      existingItem.count = (existingItem.count || 0) + 1
    } else {
      // 添加新物品
      categoryItems.push({
        id: item.id,
        name: item.name,
        icon: item.icon,
        count: 1
      })
    }
    
    warehouse[category] = categoryItems
    
    this.setData({ warehouse })
    this.saveGameData()
  },

  // 签到
  checkin() {
    // 显示签到弹窗
    this.setData({ 
      showCheckinModal: true
    })
  },

  // 领取签到奖励
  claimCheckinReward(e) {
    const day = e.currentTarget.dataset.day
    const checkinData = this.data.checkinData
    
    // 检查是否已领取
    if (checkinData.claimedDays && checkinData.claimedDays.includes(day)) {
      wx.showToast({
        title: '该奖励已领取',
        icon: 'none'
      })
      return
    }
    
    // 检查是否连续签到
    const today = new Date()
    const weekStartDate = checkinData.weekStartDate ? new Date(checkinData.weekStartDate) : null
    
    // 如果是新的一周，重置签到周期
    if (!weekStartDate || this.isNewWeek(weekStartDate, today)) {
      const newWeekStart = this.getWeekStartDate(today)
      this.setData({
        'checkinData.weekStartDate': newWeekStart.toISOString(),
        'checkinData.consecutiveDays': 0,
        'checkinData.claimedDays': []
      })
    }
    
    // 检查是否可以领取（必须连续签到）
    const currentDay = checkinData.claimedDays ? checkinData.claimedDays.length + 1 : 1
    if (day !== currentDay) {
      wx.showToast({
        title: `请先领取第${currentDay}天奖励`,
        icon: 'none'
      })
      return
    }
    
    // 获取奖励配置
    const rewardConfig = this.data.weeklyCheckinRewards.find(r => r.day === day)
    if (!rewardConfig) return
    
    // 发放奖励
    const userInfo = wx.getStorageSync('userInfo') || {}
    let rewardDesc = ''
    let pointsGained = 0
    
    if (rewardConfig.reward.type === 'premium') {
      // 全勤奖
      rewardConfig.reward.items.forEach(item => {
        if (item.type === 'points') {
          pointsGained += item.amount
          rewardDesc += `${item.amount}积分、`
        } else if (item.type === 'water') {
          this.setData({ water: this.data.water + item.amount })
          rewardDesc += `${item.amount}水滴、`
        } else if (item.type === 'fertilizer') {
          this.setData({ fertilizer: this.data.fertilizer + item.amount })
          rewardDesc += `${item.amount}肥料、`
        } else if (item.type === 'seed') {
          if (!this.data.unlockedSeeds.includes(item.seedId)) {
            const unlockedSeeds = [...this.data.unlockedSeeds, item.seedId]
            this.setData({ unlockedSeeds })
          }
          const seed = this.data.seeds.find(s => s.id === item.seedId)
          rewardDesc += `${seed ? seed.name : '种子'}、`
        }
      })
      rewardDesc = rewardDesc.slice(0, -1) // 移除最后一个顿号
    } else {
      // 普通奖励
      if (rewardConfig.reward.type === 'points') {
        pointsGained = rewardConfig.reward.amount
        rewardDesc = `${rewardConfig.reward.amount}积分`
      } else if (rewardConfig.reward.type === 'water') {
        this.setData({ water: this.data.water + rewardConfig.reward.amount })
        rewardDesc = `${rewardConfig.reward.amount}水滴`
      } else if (rewardConfig.reward.type === 'fertilizer') {
        this.setData({ fertilizer: this.data.fertilizer + rewardConfig.reward.amount })
        rewardDesc = `${rewardConfig.reward.amount}肥料`
      } else if (rewardConfig.reward.type === 'fast_fertilizer') {
        // 快速肥料（直接提升100%进度）
        this.setData({ fertilizer: this.data.fertilizer + rewardConfig.reward.amount })
        rewardDesc = `快速肥料x${rewardConfig.reward.amount}`
      } else if (rewardConfig.reward.type === 'seed') {
        if (!this.data.unlockedSeeds.includes(rewardConfig.reward.seedId)) {
          const unlockedSeeds = [...this.data.unlockedSeeds, rewardConfig.reward.seedId]
          this.setData({ unlockedSeeds })
        }
        rewardDesc = rewardConfig.reward.name
      }
    }
    
    // 如果有积分奖励，更新积分到云数据库
    if (pointsGained > 0) {
      const newPoints = (userInfo.points || 0) + pointsGained
      this.updatePointsToCloud(newPoints, 'checkin', `七日签到第${day}天`, pointsGained)
    } else {
      // 如果没有积分奖励，只更新本地存储
      wx.setStorageSync('userInfo', userInfo)
    }
    
    // 更新签到数据
    const claimedDays = checkinData.claimedDays || []
    claimedDays.push(day)
    const consecutiveDays = claimedDays.length
    
    this.setData({
      'checkinData.lastCheckinDate': new Date().toISOString(),
      'checkinData.consecutiveDays': consecutiveDays,
      'checkinData.claimedDays': claimedDays,
      'checkinData.todayChecked': true,
      'checkinData.totalDays': (checkinData.totalDays || 0) + 1
    })
    
    // 如果领取完第7天，重置周期
    if (day === 7) {
      this.setData({
        'checkinData.weekStartDate': null,
        'checkinData.consecutiveDays': 0,
        'checkinData.claimedDays': []
      })
    }
    
    this.saveGameData()
    
    wx.showToast({
      title: `领取成功：${rewardDesc}`,
      icon: 'success',
      duration: 2000
    })
  },

  // 判断是否是新的一周
  isNewWeek(weekStartDate, today) {
    const diffTime = today - weekStartDate
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    return diffDays >= 7
  },

  // 获取本周开始日期（周一）
  getWeekStartDate(date) {
    const d = new Date(date)
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1) // 调整到周一
    return new Date(d.setDate(diff))
  },

  // 关闭签到弹窗
  closeCheckinModal() {
    this.setData({ showCheckinModal: false })
  },

  // 打开商城
  openShop() {
    this.setData({ showShopModal: true })
  },

  // 关闭商城
  closeShop() {
    this.setData({ showShopModal: false })
  },

  // 购买商品
  buyItem(e) {
    const item = e.currentTarget.dataset.item
    
    if (this.data.points < item.cost) {
      wx.showToast({
        title: '积分不足',
        icon: 'none'
      })
      return
    }
    
    wx.showModal({
      title: '确认购买',
      content: `花费${item.cost}积分购买${item.name}？`,
      success: (res) => {
        if (res.confirm) {
          this.doBuyItem(item)
        }
      }
    })
  },

  // 执行购买
  doBuyItem(item) {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const newPoints = (userInfo.points || 0) - item.cost
    // 更新积分（同步到云数据库）
    this.updatePointsToCloud(newPoints, 'purchase', `购买${item.name}`, -item.cost)
    
    if (item.type === 'seed') {
      // 解锁种子
      if (!this.data.unlockedSeeds.includes(item.id)) {
        const unlockedSeeds = [...this.data.unlockedSeeds, item.id]
        this.setData({ unlockedSeeds })
      }
    } else if (item.type === 'resource') {
      // 获得资源
      if (item.id === 'water' || item.id === 'water_large') {
        this.setData({
          water: this.data.water + item.amount
        })
      } else if (item.id === 'fertilizer' || item.id === 'fertilizer_large') {
        this.setData({
          fertilizer: this.data.fertilizer + item.amount
        })
      }
    } else if (item.type === 'plot') {
      // 解锁地块
      const plotNum = parseInt(item.id.split('_')[1])
      if (plotNum > this.data.unlockedPlots) {
        this.setData({
          unlockedPlots: plotNum
        })
        // 初始化新地块
        const plots = this.data.plots
        for (let i = plots.length; i < plotNum; i++) {
          plots.push({
            id: i,
            status: 'empty',
            seedId: null,
            seedName: null,
            seedIcon: null,
            progress: 0,
            stage: 'empty',
            waterCount: 0,
            fertilizerCount: 0,
            plantTime: null,
            growthTimer: null
          })
        }
        this.setData({ plots })
      }
    }
    
    this.saveGameData()
    
    wx.showToast({
      title: '购买成功！',
      icon: 'success'
    })
  },

  // 保存游戏数据
  saveGameData() {
    wx.setStorageSync('plantingGameData', {
      plots: this.data.plots,
      unlockedPlots: this.data.unlockedPlots,
      unlockedSeeds: this.data.unlockedSeeds,
      water: this.data.water,
      fertilizer: this.data.fertilizer,
      checkinData: this.data.checkinData,
      warehouse: this.data.warehouse
    })
  },

  // 打开仓库
  openWarehouse() {
    this.setData({
      showWarehouseModal: true,
      warehouseActiveTab: 'fruits'
    })
  },

  // 关闭仓库
  closeWarehouse() {
    this.setData({ showWarehouseModal: false })
  },

  // 切换仓库分类
  switchWarehouseTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ warehouseActiveTab: tab })
  },

  // 打开签到
  openCheckin() {
    this.checkin()
  },

  // 打开好友
  openFriends() {
    wx.showToast({
      title: '好友功能开发中',
      icon: 'none'
    })
  },

  // 打开设置
  openSettings() {
    wx.showToast({
      title: '设置功能开发中',
      icon: 'none'
    })
  },

  // 除草功能
  weeding() {
    // 检查是否有需要除草的地块（生长中的地块）
    const hasGrowingPlot = this.data.plots.some(plot => 
      plot.status === 'growing' || plot.status === 'planting'
    )
    
    if (!hasGrowingPlot) {
      wx.showToast({
        title: '没有需要除草的地块',
        icon: 'none'
      })
      return
    }
    
    wx.showToast({
      title: '除草成功！生长速度提升',
      icon: 'success'
    })
    
    // 除草可以略微提升生长进度
    const plots = this.data.plots
    plots.forEach((plot, index) => {
      if (plot.status === 'growing' && plot.progress < 100) {
        plots[index].progress = Math.min(100, plot.progress + 5)
        if (plots[index].progress >= 100) {
          plots[index].status = 'ready'
          plots[index].stage = 'ready'
        }
      }
    })
    
    this.setData({ plots })
    this.saveGameData()
  },

  // 阻止事件冒泡
  doNothing() {}
})