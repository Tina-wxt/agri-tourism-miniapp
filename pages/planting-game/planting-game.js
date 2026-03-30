// index.js
Page({
  data: {
    currentStage: 1,
    growthDays: 0,
    canAdvance: true,
    showTip: false,
    tipText: '',
    plantImage: '',
    backgroundImage: '',
    statusBarBackground: '',
    stageNameBackground: '',
    coins: 0,
    points: 0,
    shopOpen: false,
    growthProgress: 0,
    stageName: '第一阶段：孢子萌发与菌丝体形成',
    weedLevel: 0,
    moistureLevel: 50,
    acidityLevel: 50,
    isWeeding: false,
    isWatering: false,
    isAddingAcid: false,
    showCoinRain: false,
    coinRainArray: [],
    lastCheckTime: 0,
    isMusicPlaying: true,
    isPlantStopped: false,
    openid: ''
  },

  onLoad() {
    this.getCloudBackgroundImage()
    this.getStatusBarBackgroundImage()
    this.getStageNameBackgroundImage()
    this.getOpenId()
    this.setData({
      lastCheckTime: this.getCurrentTime()
    })
    this.startCheckTimer()
    this.initCoinSound()
    this.initBackgroundMusic()
  },

  getOpenId() {
    wx.cloud.callFunction({
      name: 'login',
      success: (res) => {
        this.setData({
          openid: res.result.openid
        })
        this.initGame()
      },
      fail: (err) => {
        console.error('获取openid失败', err)
        this.initGame()
      }
    })
  },

  initCoinSound() {
    this.coinSound = wx.createInnerAudioContext()
    this.coinSound.src = 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/1.wav'
  },

  initBackgroundMusic() {
    this.backgroundMusic = wx.createInnerAudioContext()
    this.backgroundMusic.src = 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/The Forest and the Trees.mp3'
    this.backgroundMusic.loop = true
    this.backgroundMusic.volume = 0.5
  },

  startCheckTimer() {
    this.timer = setInterval(() => {
      this.checkCanAdvance()
    }, 1000)
  },

  checkCanAdvance() {
    const gameData = wx.getStorageSync('plantGameData')

    if (gameData) {
      const currentTime = this.getCurrentTime()
      const lastUpdateTime = gameData.lastUpdateTime || 0

      const timeDiffIncrement = currentTime - this.data.lastCheckTime
      this.setData({
        lastCheckTime: currentTime
      })

      const isWeedTooHigh = this.data.weedLevel > 80
      const isMoistureTooLow = this.data.moistureLevel < 20
      const isMoistureTooHigh = this.data.moistureLevel > 80
      const isAcidityTooLow = this.data.acidityLevel < 20
      const isAcidityTooHigh = this.data.acidityLevel > 80

      const isPlantStopped = isWeedTooHigh || isMoistureTooLow || isMoistureTooHigh || isAcidityTooLow || isAcidityTooHigh

      if (isPlantStopped !== this.data.isPlantStopped) {
        this.setData({
          isPlantStopped: isPlantStopped
        })
        if (isPlantStopped) {
          let stopReason = ''
          if (isWeedTooHigh) stopReason += '杂草过多！'
          if (isMoistureTooLow) stopReason += '湿度过低！'
          if (isMoistureTooHigh) stopReason += '湿度过高！'
          if (isAcidityTooLow) stopReason += '酸度过低！'
          if (isAcidityTooHigh) stopReason += '酸度过高！'
          this.showTip(`植物停止生长！原因：${stopReason}请使用工具调整植物状态`)
        }
      }

      const baseGrowthIncrement = Math.floor((timeDiffIncrement / 5) * 100)
      const weedFactor = Math.max(1 - (this.data.weedLevel / 200), 0.5)
      const moistureFactor = Math.max(1 - Math.abs(this.data.moistureLevel - 50) / 100, 0.5)
      const acidityFactor = Math.max(1 - Math.abs(this.data.acidityLevel - 50) / 100, 0.5)
      const totalFactor = weedFactor * moistureFactor * acidityFactor
      const growthIncrement = isPlantStopped ? 0 : Math.floor(baseGrowthIncrement * totalFactor)
      const newGrowthProgress = Math.min(this.data.growthProgress + growthIncrement, 100)

      if (newGrowthProgress !== this.data.growthProgress) {
        this.setData({
          growthProgress: newGrowthProgress
        })
      }

      const newWeedLevel = Math.min(this.data.weedLevel + 1, 100)
      const newMoistureLevel = Math.max(this.data.moistureLevel - 1, 0)
      const newAcidityLevel = Math.max(this.data.acidityLevel - 1, 0)

      if (newWeedLevel !== this.data.weedLevel || newMoistureLevel !== this.data.moistureLevel || newAcidityLevel !== this.data.acidityLevel) {
        this.setData({
          weedLevel: newWeedLevel,
          moistureLevel: newMoistureLevel,
          acidityLevel: newAcidityLevel
        })
      }
    }
  },

  onShow() {
    if (this.backgroundMusic) {
      this.backgroundMusic.play()
    }
  },

  onHide() {
    if (this.backgroundMusic) {
      this.backgroundMusic.pause()
    }
  },

  onUnload() {
    if (this.timer) {
      clearInterval(this.timer)
    }
    if (this.coinSound) {
      this.coinSound.destroy()
    }
    if (this.backgroundMusic) {
      this.backgroundMusic.destroy()
    }
  },

  onBack() {
    wx.navigateBack({ delta: 1 })
  },

  toggleMusic() {
    const newState = !this.data.isMusicPlaying
    this.setData({
      isMusicPlaying: newState
    })

    if (this.backgroundMusic) {
      if (newState) {
        this.backgroundMusic.play()
      } else {
        this.backgroundMusic.pause()
      }
    }
  },

  getCloudBackgroundImage() {
    wx.cloud.getTempFileURL({
      fileList: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/BG3.png'],
      success: (res) => {
        if (res.fileList && res.fileList.length > 0) {
          this.setData({
            backgroundImage: res.fileList[0].tempFileURL
          })
        }
      },
      fail: (err) => {
        console.error('获取背景图片失败', err)
      }
    })
  },

  getStatusBarBackgroundImage() {
    wx.cloud.getTempFileURL({
      fileList: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/阶段框1.1.png'],
      success: (res) => {
        if (res.fileList && res.fileList.length > 0) {
          this.setData({
            statusBarBackground: res.fileList[0].tempFileURL
          })
        }
      },
      fail: (err) => {
        console.error('获取状态栏背景图片失败', err)
      }
    })
  },

  getStageNameBackgroundImage() {
    wx.cloud.getTempFileURL({
      fileList: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/阶段框1.png'],
      success: (res) => {
        if (res.fileList && res.fileList.length > 0) {
          this.setData({
            stageNameBackground: res.fileList[0].tempFileURL
          })
        }
      },
      fail: (err) => {
        console.error('获取阶段名称背景图片失败', err)
      }
    })
  },

  initGame() {
    const openid = this.data.openid

    if (openid) {
      const db = wx.cloud.database()
      console.log('正在从云数据库获取数据，openid:', openid)
      db.collection('fg_user_progress').where({
        _openid: openid
      }).get({
        success: (res) => {
          if (res.data && res.data.length > 0) {
            const gameData = res.data[0]
            const stageName = this.getStageName(gameData.currentStage)
            const currentTime = this.getCurrentTime()
            const lastUpdateTime = gameData.lastUpdateTime || 0

            if (currentTime - lastUpdateTime >= 5) {
              this.setData({
                currentStage: gameData.currentStage,
                growthDays: gameData.growthDays,
                coins: gameData.coins || 0,
                points: gameData.points || 0,
                canAdvance: true,
                stageName: stageName,
                weedLevel: gameData.weedLevel || 0,
                moistureLevel: gameData.moistureLevel || 50,
                acidityLevel: gameData.acidityLevel || 50,
                growthProgress: gameData.growthProgress || 0
              })
            } else {
              this.setData({
                currentStage: gameData.currentStage,
                growthDays: gameData.growthDays,
                coins: gameData.coins || 0,
                points: gameData.points || 0,
                canAdvance: false,
                stageName: stageName,
                weedLevel: gameData.weedLevel || 0,
                moistureLevel: gameData.moistureLevel || 50,
                acidityLevel: gameData.acidityLevel || 50,
                growthProgress: gameData.growthProgress || 0
              })
            }

            this.getPlantTempFileURL(gameData.currentStage)
          } else {
            this.setData({
              currentStage: 1,
              growthDays: 0,
              coins: 0,
              points: 0,
              canAdvance: true,
              stageName: '第一阶段：孢子萌发与菌丝体形成',
              weedLevel: 0,
              moistureLevel: 50,
              acidityLevel: 50,
              growthProgress: 0
            })
            this.getPlantTempFileURL(1)
            this.saveGameData()
          }
        },
        fail: (err) => {
          console.error('从云数据库获取数据失败', err)
          this.initGameFromLocal()
        }
      })
    } else {
      this.initGameFromLocal()
    }
  },

  initGameFromLocal() {
    const gameData = wx.getStorageSync('plantGameData')

    if (gameData) {
      const stageName = this.getStageName(gameData.currentStage)
      const currentTime = this.getCurrentTime()
      const lastUpdateTime = gameData.lastUpdateTime || 0

      if (currentTime - lastUpdateTime >= 5) {
        this.setData({
          currentStage: gameData.currentStage,
          growthDays: gameData.growthDays,
          coins: gameData.coins || 0,
          points: gameData.points || 0,
          canAdvance: true,
          stageName: stageName
        })
        this.getPlantTempFileURL(gameData.currentStage)
      } else {
        this.setData({
          currentStage: gameData.currentStage,
          growthDays: gameData.growthDays,
          coins: gameData.coins || 0,
          points: gameData.points || 0,
          canAdvance: false,
          stageName: stageName
        })
        this.getPlantTempFileURL(gameData.currentStage)
      }
    } else {
      this.setData({
        currentStage: 1,
        growthDays: 0,
        coins: 0,
        points: 0,
        canAdvance: true,
        stageName: '第一阶段：孢子萌发与菌丝体形成'
      })
      this.getPlantTempFileURL(1)
      this.saveGameData()
    }
  },

  getPlantTempFileURL(stage) {
    const cloudPath = this.getPlantImage(stage)
    wx.cloud.getTempFileURL({
      fileList: [cloudPath],
      success: (res) => {
        if (res.fileList && res.fileList.length > 0) {
          this.setData({
            plantImage: res.fileList[0].tempFileURL
          })
        }
      },
      fail: (err) => {
        console.error('获取植物图片失败', err)
      }
    })
  },

  getPlantImage(stage) {
    const plantImages = {
      1: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/plant1.png',
      2: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/plant2.png',
      3: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/plant3.png',
      4: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/game_img/images/plant4.png'
    }
    return plantImages[stage] || plantImages[1]
  },

  getCurrentTime() {
    return Math.floor(Date.now() / 1000)
  },

  onPlantClick() {
    wx.showModal({
      title: '植物状态',
      content: `杂草值：${this.data.weedLevel}%\n湿度值：${this.data.moistureLevel}%\n土壤酸性值：${this.data.acidityLevel}%\n\n状态说明：\n- 杂草值过高会影响植物生长速度\n- 湿度值过高或过低都会影响植物生长速度，50%左右最适宜\n- 土壤酸性值过高或过低都会影响植物生长速度，50%左右最适宜`,
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  showPlantIntro() {
    const introText = '第一阶段：孢子萌发与菌丝体形成\n\n这是蘑菇生命的起点。\n\n1. 孢子传播：成熟的蘑菇实体释放出数以亿计的担孢子，随风飘散。\n2. 萌发与定殖：孢子在适宜的环境（如朽木、活树等宿主植物的根际附近）萌发，形成单核的初生菌丝。\n3. 形成菌丝网络：两个相容的初生菌丝结合，形成双核的次生菌丝，并不断分枝、扩展，在基质和树木根系周围扩展，形成庞大的菌丝体网络。\n4. 关键条件：此阶段需要特定的土壤微生物群落、温湿度及宿主树木根系分泌的化学物质刺激。'

    wx.showModal({
      title: '植物介绍',
      content: introText,
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  showPlantIntroStage2() {
    const introText = '第二阶段：双核共生关系建立\n\n这是蘑菇能否存活和生长的核心，通常持续数年。\n\n1. 接触与识别：蘑菇的双核体接触并包围宿主树木（如松树）的细小根尖。\n2. 形成菌根：双核体与树木建立共生关系，形成外生菌根——菌丝在树根外形成鞘（菌套），并部分侵入根的表皮层之间形成哈蒂氏网，但不进入细胞内。\n3. 共生交换：\n   · 蘑菇为树木：极大地增加树木吸收水分和矿物质（特别是磷、氮）的能力\n   · 树木为蘑菇：提供碳水化合物（糖类）作为能量来源\n4. 关键条件：需要特定的宿主树种（如松树）、适宜的土壤pH值（5.0-6.5）和良好的排水条件。'

    wx.showModal({
      title: '植物介绍',
      content: introText,
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  showPlantIntroStage3() {
    const introText = '第三阶段：出菇（子实体形成）\n\n这是蘑菇最壮观的生命阶段。\n\n1. 环境刺激：当温度、湿度、光照等条件适宜时，菌丝体开始聚集形成"原基"（子实体原基）。\n2. 原基发育：原基逐渐分化，形成蘑菇的各个结构——菌盖、菌柄、菌褶等。\n3. 快速生长：蘑菇子实体可以在数天内从原基长到成熟，是自然界中生长最快的生物之一。\n4. 关键条件：\n   · 温度骤降（"冷刺激"）\n   · 高湿度（85-95%）\n   · 适当的光照（诱导菌盖形成）\n   · 充足的营养储备'

    wx.showModal({
      title: '植物介绍',
      content: introText,
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  showPlantIntroStage4() {
    const introText = '第四阶段：采收\n\n这是收获劳动成果的时刻。\n\n1. 采收时机：当蘑菇菌盖完全展开但尚未释放孢子时是最佳采收时机。\n2. 采收方法：\n   · 轻轻旋转蘑菇基部\n   · 避免损伤周围的菌丝体\n   · 保持菌盖完整\n3. 采收后处理：\n   · 及时清理采收痕迹\n   · 保持环境湿度\n   · 等待下一轮出菇\n4. 注意事项：\n   · 不要过度采收\n   · 保留部分蘑菇让其释放孢子\n   · 为下一轮生长做准备'

    wx.showModal({
      title: '植物介绍',
      content: introText,
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  onKnowledgeClick() {
    switch (this.data.currentStage) {
      case 1:
        this.showPlantIntro()
        break
      case 2:
        this.showPlantIntroStage2()
        break
      case 3:
        this.showPlantIntroStage3()
        break
      case 4:
        this.showPlantIntroStage4()
        break
      default:
        this.showPlantIntro()
    }
  },

  weedPlant() {
    if (this.data.isWeeding) return

    this.setData({
      isWeeding: true,
      weedLevel: Math.max(this.data.weedLevel - 20, 0)
    })

    setTimeout(() => {
      this.setData({ isWeeding: false })
    }, 800)
  },

  waterPlant() {
    if (this.data.isWatering) return

    this.setData({
      isWatering: true,
      moistureLevel: Math.min(this.data.moistureLevel + 20, 100)
    })

    setTimeout(() => {
      this.setData({ isWatering: false })
    }, 1000)
  },

  addAcid() {
    if (this.data.isAddingAcid) return

    this.setData({
      isAddingAcid: true,
      acidityLevel: Math.min(this.data.acidityLevel + 20, 100)
    })

    setTimeout(() => {
      this.setData({ isAddingAcid: false })
    }, 1000)
  },

  onNextStage() {
    if (!this.data.canAdvance) {
      this.showTip('请等待冷却时间结束！')
      return
    }

    if (this.data.growthProgress < 100) {
      this.showTip('生长进度未满，请继续等待！')
      return
    }

    const nextStage = this.data.currentStage + 1

    if (nextStage > 4) {
      this.showTip('已经是最后阶段了！')
      return
    }

    this.setData({
      currentStage: nextStage,
      growthDays: 0,
      growthProgress: 0,
      canAdvance: false,
      stageName: this.getStageName(nextStage)
    })

    this.getPlantTempFileURL(nextStage)
    this.showTip(`恭喜进入${this.getStageName(nextStage)}！`)
    this.saveGameData()

    const currentTime = this.getCurrentTime()
    this.setData({
      lastUpdateTime: currentTime
    })

    setTimeout(() => {
      this.setData({ canAdvance: true })
    }, 5000)
  },

  harvestPlant() {
    if (this.data.growthProgress < 100) {
      this.showTip('生长进度未满，请继续等待！')
      return
    }

    this.setData({
      coins: this.data.coins + 10,
      points: this.data.points + 5
    })

    this.showCoinRainEffect()
    this.showTip('🎉 恭喜采收成功！获得10金币和5积分！')

    setTimeout(() => {
      this.setData({
        currentStage: 1,
        growthDays: 0,
        growthProgress: 0,
        canAdvance: true,
        stageName: '第一阶段：孢子萌发与菌丝体形成',
        weedLevel: 0,
        moistureLevel: 50,
        acidityLevel: 50
      })
      this.getPlantTempFileURL(1)
      this.saveGameData()
    }, 2000)
  },

  showCoinRainEffect() {
    const coins = []
    for (let i = 0; i < 10; i++) {
      coins.push({
        id: i,
        left: Math.random() * 80 + 10,
        delay: Math.random() * 2,
        collected: false
      })
    }
    this.setData({
      showCoinRain: true,
      coinRainArray: coins
    })

    setTimeout(() => {
      this.setData({
        showCoinRain: false,
        coinRainArray: []
      })
    }, 5000)
  },

  collectCoin(e) {
    const coinId = e.currentTarget.dataset.coinId
    const coins = this.data.coinRainArray.map(coin => {
      if (coin.id === coinId && !coin.collected) {
        return { ...coin, collected: true }
      }
      return coin
    })
    this.setData({
      coinRainArray: coins,
      coins: this.data.coins + 1
    })

    if (this.coinSound) {
      this.coinSound.play()
    }
  },

  getStageName(stage) {
    const stageNames = {
      1: '第一阶段：孢子萌发与菌丝体形成',
      2: '第二阶段：双核共生关系建立',
      3: '第三阶段：出菇（子实体形成）',
      4: '第四阶段：采收'
    }
    return stageNames[stage] || '未知阶段'
  },

  showTip(text) {
    this.setData({
      showTip: true,
      tipText: text
    })
    setTimeout(() => {
      this.setData({
        showTip: false,
        tipText: ''
      })
    }, 3000)
  },

  saveGameData() {
    const gameData = {
      currentStage: this.data.currentStage,
      growthDays: this.data.growthDays,
      coins: this.data.coins,
      points: this.data.points,
      lastUpdateTime: this.getCurrentTime(),
      weedLevel: this.data.weedLevel,
      moistureLevel: this.data.moistureLevel,
      acidityLevel: this.data.acidityLevel,
      growthProgress: this.data.growthProgress
    }

    wx.setStorageSync('plantGameData', gameData)

    if (this.data.openid) {
      const db = wx.cloud.database()
      db.collection('fg_user_progress').where({
        _openid: this.data.openid
      }).get({
        success: (res) => {
          if (res.data && res.data.length > 0) {
            db.collection('fg_user_progress').doc(res.data[0]._id).update({
              data: gameData,
              success: () => {
                console.log('游戏数据已更新到云端')
              },
              fail: (err) => {
                console.error('更新云端数据失败', err)
              }
            })
          } else {
            db.collection('fg_user_progress').add({
              data: gameData,
              success: () => {
                console.log('游戏数据已保存到云端')
              },
              fail: (err) => {
                console.error('保存云端数据失败', err)
              }
            })
          }
        },
        fail: (err) => {
          console.error('查询云端数据失败', err)
        }
      })
    }
  },

  openShop() {
    this.showTip('商店功能开发中...')
  }
})