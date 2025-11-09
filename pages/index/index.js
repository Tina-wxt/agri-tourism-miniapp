// pages/index/index.js
// 页面名称：首页（index）
// 页面定位：南溪农文旅资源核心展示入口，实现"一眼读懂南溪、一键直达服务"

const app = getApp()

Page({
  data: {
    // AI悬浮按钮显示状态
    showAIFloat: true,
    
    // 搜索关键词
    searchValue: '',
    
    // 功能图标展开/收起状态
    funcExpanded: false,
    displayFuncList: [], // 实际显示的功能列表
    moreIcon: "/images/gd.svg", // 更多图标
    collapseIcon: "/images/sq.svg", // 收起图标
    
    // 轮播图配置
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
        url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/南溪导览地图.jpg", 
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
      },
      { 
        id: 5, 
        url: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/lbt/2.png", 
        link: "/pages/activity-detail/activity-detail?id=5",
        title: "龙舟节盛况",
        desc: "体验传统节庆文化"
      }
    ],
    swiperAutoplay: true,
    swiperInterval: 3000,
    swiperIndicatorColor: "rgba(255, 255, 255, 0.5)",
    swiperIndicatorActiveColor: "#3d9e40",
    
    // 功能入口矩阵（8个）
    funcList: [
      { 
        icon: "/images/jsdl.svg",
        iconType: "image",
        text: "景点导览", 
        color: "#3d9e40",
        link: "/pages/guide/guide?type=spot" 
      },
      { 
        icon: "/images/hdrl.svg",
        iconType: "image",
        text: "活动日历", 
        color: "#3d9e40",
        link: "/pages/guide/guide?type=activity" 
      },
      { 
        icon: "/images/store.svg",
        iconType: "image",
        text: "农产商城", 
        color: "#3d9e40",
        link: "/pages/category/category" 
      },
      { 
        icon: "/images/zsyd.svg",
        iconType: "image",
        text: "住宿预订", 
        color: "#3d9e40",
        link: "/pages/hotel-list/hotel-list" 
      },
      { 
        icon: "/images/知识库.png",
        iconType: "image",
        text: "文化知识库", 
        color: "#3d9e40",
        link: "/pages/culture-knowledge/culture-knowledge"
      },
      { 
        icon: "/images/ARhd.svg",
        iconType: "image",
        text: "AR互动", 
        color: "#3d9e40",
        action: "ar"  // 使用action而不是link
      },
      { 
        icon: "/images/phb.svg",
        iconType: "image",
        text: "排行榜", 
        color: "#3d9e40",
        link: "/pages/leaderboard/leaderboard"
      },
      { 
        icon: "/images/yjdh.svg",
        iconType: "image",
        text: "一键导航", 
        color: "#3d9e40",
        action: "navigation"
      },
    ],
    
    // 近期活动数据（使用与导览页面相同的图片路径）
    activityList: [
      { 
        id: 1, 
        name: "中秋乌篷船巡游", 
        time: "9月15日", 
        place: "大港码头",
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lzj.png",
        link: "/pages/activity-detail/activity-detail?id=1" 
      },
      { 
        id: 2, 
        name: "红松茸采摘节", 
        time: "10月20日", 
        place: "登峰村基地",
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr.png",
        link: "/pages/activity-detail/activity-detail?id=2" 
      },
      { 
        id: 3, 
        name: "潮剧表演", 
        time: "每周六", 
        place: "南溪文化广场",
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png",
        link: "/pages/activity-detail/activity-detail?id=3" 
      },
      { 
        id: 4, 
        name: "龙舟竞渡", 
        time: "端午节", 
        place: "南溪水道",
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png",
        link: "/pages/activity-detail/activity-detail?id=4" 
      }
    ],
    
    // 必游景点推荐
    spotRecommend: [
      { 
        id: 1, 
        name: "南溪古镇", 
        desc: "南溪水乡", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png", 
        link: "/pages/spot-detail/spot-detail?id=1" 
      },
      { 
        id: 2, 
        name: "兰寨江南文化创意基地", 
        desc: "南江文脉・艺创新生地", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png", 
        link: "/pages/spot-detail/spot-detail?id=2" 
      },
      { 
        id: 3, 
        name: "大湾古村", 
        desc: "千年古村落", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png", 
        link: "/pages/spot-detail/spot-detail?id=3" 
      },
      { 
        id: 4, 
        name: "洪山洞自然保护区", 
        desc: "自然生态宝地", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png", 
        link: "/pages/spot-detail/spot-detail?id=4" 
      }
    ],
    
    // 当季农产推荐
    goodsRecommend: [
      { 
        id: 1, 
        name: "登峰村红松茸", 
        price: 39.9, 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", 
        link: "/pages/product-detail/product-detail?id=1" 
      },
      { 
        id: 2, 
        name: "水培樱桃番茄", 
        price: 29.9, 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png", 
        link: "/pages/product-detail/product-detail?id=2" 
      },
      { 
        id: 3, 
        name: "大陇淮山", 
        price: 19.9, 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg", 
        link: "/pages/product-detail/product-detail?id=3" 
      },
      { 
        id: 4, 
        name: "南溪土蜂蜜", 
        price: 68, 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/fm1.png", 
        link: "/pages/product-detail/product-detail?id=4" 
      }
    ]
  },
  
  // 页面加载时执行
  onLoad(options) {
    console.log('首页加载')
    // 初始化显示的功能列表（默认显示前5个）
    this.updateDisplayFuncList()
    // 转换云存储图片路径为临时URL
    this.convertCloudImages()
  },

  // 转换云存储图片路径为临时URL
  convertCloudImages() {
    // 收集所有云存储路径
    const cloudPaths = []
    
    // 轮播图路径
    this.data.swiperList.forEach(item => {
      if (item.url && item.url.startsWith('cloud://')) {
        cloudPaths.push(item.url)
      }
    })
    
    // 活动图片路径 - 不转换，直接使用 cloud:// 路径（与导览页面一致）
    // this.data.activityList.forEach(item => {
    //   if (item.img && item.img.startsWith('cloud://')) {
    //     cloudPaths.push(item.img)
    //   }
    // })
    
    // 景点推荐图片路径
    this.data.spotRecommend.forEach(item => {
      if (item.img && item.img.startsWith('cloud://')) {
        cloudPaths.push(item.img)
      }
    })
    
    // 商品推荐图片路径
    this.data.goodsRecommend.forEach(item => {
      if (item.img && item.img.startsWith('cloud://')) {
        cloudPaths.push(item.img)
      }
    })
    
    if (cloudPaths.length === 0) {
      return
    }
    
    // 获取临时文件URL
    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const urlMap = {}
        if (res.fileList && Array.isArray(res.fileList)) {
          res.fileList.forEach(file => {
            if (file.status === 0 && file.tempFileURL) {
              urlMap[file.fileID] = file.tempFileURL
            }
          })
        }
        
        // 更新轮播图路径
        const swiperList = this.data.swiperList.map(item => {
          if (item.url && item.url.startsWith('cloud://') && urlMap[item.url]) {
            return { ...item, url: urlMap[item.url] }
          }
          return item
        })
        
        // 更新活动图片路径
        const activityList = this.data.activityList.map(item => {
          if (item.img && item.img.startsWith('cloud://') && urlMap[item.img]) {
            return { ...item, img: urlMap[item.img] }
          }
          return item
        })
        
        // 更新景点推荐路径
        const spotRecommend = this.data.spotRecommend.map(item => {
          if (item.img && item.img.startsWith('cloud://') && urlMap[item.img]) {
            return { ...item, img: urlMap[item.img] }
          }
          return item
        })
        
        // 更新商品推荐路径
        const goodsRecommend = this.data.goodsRecommend.map(item => {
          if (item.img && item.img.startsWith('cloud://') && urlMap[item.img]) {
            return { ...item, img: urlMap[item.img] }
          }
          return item
        })
        
        // 更新数据
        this.setData({
          swiperList,
          activityList,
          spotRecommend,
          goodsRecommend
        })
      },
      fail: (err) => {
        console.error('转换云存储路径失败:', err)
      }
    })
  },

  onShow() {
    // 设置TabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    // 显示AI悬浮按钮
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },
  
  // 搜索事件
  onSearch() {
    const key = this.data.searchValue
    if (!key || key.trim() === '') {
      wx.showToast({
        title: '请输入搜索内容',
        icon: 'none'
      })
      return
    }
    wx.navigateTo({ 
      url: `/pages/global-search/global-search?keyword=${encodeURIComponent(key)}` 
    })
  },
  
  // 搜索框点击
  onSearchClick() {
    wx.navigateTo({ 
      url: '/pages/global-search/global-search' 
    })
  },
  
  // 搜索输入
  onSearchInput(e) {
      this.setData({
      searchValue: e.detail.value
    })
  },
  
  // 地图图标点击
  mapClick() {
    // 南溪的坐标（南溪镇中心位置）
    const nanxiLocation = {
      latitude: 23.1475,
      longitude: 111.5631,
      name: '南溪',
      address: '广东省云浮市郁南县南溪镇'
    }
    
    // 打开系统地图并定位到南溪
    wx.openLocation({
      latitude: nanxiLocation.latitude,
      longitude: nanxiLocation.longitude,
      name: nanxiLocation.name,
      address: nanxiLocation.address,
      scale: 15, // 地图缩放级别，范围3-28
      success: () => {
        console.log('打开地图成功')
      },
      fail: (err) => {
        console.error('打开地图失败:', err)
        wx.showToast({
          title: '无法打开地图',
          icon: 'none'
        })
      }
    })
  },
  
  // 轮播图点击
  swiperClick(e) {
    const { link, id, url } = e.currentTarget.dataset
    console.log('轮播图点击，id:', id, 'url:', url)
    // 第3张图片（id为3）跳转到全屏查看页面
    if (id === 3) {
      // 优先使用转换后的URL，如果没有则使用原始URL
      const currentItem = this.data.swiperList.find(item => item.id === 3)
      const imageUrl = currentItem?.url || url || ''
      console.log('准备跳转，图片URL:', imageUrl)
      const encodedUrl = encodeURIComponent(imageUrl)
      wx.navigateTo({
        url: `/pages/image-viewer/image-viewer?url=${encodedUrl}`
      })
      return
    }
    // 其他图片保持原有点击行为
    if (link) {
      wx.navigateTo({ url: link })
    }
  },
  
  // 功能入口点击
  funcClick(e) {
    const { link, action } = e.currentTarget.dataset
    
    if (action === 'scan') {
      // 扫码中心
      this.openScan()
    } else if (action === 'navigation') {
      // 一键导航到南溪游客服务中心
      wx.openLocation({
        latitude: 23.1475,
        longitude: 111.5631,
        name: '南溪游客服务中心',
        address: '广东省云浮市郁南县南溪镇',
        scale: 15
      })
    } else if (action === 'ar') {
      // AR互动功能
      wx.showModal({
        title: 'AR导览',
        content: 'AR增强现实功能正在开发中，敬请期待！\n\n未来您可以通过AR技术：\n• 扫描景点获取实时信息\n• 查看3D虚拟导游\n• 体验历史场景重现',
        showCancel: false,
        confirmText: '期待'
      })
    } else if (link) {
      // 提取基础路径和参数
      const [basePath, queryString] = link.split('?')
      
      // 判断是TabBar页面还是普通页面
      const tabBarPages = ['/pages/index/index', '/pages/guide/guide', '/pages/category/category', '/pages/user/user']
      
      if (tabBarPages.includes(basePath)) {
        // TabBar页面，通过全局数据传递参数
        if (queryString) {
          const params = {}
          queryString.split('&').forEach(param => {
            const [key, value] = param.split('=')
            if (key && value) {
              params[key] = decodeURIComponent(value)
            }
          })
          // 保存到全局数据，供目标页面使用
          const app = getApp()
          app.globalData.navigationParams = params
        }
        // 跳转到TabBar页面
        wx.switchTab({ 
          url: basePath
        })
      } else {
        wx.navigateTo({ 
          url: link,
          fail: () => {
            wx.showToast({
              title: '功能开发中',
              icon: 'none'
            })
          }
        })
      }
    }
  },
  
  // 活动卡片点击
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
  
  // 景点卡片点击
  spotClick(e) {
    const { link } = e.currentTarget.dataset
    wx.navigateTo({
      url: link,
      fail: () => {
        wx.showToast({
          title: '景点详情开发中',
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
    try {
      const location = await this.getLocation()
      const distance = this.calculateDistance(
        location.latitude, location.longitude, 
        point.lat, point.lng
      )
      
      // 验证距离（500米范围内）
      if (distance > 500) {
        wx.showModal({
          title: '打卡失败',
          content: `您距离打卡点${point.name}还有${Math.round(distance)}米，请到达打卡点附近再扫码`,
          showCancel: false
        })
        return
      }
      
      // 检查是否已打卡
      let checkInList = wx.getStorageSync('checkinList') || []
      if (checkInList.some(item => item.pointId === pointId)) {
        wx.showToast({ title: '该点已打卡过了', icon: 'none' })
        return
      }
      
      // 记录打卡
      const checkinRecord = {
        pointId: pointId,
        name: point.name,
        time: new Date().toISOString(),
        location: location,
        points: point.points,
        distance: Math.round(distance)
      }
      checkInList.push(checkinRecord)
      wx.setStorageSync('checkinList', checkInList)
      
      // 奖励积分
      const userInfo = wx.getStorageSync('userInfo') || {}
      const oldPoints = userInfo.points || 0
      userInfo.points = oldPoints + point.points
      wx.setStorageSync('userInfo', userInfo)
      
      // 记录积分变动历史
      let pointsHistory = wx.getStorageSync('pointsHistory') || []
      pointsHistory.unshift({
        type: 'checkin',
        points: `+${point.points}`,
        description: `打卡 ${point.name}`,
        time: new Date().toISOString(),
        balance: userInfo.points
      })
      // 只保留最近200条记录
      if (pointsHistory.length > 200) {
        pointsHistory = pointsHistory.slice(0, 200)
      }
      wx.setStorageSync('pointsHistory', pointsHistory)
      
      // 检查是否集齐所有打卡点
      const totalPoints = Object.keys(checkPoints).length
      const collected = checkInList.length
      
      if (collected === totalPoints) {
        // 集齐奖励
        this.rewardCheckinComplete()
      } else {
        wx.showModal({
          title: '✅ 打卡成功！',
          content: `${point.name}\n获得 ${point.points} 积分\n\n已打卡 ${collected}/${totalPoints}`,
          confirmText: '查看进度',
          cancelText: '继续游玩',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({ url: '/pages/checkin-progress/checkin-progress' })
            }
          }
        })
      }
    } catch (err) {
      console.error('获取位置失败:', err)
      wx.showModal({
        title: '无法获取位置',
        content: '请开启位置权限后再试',
        showCancel: false
      })
    }
  },

  // 获取用户位置
  getLocation() {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: resolve,
        fail: reject
      })
    })
  },

  // 计算两点距离（单位：米）
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000 // 地球半径（米）
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  },

  // 集齐打卡奖励
  rewardCheckinComplete() {
    // 发放完成奖励优惠券
    const completeCoupon = {
      id: `coupon_checkin_${Date.now()}`,
      name: '打卡全勤奖励券',
      type: 'discount',
      discount: 50,
      minAmount: 0,
      expireDate: this.getExpireDate(30),
      status: 'available',
      source: '打卡全勤',
      description: '集齐10个打卡点奖励'
    }
    
    let userCoupons = wx.getStorageSync('userCoupons') || []
    userCoupons.push(completeCoupon)
    wx.setStorageSync('userCoupons', userCoupons)
    
    // 记录优惠券获取历史
    let couponHistory = wx.getStorageSync('couponHistory') || []
    couponHistory.unshift({
      type: 'receive',
      couponId: completeCoupon.id,
      name: completeCoupon.name,
      value: `¥${completeCoupon.discount}`,
      time: new Date().toISOString(),
      source: '打卡全勤'
    })
    wx.setStorageSync('couponHistory', couponHistory)
    
    // 额外奖励100积分
    const userInfo = wx.getStorageSync('userInfo') || {}
    userInfo.points = (userInfo.points || 0) + 100
    wx.setStorageSync('userInfo', userInfo)
    
    // 记录积分奖励
    let pointsHistory = wx.getStorageSync('pointsHistory') || []
    pointsHistory.unshift({
      type: 'reward',
      points: '+100',
      description: '打卡全勤奖励',
      time: new Date().toISOString(),
      balance: userInfo.points
    })
    wx.setStorageSync('pointsHistory', pointsHistory)
    
    // 播放成功动画和震动反馈
    wx.vibrateShort()
    
    wx.showModal({
      title: '🎉 恭喜集齐所有打卡点！',
      content: '您已获得"水乡寻宝大师"称号\n奖励：50元农产品优惠券\n+100积分',
      confirmText: '立即使用',
      cancelText: '查看排行榜',
      success: (res) => {
        // 跳转到优惠券或排行榜页面
        let userCoupons = wx.getStorageSync('userCoupons') || []
        userCoupons.push({
          couponId: 'CHECKIN_REWARD_' + Date.now(),
          name: '寻宝大师奖励券',
          amount: 50,
          condition: 0,
          status: 'available',
          expireDate: this.getExpireDate(30),
          received: false
        })
        wx.setStorageSync('userCoupons', userCoupons)
        
        // 额外积分奖励
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          userInfo.points = (userInfo.points || 0) + 100
          wx.setStorageSync('userInfo', userInfo)
        }
        
        if (res.confirm) {
          wx.switchTab({ url: '/pages/category/category' })
    } else {
          wx.navigateTo({ url: '/pages/leaderboard/leaderboard' })
        }
      }
    })
  },

  // 获取过期日期
  getExpireDate(days) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return date.toISOString().split('T')[0]
  },

  // 活动签到
  handleActivitySignIn(activityId) {
    wx.showLoading({ title: '签到中...' })
    
    setTimeout(() => {
      wx.hideLoading()
      
      // 记录签到
      let signInList = wx.getStorageSync('activitySignIn') || []
      const signInRecord = {
        activityId: activityId,
        time: new Date().toLocaleString()
      }
      
      if (signInList.some(item => item.activityId === activityId)) {
        wx.showToast({ title: '您已签到过了', icon: 'none' })
        return
      }
      
      signInList.push(signInRecord)
      wx.setStorageSync('activitySignIn', signInList)
      
      // 奖励积分
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo) {
        userInfo.points = (userInfo.points || 0) + 5
        wx.setStorageSync('userInfo', userInfo)
      }
      
      wx.showModal({
        title: '✅ 签到成功！',
        content: '活动签到完成\n获得 5 积分',
        confirmText: '查看活动',
        cancelText: '继续签到',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ 
              url: `/pages/activity-detail/activity-detail?id=${activityId}` 
      })
    }
  }
})
    }, 500)
  }
});
