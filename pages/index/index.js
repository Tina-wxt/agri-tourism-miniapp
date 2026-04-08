// pages/index/index.js
// 页面名称：首页（index）
// 页面定位：南溪农文旅资源核心展示入口，实现"一眼读懂南溪、一键直达服务"

const app = getApp()
const appData = require('../../utils/appData')
const DataService = require('../../utils/dataService')
const localNotes = require('../../utils/localNotes')
const amapService = require('../../utils/amapService')

Page({
  data: {
    // AI悬浮按钮显示状态
    showAIFloat: true,

    // 顶部栏滚动折叠与动画状态
    isNavCompact: false,
    navCompactThreshold: 120,
    navCompactFadeRange: 140,
    fullBarOpacity: 1,
    fullBarTranslateY: 0,
    miniBarOpacity: 0,
    miniBarBgOpacity: 0,

    // 顶部安全区与语言/天气
    statusBarHeight: 20,
    topBarFullHeight: 144,
    topBarMiniHeight: 88,
    miniRightOffsetPx: 0,
    miniCenterRightPx: 96,
    weatherText: '多云 22℃ 东风 2级',
    logoCloud: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/Frame 506.png',
    logoUrl: '',
    aiAvatarCloud: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_AI对话专用头像.png',
    aiAvatar: '',
    
    // 搜索关键词
    searchValue: '',
    
    // 功能图标展开/收起状态
    funcExpanded: false,
    displayFuncList: [], // 实际显示的功能列表
    moreIcon: "/images/gd.svg", // 更多图标
    collapseIcon: "/images/sq.svg", // 收起图标
    
    // 轮播图配置（将从云数据库加载）
    swiperList: [],
    swiperAutoplay: true,
    swiperInterval: 3000,
    swiperIndicatorColor: "rgba(255, 255, 255, 0.5)",
    swiperIndicatorActiveColor: "#3d9e40",
    
    // 功能入口矩阵
    funcList: [
      {
        icon: "/images/jsdl.svg",
        iconType: "image",
        text: "景点导览",
        color: "#3d9e40",
        link: "/pages/guide/guide?type=spot"
      },
      {
        icon: "/images/zsyd.svg",
        iconType: "image",
        text: "住宿预订",
        color: "#3d9e40",
        link: "/pages/hotel-list/hotel-list"
      },
      {
        icon: "/images/sc.svg",
        iconType: "image",
        text: "种草",
        color: "#3d9e40",
        action: "community"
      },
      {
        icon: "/images/农产品.png",
        iconType: "image",
        text: "游戏",
        color: "#3d9e40",
        link: "/pages/planting-game/planting-game"
      },
      {
        icon: "/images/ARhd.svg",
        iconType: "image",
        text: "AR互动",
        color: "#3d9e40",
        action: "ar"
      }
    ],

    // 首页功能入口（单行）
    quickEntryList: [
      { text: "住宿预订", icon: "hotel-o", bgClass: "qbg-green", iconColor: "#2E7D32", textColor: "#2E7D32", action: "hotel" },
      { text: "AR互动", icon: "eye-o", bgClass: "qbg-purple", iconColor: "#5E35B1", textColor: "#5E35B1", action: "ar" },
      { text: "农产商城", icon: "shop-o", bgClass: "qbg-pink", iconColor: "#C62828", textColor: "#C62828", action: "mall" },
      { text: "趣味小游戏", icon: "play-circle-o", bgClass: "qbg-orange", iconColor: "#F9A825", textColor: "#E65100", action: "game" }
    ],

    // 导览分镇直达（首页快捷跳转到导览地图指定镇）
    guideTownList: [
      { name: "赤岗镇", action: "guideTown" },
      { name: "大坝镇", action: "guideTown" },
      { name: "洪阳镇", action: "guideTown" },
      { name: "南溪镇", action: "guideTown" },
      { name: "广太镇", action: "guideTown" },
      { name: "麒麟镇", action: "guideTown" },
      { name: "南径镇", action: "guideTown" },
      { name: "占陇镇", action: "guideTown" },
      { name: "军埠镇", action: "guideTown" },
      { name: "下架山镇", action: "guideTown" },
      { name: "高埔镇", action: "guideTown" },
      { name: "云落镇", action: "guideTown" },
      { name: "大坪镇", action: "guideTown" },
      { name: "船埔镇", action: "guideTown" },
      { name: "梅林镇", action: "guideTown" },
      { name: "里湖镇", action: "guideTown" },
      { name: "梅塘镇", action: "guideTown" },
      { name: "普侨镇", action: "guideTown" }
    ],
    guideTownRows: [[], []],
    townCardBg: '',
    townImageMap: {
      '赤岗镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/赤岗镇.png',
      '大坝镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/大坝镇.png',
      '洪阳镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/洪阳镇.png',
      '南溪镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/南溪镇.png',
      '广太镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/广太镇.png',
      '麒麟镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/麒麟镇.png',
      '南径镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/南径镇.png',
      '占陇镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/占陇镇.png',
      '军埠镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/军埠镇.png',
      '下架山镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/下架山镇.png',
      '高埔镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/高埔镇.png',
      '云落镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/云落镇.png',
      '大坪镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/大坪镇.png',
      '船埔镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/船埔镇.png',
      '梅林镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/梅林镇.png',
      '里湖镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/里湖镇.png',
      '梅塘镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/梅塘镇.png',
      '普侨镇': 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/导览切图/18个镇/普侨镇.png'
    },

    // 热门推荐：2×2 分页横向滑动（数据来自本地合并 + 默认笔记）
    hotRecommendPages: [],
    showPublishModal: false,
    
    // 数据加载状态
    loading: true,
    
    // 近期活动数据（将从云数据库加载）
    activityList: [],

    // 农场体验套餐推荐（来自智慧农场活动，可转真实套餐）
    farmExperienceList: [],

    // 景点推荐（将从云数据库加载）
    scenicRecommend: [],
    
    // 当季农产推荐（将从云数据库加载）
    goodsRecommend: [],

    // 农场体验套餐兜底数据（可补充真实字段后接入后台）
    farmExperienceFallback: [
      {
        id: 'a1',
        title: '智慧温室讲解',
        time: '周六 10:00',
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif',
        farmId: 'f1',
        farmName: '南溪智慧一号农场',
        price: 39,
        duration: '约60分钟',
        tag: '讲解',
        link: '/pages/activity-detail/activity-detail?id=201'
      },
      {
        id: 'a2',
        title: '亲子采摘体验',
        time: '周日 09:30',
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1464226184884-fa280b87c399.avif',
        farmId: 'f1',
        farmName: '南溪智慧一号农场',
        price: 68,
        duration: '约90分钟',
        tag: '亲子',
        link: '/pages/activity-detail/activity-detail?id=202'
      },
      {
        id: 'a3',
        title: '生态堆肥课堂',
        time: '周六 14:00',
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif',
        farmId: 'f2',
        farmName: '云岭生态示范农场',
        price: 49,
        duration: '约60分钟',
        tag: '研学',
        link: '/pages/activity-detail/activity-detail?id=203'
      },
      {
        id: 'a4',
        title: '农耕研学营',
        time: '周日 15:30',
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1464226184884-fa280b87c399.avif',
        farmId: 'f2',
        farmName: '云岭生态示范农场',
        price: 98,
        duration: '约120分钟',
        tag: '研学',
        link: '/pages/activity-detail/activity-detail?id=204'
      },
      {
        id: 'a5',
        title: '果蔬采后分级体验',
        time: '周五 16:00',
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/导览/智慧农场/智慧农场/photo-1589923188900-85dae523342b.avif',
        farmId: 'f3',
        farmName: '普宁智控果蔬农场',
        price: 58,
        duration: '约75分钟',
        tag: '体验',
        link: '/pages/activity-detail/activity-detail?id=205'
      }
    ]
  },
  
  // 页面加载时执行
  onLoad(options) {
    console.log('首页加载')
    this.initTopBarMetrics()
    this.resolveTopBarImages()
    this.fetchPuningWeather()
    // 初始化显示的功能列表（默认显示前5个）
    this.updateDisplayFuncList()
    // 加载首页数据
    this.loadHomeData()
    this.refreshCommunityHotList()
    this.buildGuideTownRows()
  },

  onShow() {
    this.refreshCommunityHotList()
  },

  onPageScroll(e) {
    const scrollTop = e.scrollTop || 0
    const { navCompactThreshold, navCompactFadeRange } = this.data

    const fadeStart = Math.max(navCompactThreshold - navCompactFadeRange, 0)
    const fadeProgress = Math.min(Math.max((scrollTop - fadeStart) / navCompactFadeRange, 0), 1)

    const fullBarOpacity = 1 - fadeProgress
    const fullBarTranslateY = -fadeProgress * 10
    const miniBarOpacity = Math.min(Math.max(fadeProgress * 1.1, 0), 1)
    const miniBarBgOpacity = Math.min(0.35 + fadeProgress * 0.65, 1)
    const isNavCompact = scrollTop >= navCompactThreshold

    // 减少高频滚动 setData 导致的重复渲染与 wx:key 告警刷屏
    if (this._lastScrollSync && Math.abs(scrollTop - this._lastScrollSync) < 3) {
      return
    }
    this._lastScrollSync = scrollTop

    this.setData({
      fullBarOpacity,
      fullBarTranslateY,
      miniBarOpacity,
      miniBarBgOpacity,
      isNavCompact
    })
  },

  openAiAssistant() {
    wx.navigateTo({
      url: '/pages/ai-assistant/ai-assistant'
    })
  },


  initTopBarMetrics() {
    try {
      const deviceInfo = wx.getDeviceInfo ? wx.getDeviceInfo() : null
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : null
      const menuRect = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null

      const statusBarHeight = (windowInfo && windowInfo.statusBarHeight) || (deviceInfo && deviceInfo.statusBarHeight) || 20

      let topBarFullHeight = statusBarHeight + 96
      let topBarMiniHeight = statusBarHeight + 62

      if (menuRect && menuRect.height) {
        const verticalGap = Math.max(menuRect.top - statusBarHeight, 4) * 2
        topBarFullHeight = statusBarHeight + menuRect.height + verticalGap + 30
        topBarMiniHeight = statusBarHeight + menuRect.height + verticalGap + 8
      }

      let miniRightOffsetPx = 0
      let miniCenterRightPx = 160
      if (menuRect && menuRect.width) {
        miniRightOffsetPx = Math.max((windowInfo ? windowInfo.windowWidth : 375) - menuRect.left + 20, 0)
        miniCenterRightPx = Math.max(menuRect.width + 20, 60)
      }

      this.setData({
        statusBarHeight,
        topBarFullHeight,
        topBarMiniHeight,
        miniRightOffsetPx,
        miniCenterRightPx
      })
    } catch (error) {
      console.warn('读取顶部安全区信息失败，使用默认值', error)
    }
  },

  resolveTopBarImages() {
    const fileList = []
    if (this.data.logoCloud) fileList.push(this.data.logoCloud)
    if (this.data.aiAvatarCloud) fileList.push(this.data.aiAvatarCloud)
    if (!fileList.length || !wx.cloud) return

    wx.cloud.getTempFileURL({
      fileList,
      success: (res) => {
        const fileMap = {}
        ;(res.fileList || []).forEach((file) => {
          if (file && file.status === 0 && file.tempFileURL) {
            fileMap[file.fileID] = file.tempFileURL
          }
        })
        this.setData({
          logoUrl: fileMap[this.data.logoCloud] || '',
          aiAvatar: fileMap[this.data.aiAvatarCloud] || ''
        })
      },
      fail: () => {
        this.setData({ logoUrl: '', aiAvatar: '' })
      }
    })
  },

  async fetchPuningWeather() {
    try {
      const res = await amapService.request('/weather/weatherInfo', {
        city: '445281',
        extensions: 'base'
      })

      const live = res.lives && res.lives[0]
      if (!live) return

      const weatherText = `${live.weather} ${live.temperature}℃ ${live.winddirection}风 ${live.windpower}级`
      this.setData({ weatherText })
    } catch (error) {
      console.warn('天气获取失败，展示默认天气文案', error)
    }
  },

  /** 首页热门推荐：合并用户发布 + 默认笔记，并解析云图 */
  refreshCommunityHotList() {
    const list = localNotes.getHomeHotList()
    const cloudPaths = []
    list.forEach((item) => {
      if (item.image && item.image.startsWith('cloud://')) {
        cloudPaths.push(item.image)
      }
    })
    if (cloudPaths.length === 0) {
      this.setData({
        hotRecommendPages: this.buildHotPages(list)
      })
      return
    }
    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const urlMap = {}
        res.fileList.forEach((file) => {
          if (file.status === 0 && file.tempFileURL) {
            urlMap[file.fileID] = file.tempFileURL
          }
        })
        const resolved = list.map((item) => ({
          ...item,
          image: urlMap[item.image] || item.image
        }))
        this.setData({
          hotRecommendPages: this.buildHotPages(resolved)
        })
      },
      fail: () => {
        this.setData({
          hotRecommendPages: this.buildHotPages(list)
        })
      }
    })
  },

  buildHotPages(list) {
    const pages = []
    for (let i = 0; i < list.length; i += 4) {
      pages.push(list.slice(i, i + 4))
    }
    return pages.length ? pages : [[]]
  },

  buildGuideTownRows() {
    const towns = this.data.guideTownList || []
    const row1 = []
    const row2 = []

    towns.forEach((town, index) => {
      if (index % 2 === 0) {
        row1.push(town)
      } else {
        row2.push(town)
      }
    })

    this.setData({ guideTownRows: [row1, row2] })
  },

  buildFarmExperienceList() {
    return (this.data.farmExperienceFallback || []).map(item => ({
      ...item,
      displayPrice: typeof item.price === 'number' ? `¥${item.price}` : (item.price || '到场咨询')
    }))
  },

  openFarmExperience(e) {
    const item = e.currentTarget.dataset.item || {}
    if (item.link) {
      wx.navigateTo({ url: item.link })
      return
    }

    wx.switchTab({
      url: '/pages/traceability/traceability'
    })
  },

  openScenicDetail(e) {
    const { id, link } = e.currentTarget.dataset
    if (link) {
      wx.navigateTo({ url: link })
      return
    }
    if (id) {
      wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${id}` })
      return
    }
    wx.switchTab({ url: '/pages/guide/guide' })
  },

  // 加载首页数据
  async loadHomeData() {
    try {
      this.setData({ loading: true })
      
      // 并行加载所有数据
      const [bannersResult, activitiesResult, scenicResult, productsResult] = await Promise.all([
        DataService.getBanners(),
        DataService.getActivities({ limit: 4 }),
        DataService.getScenic({ limit: 6 }),
        DataService.getProducts({ limit: 4 })
      ])
      
      console.log('首页数据加载成功:', {
        banners: bannersResult.data.length,
        activities: activitiesResult.data.length,
        scenic: scenicResult.data.length,
        products: productsResult.data.length
      })
      
      // 更新数据
      this.setData({
        swiperList: bannersResult.data || [],
        activityList: activitiesResult.data || [],
        scenicRecommend: scenicResult.data || [],
        farmExperienceList: this.buildFarmExperienceList(),
        goodsRecommend: productsResult.data || [],
        loading: false
      })
      
      // 转换云存储图片路径
      this.convertCloudImages()
      
    } catch (error) {
      console.error('加载首页数据失败:', error)
      
      // 降级：使用本地数据
      console.log('降级使用本地 appData')
      this.setData({
        swiperList: [
          { 
            id: 1, 
            url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/乡村振兴.jpg", 
            link: "/pages/spot-detail/spot-detail?id=1",
            title: "农文旅",
            desc: "探索南溪乡村振兴新风貌"
          },
          { 
            id: 2, 
            url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/农产品(1).jpg", 
            link: "/pages/spot-detail/spot-detail?id=2",
            title: "农产品商城",
            desc: "新鲜农产品，产地直供"
          },
          { 
            id: 3, 
            url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/南溪导览地图_8K.jpg", 
            link: "/pages/product-detail/product-detail?id=3",
            title: "南溪导览地图",
            desc: "点击查看完整导览地图"
          },
          { 
            id: 4, 
            url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/旅游_图片清晰化 (1).png", 
            link: "/pages/spot-detail/spot-detail?id=4",
            title: "南溪水乡全景",
            desc: "领略水乡独特魅力"
          }
        ],
        activityList: appData.activities || [],
        scenicRecommend: (appData.scenic || []).slice(0, 6),
        farmExperienceList: this.buildFarmExperienceList(),
        goodsRecommend: appData.products.slice(0, 4) || [],
        loading: false
      })
      
      // 转换云存储图片路径
      this.convertCloudImages()
      
      wx.showToast({
        title: '使用本地数据',
        icon: 'none',
        duration: 2000
      })
    }
  },

  // 转换云存储图片路径为临时URL
  convertCloudImages() {
    // 收集所有云存储路径
    const cloudPaths = []

    // 收集轮播图的云存储路径
    this.data.swiperList.forEach(item => {
      if (item.url && item.url.startsWith('cloud://')) {
        cloudPaths.push(item.url)
      }
    })

    // 收集活动图片的云存储路径
    this.data.activityList.forEach(item => {
      if (item.img && item.img.startsWith('cloud://')) {
        cloudPaths.push(item.img)
      }
    })

    // 收集商品图片的云存储路径
    this.data.goodsRecommend.forEach(item => {
      if (item.img && item.img.startsWith('cloud://')) {
        cloudPaths.push(item.img)
      }
    })

    // 收集景点推荐图片
    this.data.scenicRecommend.forEach(item => {
      const img = item.img || item.image
      if (img && img.startsWith('cloud://')) {
        cloudPaths.push(img)
      }
    })

    // 收集农场体验套餐图片
    this.data.farmExperienceList.forEach(item => {
      if (item.image && item.image.startsWith('cloud://')) {
        cloudPaths.push(item.image)
      }
    })

    if (cloudPaths.length === 0) return

    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: res => {
        // 创建映射
        const urlMap = {}
        res.fileList.forEach(file => {
          if (file.status === 0 && file.tempFileURL) {
            urlMap[file.fileID] = file.tempFileURL
          }
        })

        // 更新轮播图
        const swiperList = this.data.swiperList.map(item => {
          if (urlMap[item.url]) {
            return { ...item, url: urlMap[item.url] }
          }
          return item
        })

        // 更新活动图片
        const activityList = this.data.activityList.map(item => {
          if (urlMap[item.img]) {
            return { ...item, img: urlMap[item.img] }
          }
          return item
        })

        // 更新景点图片
        const spotRecommend = this.data.spotRecommend.map(item => {
          const imgKey = item.image || item.img
          if (urlMap[imgKey]) {
            return { ...item, image: urlMap[imgKey], img: urlMap[imgKey] }
          }
          return item
        })

        // 更新商品图片
        const goodsRecommend = this.data.goodsRecommend.map(item => {
          if (urlMap[item.img]) {
            return { ...item, img: urlMap[item.img] }
          }
          return item
        })

        // 更新景点推荐图片
        const scenicRecommend = this.data.scenicRecommend.map(item => {
          const imgKey = item.img || item.image
          if (imgKey && urlMap[imgKey]) {
            return { ...item, img: urlMap[imgKey], image: urlMap[imgKey] }
          }
          return item
        })

        // 更新农场体验套餐图片
        const farmExperienceList = this.data.farmExperienceList.map(item => {
          if (item.image && urlMap[item.image]) {
            return { ...item, image: urlMap[item.image] }
          }
          return item
        })

        this.setData({ swiperList, activityList, goodsRecommend, scenicRecommend, farmExperienceList })
      }
    })
  },

  // 轮播图点击
  swiperClick(e) {
    const { link, id, url } = e.currentTarget.dataset
    if (link) {
      this.navigateByBannerLink(link)
      return
    }

    if (id === 3 && url) {
      wx.previewImage({
        urls: [url]
      })
    }
  },

  // 按 banner 配置的链接类型智能跳转
  navigateByBannerLink(link) {
    if (!link || typeof link !== 'string') return

    const rawLink = link.trim()
    const normalizedLink = rawLink.startsWith('/') ? rawLink : `/${rawLink}`
    const normalizedNoSlash = normalizedLink.replace(/^\//, '').split('?')[0]

    const tabPages = [
      'pages/index/index',
      'pages/trip/trip',
      'pages/guide/guide',
      'pages/traceability/traceability',
      'pages/user/user'
    ]

    if (tabPages.includes(normalizedNoSlash)) {
      wx.switchTab({
        url: `/${normalizedNoSlash}`,
        fail: () => {
          wx.showToast({
            title: 'Tab页面跳转失败',
            icon: 'none'
          })
        }
      })
      return
    }

    wx.navigateTo({
      url: normalizedLink,
      fail: () => {
        wx.showToast({
          title: '页面暂不可用',
          icon: 'none'
        })
      }
    })
  },

  // 搜索框点击
  onSearchClick() {
    const keyword = String(this.data.searchValue || '').trim()
    const url = keyword
      ? `/pages/global-search/global-search?keyword=${encodeURIComponent(keyword)}`
      : '/pages/global-search/global-search'
    wx.navigateTo({ url })
  },

  // 点击左侧Logo回到页面顶部
  goHomeTop() {
    wx.pageScrollTo({
      scrollTop: 0,
      duration: 300
    })
  },



  // 功能入口点击
  funcClick(e) {
    const { link, action } = e.currentTarget.dataset
    if (link) {
      wx.navigateTo({ url: link })
      return
    }

    if (action === 'navigation') {
      this.openNavigation()
      return
    }

    if (action === 'ar') {
      wx.navigateTo({ url: '/pages/ar-view/ar-view' })
      return
    }

    if (action === 'community') {
      this.scrollToCommunity()
      return
    }
  },

  // 新闻资讯更多
  openNewsMore() {
    wx.showActionSheet({
      itemList: ['我有计划（先选已加入计划）', '帮我规划（直接偏好规划）'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.navigateTo({
            url: '/pages/tour-planner/tour-planner?mode=customize&from=index&startPage=0',
            fail: () => {
              wx.redirectTo({
                url: '/pages/tour-planner/tour-planner?mode=customize&from=index&startPage=0',
                fail: () => wx.showToast({ title: '页面打开失败', icon: 'none' })
              })
            }
          })
        } else if (res.tapIndex === 1) {
          wx.navigateTo({
            url: '/pages/tour-planner/tour-planner?mode=customize&from=index&startPage=1&entryMode=directPref',
            fail: () => {
              wx.redirectTo({
                url: '/pages/tour-planner/tour-planner?mode=customize&from=index&startPage=1&entryMode=directPref',
                fail: () => wx.showToast({ title: '页面打开失败', icon: 'none' })
              })
            }
          })
        }
      }
    })
  },

  // 查看全部活动
  goToAllActivities() {
    app.globalData.navigationParams = { type: 'activity' }
    wx.switchTab({
      url: '/pages/guide/guide'
    })
  },

  // 查看全部农产品
  goToAllProducts() {
    wx.navigateTo({
      url: '/pages/category/category'
    })
  },

  // 四大入口点击
  quickEntryClick(e) {
    const { link, action, town } = e.currentTarget.dataset
    if (link) {
      wx.navigateTo({ url: link })
      return
    }

    if (action === 'trip') {
      wx.switchTab({ url: '/pages/trip/trip' })
      return
    }

    if (action === 'guide') {
      const type = e.currentTarget.dataset.type
      app.globalData.navigationParams = { type: type || 'spot' }
      wx.switchTab({ url: '/pages/guide/guide' })
      return
    }

    if (action === 'guideTown') {
      app.globalData.navigationParams = { type: 'map', town: town || '' }
      wx.switchTab({ url: '/pages/guide/guide' })
      return
    }

    if (action === 'farm') {
      wx.switchTab({ url: '/pages/traceability/traceability' })
      return
    }

    if (action === 'activity') {
      wx.navigateTo({ url: '/pages/guide/guide?type=activity' })
      return
    }

    if (action === 'hotel') {
      wx.navigateTo({ url: '/pages/hotel-list/hotel-list' })
      return
    }

    if (action === 'game') {
      wx.navigateTo({ url: '/pages/planting-game/planting-game' })
      return
    }

    if (action === 'knowledge') {
      wx.navigateTo({ url: '/pages/culture-knowledge/culture-knowledge' })
      return
    }

    if (action === 'mall') {
      wx.navigateTo({ url: '/pages/category/category' })
      return
    }

    if (action === 'ar') {
      wx.navigateTo({ url: '/pages/ar-view/ar-view' })
      return
    }
  },

  scrollToCommunity() {
    wx.pageScrollTo({
      selector: '#community-section',
      duration: 300
    })
  },

  openPublishPost() {
    this.setData({ showPublishModal: true })
  },

  onPublishModalClose() {
    this.setData({ showPublishModal: false })
  },

  onPublishNoteSuccess() {
    this.setData({ showPublishModal: false })
    this.refreshCommunityHotList()
  },

  openCommunityPost(e) {
    const { id } = e.currentTarget.dataset
    if (!id) return
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${id}`
    })
  },

  // 动态资讯点击
  activityClick(e) {
    const { link } = e.currentTarget.dataset
    wx.navigateTo({
      url: link,
      fail: () => {
        wx.showToast({
          title: '活动详情开发中',
          icon: 'none'
        })
      }
    })
  },

  // 商品卡片点击
  goodsClick(e) {
    const { link } = e.currentTarget.dataset
    wx.navigateTo({
      url: link,
      fail: () => {
        wx.showToast({
          title: '商品详情开发中',
          icon: 'none'
        })
      }
    })
  },

  // 切换功能图标展开/收起
  toggleFuncExpand() {
    const newExpanded = !this.data.funcExpanded
    this.setData({
      funcExpanded: newExpanded
    })
    this.updateDisplayFuncList()
  },

  // 更新显示的功能列表（已改为滑动，显示全部功能）
  updateDisplayFuncList() {
    // 横向滑动显示所有功能，不需要限制数量
    // 此函数保留用于兼容性，实际不再需要
  },

  // 扫码功能
  openScan() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res.result)
        this.handleScanResult(res.result)
      },
      fail: (err) => {
        console.error('扫码失败:', err)
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        })
      }
    })
  },

  // 处理扫码结果
  handleScanResult(code) {
    console.log('处理二维码:', code)
    
    // 解析二维码类型
    if (code.startsWith('SPOT_')) {
      // 景点二维码
      const spotId = code.split('_')[1]
      wx.navigateTo({ 
        url: `/pages/spot-detail/spot-detail?id=${spotId}` 
      })
    } else if (code.startsWith('CHECKIN_')) {
      // 打卡二维码
      this.handleCheckin(code)
    } else if (code.startsWith('ACTIVITY_')) {
      // 活动签到
      const activityId = code.split('_')[1]
      this.handleActivitySignIn(activityId)
    } else if (code.startsWith('PRODUCT_')) {
      // 农产品溯源
      const productCode = code.split('_')[1]
      wx.navigateTo({ 
        url: `/pages/traceability/traceability?code=${productCode}` 
      })
    } else {
      // 未识别的二维码
      wx.showModal({
        title: '提示',
        content: '无法识别的二维码类型',
        showCancel: false
      })
    }
  },

  // 打卡处理
  async handleCheckin(qrcode) {
    const pointId = qrcode.split('_')[1]
    
    // 打卡点配置
    const checkPoints = {
      'dagang': { name: '大港码头', lat: 23.1475, lng: 111.5631, points: 10 },
      'xiawei': { name: '下尾王村古村落', lat: 23.1580, lng: 111.5720, points: 10 },
      'guzhen': { name: '南溪古镇', lat: 23.1455, lng: 111.5612, points: 10 },
      'lanzhai': { name: '兰寨南江文化基地', lat: 23.1390, lng: 111.5550, points: 10 },
      'dawan': { name: '大湾古村', lat: 23.1520, lng: 111.5680, points: 10 },
      'hongshan': { name: '洪山洞自然保护区', lat: 23.1123, lng: 111.5234, points: 10 },
      'farm': { name: '生态农场', lat: 23.1400, lng: 111.5600, points: 10 },
      'temple': { name: '南岩古寺', lat: 23.1350, lng: 111.5500, points: 10 },
      'river': { name: '南江河畔', lat: 23.1420, lng: 111.5580, points: 10 },
      'museum': { name: '南溪文化馆', lat: 23.1460, lng: 111.5620, points: 10 }
    }
    
    const point = checkPoints[pointId]
    if (!point) {
      wx.showToast({ title: '无效的打卡点', icon: 'none' })
      return
    }
    
    // 获取用户位置
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        const latitude = res.latitude
        const longitude = res.longitude
        
        // 计算距离（简单计算）
        const distance = this.calculateDistance(latitude, longitude, point.lat, point.lng)
        
        if (distance > 0.5) {
          wx.showToast({
            title: '您离打卡点太远了',
            icon: 'none'
          })
          return
        }
        
        // 打卡成功
        this.submitCheckin(point)
      },
      fail: () => {
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        })
      }
    })
  },

  // 计算两点距离（公里）
  calculateDistance(lat1, lon1, lat2, lon2) {
    const radLat1 = lat1 * Math.PI / 180.0
    const radLat2 = lat2 * Math.PI / 180.0
    const a = radLat1 - radLat2
    const b = lon1 * Math.PI / 180.0 - lon2 * Math.PI / 180.0
    const s = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin(a / 2), 2) + Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(b / 2), 2)))
    return s * 6378.137
  },

  // 提交打卡
  async submitCheckin(point) {
    try {
      const db = wx.cloud.database()
      const result = await db.collection('checkins').add({
        data: {
          pointId: point.id,
          pointName: point.name,
          points: point.points,
          createTime: new Date()
        }
      })
      
      wx.showToast({
        title: `打卡成功 +${point.points}积分`,
        icon: 'success'
      })
      
      // 更新用户积分
      this.updateUserPoints(point.points)
    } catch (error) {
      console.error('打卡失败:', error)
      wx.showToast({
        title: '打卡失败',
        icon: 'none'
      })
    }
  },

  // 更新用户积分
  async updateUserPoints(points) {
    try {
      const db = wx.cloud.database()
      const userInfo = wx.getStorageSync('userInfo')
      if (!userInfo || !userInfo._id) {
        return
      }
      
      await db.collection('userProfiles').doc(userInfo._id).update({
        data: {
          points: db.command.inc(points)
        }
      })
    } catch (error) {
      console.error('更新用户积分失败:', error)
    }
  },

  // 活动签到
  async handleActivitySignIn(activityId) {
    wx.showToast({
      title: '活动签到功能开发中',
      icon: 'none'
    })
  },

  // 打开导航（使用微信地图）
  openNavigation() {
    wx.openLocation({
      latitude: 23.298,
      longitude: 116.093,
      name: '南溪水乡',
      address: '广东省普宁市南溪镇'
    })
  }
})
