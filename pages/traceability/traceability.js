const app = getApp()

Page({
  data: {
    showAIFloat: false,
    navTotalHeight: 0,
    canvasWidth: 640,
    canvasHeight: 180,
    selectedFarmId: 'f1',
    currentFilter: 'all',
    checkinWallImages: [
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/青梅.png',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/鸡心种.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/普宁甜杨梅.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/普宁焦柑.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/普宁赤岗龙鳞荔枝.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/苹果蕉.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/普宁番石榴.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/利泰樱桃番茄.jpg',
      'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/智慧农场/石硖龙眼.jpg'
    ],
    checkinWallTags: [
      '青梅',
      '鸡心种',
      '普宁甜杨梅',
      '普宁焦柑',
      '普宁赤岗龙鳞荔枝',
      '苹果蕉',
      '普宁番石榴',
      '利泰樱桃番茄',
      '石硖龙眼'
    ],
    // 动态打卡状态：登录后从云端拉取用户打卡记录计算
    myCheckinNames: [],
    farms: [
      {
        id: 'f1',
        name: '南溪智慧一号农场',
        intro: '数字孪生温室与露天地块协同管理，实时感知环境并自动联动灌溉。',
        isFav: true,
        metrics: { temp: 26.8, humidity: 68, soil: 42, light: 2.5 },
        trend: [132, 118, 150, 146, 126, 112, 158, 188, 166, 184],
        aiAdvice: [
          '今日午后光照偏强，建议 14:00-16:00 开启 30% 遮阳并保持微喷。',
          '土壤含水率低于目标值 45%，建议夜间补灌 12 分钟。'
        ],
        activities: [
          { id: 201, title: '智慧温室讲解', time: '周六 10:00', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif', link: '/pages/activity-detail/activity-detail?id=201' },
          { id: 202, title: '亲子采摘体验', time: '周日 09:30', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1464226184884-fa280b87c399.avif', link: '/pages/activity-detail/activity-detail?id=202' }
        ],
        products: [
          { id: 301, name: '有机番茄', sub: '现摘直发', price: 39, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/番茄.avif' },
          { id: 302, name: '鲜嫩生菜', sub: '无土栽培', price: 26, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/蓝莓.avif' },
          { id: 303, name: '田园胡萝卜', sub: '脆甜可口', price: 22, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/彩椒.avif' },
          { id: 304, name: '生态青瓜', sub: '日采日发', price: 29, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/青瓜.avif' }
        ],
        comments: [
          { id: 'c1', user: '溪南游客', text: '环境很棒，数据看板很直观，体验活动也很有趣。' },
          { id: 'c2', user: '果蔬爱好者', text: '买到的番茄很新鲜，甜度高，物流也快。' }
        ]
      },
      {
        id: 'f2',
        name: '云岭生态示范农场',
        intro: '以生态循环农业为核心，结合物联网传感器进行全链路监测。',
        isFav: false,
        metrics: { temp: 24.2, humidity: 72, soil: 55, light: 1.8 },
        trend: [142, 138, 136, 132, 140, 149, 152, 161, 158, 166],
        aiAdvice: [
          '空气湿度偏高，建议适度通风，降低病害风险。',
          '土壤水分充足，今日可暂停灌溉，维持自然蒸散。'
        ],
        activities: [
          { id: 203, title: '生态堆肥课堂', time: '周六 14:00', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif', link: '/pages/activity-detail/activity-detail?id=203' },
          { id: 204, title: '农耕研学营', time: '周日 15:30', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1464226184884-fa280b87c399.avif', link: '/pages/activity-detail/activity-detail?id=204' }
        ],
        products: [
          { id: 'p5', name: '生态南瓜', sub: '自然熟成', price: 35, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/番茄.avif' },
          { id: 'p6', name: '高山甜椒', sub: '口感清甜', price: 32, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/蓝莓.avif' }
        ],
        comments: [
          { id: 'c3', user: '周末亲子团', text: '孩子很喜欢农耕体验，老师讲得特别好。' }
        ]
      },
      {
        id: 'f3',
        name: '普宁智控果蔬农场',
        intro: '集成气象站、土壤传感器和虫情监测，实现精细化生产管理。',
        isFav: false,
        metrics: { temp: 27.1, humidity: 65, soil: 47, light: 3.2 },
        trend: [126, 128, 130, 133, 129, 136, 142, 151, 148, 156],
        aiAdvice: [
          '当前温度略高，建议午间加强通风并补充叶面水分。',
          '光照条件优秀，可安排高光作物的追肥窗口。'
        ],
        activities: [
          { id: 205, title: '果蔬采后分级体验', time: '周五 16:00', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif', link: '/pages/activity-detail/activity-detail?id=205' }
        ],
        products: [
          { id: 'p7', name: '樱桃番茄', sub: '糖酸平衡', price: 45, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/番茄.avif' },
          { id: 'p8', name: '水果黄瓜', sub: '爽脆多汁', price: 36, image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/青瓜.avif' }
        ],
        comments: [
          { id: 'c4', user: '小程序用户', text: '页面设计高级，数据展示很有科技感。' }
        ]
      }
    ],
    currentFarm: null,
    displayActivities: [],
    displayProducts: [],
    displayCheckinWall: []
  },

  onLoad() {
    this.initNavHeight()
    this.syncCurrentFarmData()
    this.loadMyCheckins()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    // 切回页面时兜底重绘一次，避免 canvas 偶发空白
    setTimeout(function() {
      this.initCanvasSize(3)
    }.bind(this), 60)

    this.loadMyCheckins()
  },

  onReady() {
    // 兜底：某些机型/基础库下首次渲染节奏不同，onLoad->setData 回调可能早于节点真实布局
    setTimeout(function() {
      this.initCanvasSize(3)
    }.bind(this), 50)
  },

  initNavHeight() {
    try {
      var sys = wx.getSystemInfoSync() || {}
      var statusBarHeight = sys.statusBarHeight || 0
      var menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null

      var navBarHeight = 44
      if (menu && menu.top && menu.height) {
        navBarHeight = (menu.top - statusBarHeight) * 2 + menu.height
      }

      this.setData({
        navTotalHeight: Math.round(statusBarHeight + navBarHeight)
      })
    } catch (e) {
      this.setData({ navTotalHeight: 88 })
    }
  },

  initCanvasSize(retryLeft) {
    if (typeof retryLeft !== 'number') retryLeft = 0
    var query = wx.createSelectorQuery().in(this)
    query.select('#trendCanvas').boundingClientRect()
    query.exec(function(res) {
      if (res && res[0] && res[0].width && res[0].height) {
        this.setData({
          canvasWidth: Math.round(res[0].width),
          canvasHeight: Math.round(res[0].height)
        }, function() {
          // 避免少数机型上 setData 后画布还未刷新
          setTimeout(function() {
            this.renderTrendChart()
          }.bind(this), 0)
        }.bind(this))
      } else {
        if (retryLeft > 0) {
          setTimeout(function() {
            this.initCanvasSize(retryLeft - 1)
          }.bind(this), 80)
          return
        }
        // 最后兜底：即便拿不到节点尺寸，也按默认宽高尝试绘制
        this.renderTrendChart()
      }
    }.bind(this))
  },

  syncCurrentFarmData() {
    var currentFarm = this.data.farms.find(function(farm) {
      return farm.id === this.data.selectedFarmId
    }.bind(this)) || this.data.farms[0]

    var displayActivities = this.getDisplayActivities(currentFarm, this.data.currentFilter)
    var displayProducts = this.getDisplayProducts(currentFarm, this.data.currentFilter)
    var displayCheckinWall = this.getDisplayCheckinWall(currentFarm, this.data.currentFilter)

    this.setData({
      currentFarm: currentFarm,
      displayActivities: displayActivities,
      displayProducts: displayProducts,
      displayCheckinWall: displayCheckinWall
    }, function() {
      if (typeof wx.nextTick === 'function') {
        wx.nextTick(function() {
          this.initCanvasSize(3)
        }.bind(this))
      } else {
        setTimeout(function() {
          this.initCanvasSize(3)
        }.bind(this), 0)
      }
    }.bind(this))
  },

  getDisplayActivities(farm, filter) {
    if (filter === 'product') return []
    return farm.activities || []
  },

  getDisplayProducts(farm, filter) {
    if (filter === 'activity') return []
    return farm.products || []
  },

  getDisplayCheckinWall(farm, filter) {
    if (filter === 'activity') return []
    var products = (farm && farm.products) || []
    var images = this.data.checkinWallImages || []
    var tags = this.data.checkinWallTags || []
    var myCheckinNames = this.data.myCheckinNames || []
    var normalizeName = function(value) {
      return String(value || '').replace(/\s+/g, '').trim()
    }
    var checkedNames = myCheckinNames.map(normalizeName).filter(Boolean)
    var checkedNameMap = {}
    checkedNames.forEach(function(name) {
      checkedNameMap[name] = true
    })
    var cards = []
    var total = 9

    for (var i = 0; i < total; i++) {
      var source = products[i] || {}
      var tagText = tags[i] || ''
      var normTag = normalizeName(tagText)
      var checked = !!checkedNameMap[normTag]
      if (!checked && normTag) {
        // 兼容：打卡记录名称和墙上物品名不完全一致时，做包含匹配
        checked = checkedNames.some(function(n) {
          return n.includes(normTag) || normTag.includes(n)
        })
      }
      cards.push({
        id: source.id || ('checkin_' + i),
        name: source.name || '',
        link: source.link || '',
        image: images[i] || '',
        tagText: tagText,
        checked: checked,
        statusText: checked ? '已打卡' : '未打卡'
      })
    }
    return cards
  },

  // 拉取“我的打卡记录”，并映射到九宫格状态
  loadMyCheckins() {
    if (!wx.cloud || !wx.cloud.callFunction) {
      this.setData({ myCheckinNames: [] })
      this.syncCurrentFarmData()
      return
    }

    wx.cloud.callFunction({
      name: 'getMyCheckins',
      data: {}
    }).then((res) => {
      const payload = (res && res.result) || {}
      if (!payload.success) {
        this.setData({ myCheckinNames: [] })
        this.syncCurrentFarmData()
        return
      }

      const checkins = (payload.data && payload.data.checkins) || []
      // 统一用 pointName 做匹配：pointName 命中九宫格物品名 => 已打卡
      const names = checkins
        .map((item) => (item && (item.pointName || item.name)) || '')
        .filter(Boolean)

      this.setData({ myCheckinNames: names }, () => {
        this.syncCurrentFarmData()
      })
    }).catch(() => {
      this.setData({ myCheckinNames: [] })
      this.syncCurrentFarmData()
    })
  },

  switchFarm(e) {
    var id = e.currentTarget.dataset.id
    if (!id || id === this.data.selectedFarmId) return

    this.setData({ selectedFarmId: id }, function() {
      this.syncCurrentFarmData()
    }.bind(this))
  },

  setFilter(e) {
    var filter = e.currentTarget.dataset.filter
    if (!filter || filter === this.data.currentFilter) return

    var currentFarm = this.data.currentFarm
    this.setData({
      currentFilter: filter,
      displayActivities: this.getDisplayActivities(currentFarm, filter),
      displayProducts: this.getDisplayProducts(currentFarm, filter),
      displayCheckinWall: this.getDisplayCheckinWall(currentFarm, filter)
    })
  },

  toggleFarmFav() {
    wx.showToast({
      title: '请点击「AI识农」',
      icon: 'none'
    })
  },

  openAiRecognition() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const file = (res.tempFiles && res.tempFiles[0]) || {}
        const imagePath = file.tempFilePath || ''
        if (!imagePath) return
        wx.navigateTo({
          url: `/pages/ai-crop-recognition/ai-crop-recognition?imagePath=${encodeURIComponent(imagePath)}`
        })
      },
      fail: () => {
        wx.showToast({ title: '已取消拍摄', icon: 'none' })
      }
    })
  },

  openActivityDetail(e) {
    var item = e.currentTarget.dataset.item || {}
    if (item.link) {
      wx.navigateTo({ url: item.link })
      return
    }
    if (item.id) {
      wx.navigateTo({ url: '/pages/activity-detail/activity-detail?id=' + item.id })
      return
    }
    wx.showToast({
      title: '活动详情暂不可用',
      icon: 'none'
    })
  },

  openProductDetail(e) {
    var item = e.currentTarget.dataset.item || {}
    if (item.link) {
      wx.navigateTo({ url: item.link })
      return
    }
    if (item.id) {
      wx.navigateTo({ url: '/pages/product-detail/product-detail?id=' + item.id })
      return
    }
    wx.showToast({
      title: '商品详情暂不可用',
      icon: 'none'
    })
  },

  renderTrendChart() {
    var farm = this.data.currentFarm
    if (!farm || !farm.trend || !farm.trend.length) return

    var ctx = wx.createCanvasContext('trendCanvas', this)
    var points = farm.trend
    var width = this.data.canvasWidth || 640
    var height = this.data.canvasHeight || 220
    var topPadding = 30
    var bottomPadding = 18
    var leftPadding = 10
    var rightPadding = 10
    var chartHeight = height - topPadding - bottomPadding
    var chartWidth = width - leftPadding - rightPadding

    var max = Math.max.apply(null, points)
    var min = Math.min.apply(null, points)
    var safeRange = max === min ? 1 : max - min

    ctx.clearRect(0, 0, width, height)

    ctx.setStrokeStyle('rgba(45, 91, 39, 0.15)')
    ctx.setLineWidth(1)
    for (var i = 0; i <= 3; i++) {
      var y = topPadding + (chartHeight / 3) * i
      ctx.beginPath()
      ctx.moveTo(leftPadding, y)
      ctx.lineTo(width - rightPadding, y)
      ctx.stroke()
    }

    var stepX = chartWidth / (points.length - 1)
    var mapped = points.map(function(value, index) {
      var x = leftPadding + stepX * index
      var y = topPadding + (max - value) / safeRange * chartHeight
      return { x: x, y: y }
    })

    ctx.beginPath()
    ctx.moveTo(mapped[0].x, mapped[0].y)
    mapped.forEach(function(p) { ctx.lineTo(p.x, p.y) })
    ctx.lineTo(mapped[mapped.length - 1].x, height - bottomPadding)
    ctx.lineTo(mapped[0].x, height - bottomPadding)
    ctx.closePath()
    var gradient = ctx.createLinearGradient(0, topPadding, 0, height - bottomPadding)
    gradient.addColorStop(0, 'rgba(95, 190, 88, 0.24)')
    gradient.addColorStop(1, 'rgba(95, 190, 88, 0.02)')
    ctx.setFillStyle(gradient)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(mapped[0].x, mapped[0].y)
    mapped.forEach(function(p) { ctx.lineTo(p.x, p.y) })
    ctx.setStrokeStyle('#28A745')
    ctx.setLineWidth(4)
    ctx.setLineJoin('round')
    ctx.setLineCap('round')
    ctx.stroke()

    mapped.forEach(function(p, index) {
      if (index === mapped.length - 1 || index % 2 === 0) {
        ctx.beginPath()
        ctx.setFillStyle('#28A745')
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2)
        ctx.fill()
      }
    })

    ctx.draw()
  }
})
