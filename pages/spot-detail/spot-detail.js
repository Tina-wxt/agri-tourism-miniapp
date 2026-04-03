// pages/spot-detail/spot-detail.js
// 景点详情页 - 完整版本
// 功能：景点详情、预约购票、用户评价、收藏、地图导航

const app = getApp()
const appData = require('../../utils/appData')
const DataService = require('../../utils/dataService')
const { XI_XIAOYOU_IMAGES } = require('../../utils/xiXiaoyouConfig')

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 景点ID
    spotId: '',
    
    // 景点详情
    spot: null,
    
    // 加载状态
    loading: true,
    
    // 当前图片索引
    currentImageIndex: 0,
    
    // 收藏状态
    isFavorite: false,
    
    // 预约状态
    hasBooked: false,
    bookedOrderId: '', // 已购票的订单ID
    
    // 打卡状态
    hasCheckedIn: false,
    
    // 预约弹窗
    showBookingModal: false,
    bookingDate: '',
    bookingTime: '',
    visitorCount: 1,
    visitorName: '',
    visitorPhone: '',
    minDate: new Date().getTime(),
    maxDate: new Date().getTime() + 30 * 24 * 60 * 60 * 1000,
    
    // 日期选择器
    showDatePopup: false,
    currentDate: new Date().getTime(),
    
    // 时间选择器
    showTimePopup: false,
    timeColumns: [
      { values: ['上午9点', '上午10点', '上午11点', '下午1点', '下午2点', '下午3点', '下午4点', '下午5点'] }
    ],
    
    // 评价相关
    reviews: [],
    reviewStats: {
      averageScore: 0,
      totalCount: 0
    },
    showReviewModal: false,
    userReview: {
      rating: 5,
      content: '',
      images: []
    },
    
    // 回复相关
    showReplyPopup: false,
    replyToId: '',
    replyToUserName: '',
    replyContent: '',
    
    // 360全景浏览
    showPanorama: false,
    panoramaImages: [],
    panoramaHotspots: [], // 全景热点标注
    currentPanoramaIndex: 0,
    
    // 推荐景点
    recommendSpots: [],
    // 推荐住宿
    recommendedHotels: [],
    // 行程计划状态
    inTripPlan: false
  },

  onLoad(options) {
    // 解析scene参数（扫码打卡）
    const scene = decodeURIComponent(options.scene || '')
    const rawId = options.id || ''
    let spotId = String(rawId).trim()

    if (spotId && spotId.indexOf('::') !== -1) {
      const parts = spotId.split('::')
      spotId = String(parts[0] || '').trim()
    }
    
    if (scene) {
      // 从scene中解析参数
      const params = {}
      scene.split('&').forEach(item => {
        const [key, value] = item.split('=')
        if (key && value) {
          params[key] = value
        }
      })
      
      // 获取景点ID
      if (params.spotId) {
        spotId = params.spotId
        
        // 自动打卡
        wx.showToast({
          title: '正在自动打卡...',
          icon: 'loading',
          duration: 1500
        })
        
        setTimeout(() => {
          this.autoCheckIn(spotId)
        }, 1500)
      }
    }
    
    if (spotId) {
      this.setData({ spotId: spotId })
      this.loadSpotDetail(spotId)
      this.loadReviews(spotId)
      this.checkFavoriteStatus(spotId)
      this.checkBookingStatus(spotId)
      this.checkCheckinStatus(spotId)
      this.checkTripPlanStatus(spotId)
    }
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 刷新预约和打卡状态
    const { spotId } = this.data
    if (spotId) {
      this.checkBookingStatus(spotId)
      this.checkCheckinStatus(spotId)
      this.checkTripPlanStatus(spotId)
    }
  },

  async checkTripPlanStatus(spotId) {
    try {
      const db = wx.cloud.database()
      const res = await db.collection('trip_plans')
        .where({
          spotId: String(spotId),
          status: db.command.in(['active', 'planned'])
        })
        .limit(1)
        .get()

      this.setData({ inTripPlan: !!(res.data && res.data.length) })
    } catch (e) {
      this.setData({ inTripPlan: false })
    }
  },

  async toggleTripPlan() {
    const { spotId, spot, inTripPlan } = this.data
    if (!spotId || !spot) {
      wx.showToast({ title: '景点信息未就绪', icon: 'none' })
      return
    }

    const db = wx.cloud.database()

    try {
      if (inTripPlan) {
        const res = await db.collection('trip_plans')
          .where({ spotId: String(spotId), status: db.command.in(['active', 'planned']) })
          .limit(1)
          .get()

        if (res.data && res.data.length > 0) {
          await db.collection('trip_plans').doc(res.data[0]._id).update({
            data: {
              status: 'cancelled',
              updatedAt: new Date()
            }
          })
        }

        this.setData({ inTripPlan: false })
        wx.showToast({ title: '已移出计划', icon: 'none' })
        return
      }

      const images = Array.isArray(spot.images) ? spot.images.filter(Boolean) : []
      const lat = Number(spot.lat || spot.latitude || 0)
      const lng = Number(spot.lng || spot.longitude || 0)
      const coverImg = images[0] || spot.img || spot.cover || ''
      await db.collection('trip_plans').add({
        data: {
          spotId: String(spotId),
          spotRefId: String(spot.id || spot._id || spotId),
          name: spot.name || '未命名景点',
          town: spot.town || '',
          category: spot.category || spot.type || '景点',
          address: spot.address || '',
          latitude: lat,
          longitude: lng,
          preciseLatitude: lat,
          preciseLongitude: lng,
          image: coverImg,
          images: coverImg ? [coverImg] : [],
          intro: spot.intro || spot.description || '',
          source: 'spot_detail',
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      })

      this.setData({ inTripPlan: true })
      wx.showToast({ title: '已加入计划', icon: 'success' })
    } catch (e) {
      console.error('更新行程计划失败:', e)
      wx.showToast({ title: '操作失败，请重试', icon: 'none' })
    }
  },

  // 加载景点详情
  async loadSpotDetail(id) {
    wx.showLoading({ title: '加载中...' })

    const rawId = String(id || '').trim()
    const idParts = rawId.split('::')
    const pureId = String(idParts[0] || '').trim()
    const pureName = idParts[1] ? decodeURIComponent(idParts[1]) : ''

    try {
      // 优先从云端 posts/scenic 获取（DataService 已做兼容）
      const res = await DataService.getScenicDetail(pureId)
      const spot = res.data || null

      if (spot) {
        const images = spot.images && spot.images.length > 0
          ? spot.images
          : (spot.img ? [spot.img] : [])

        wx.hideLoading()
        this.setData({
          spot: this.normalizeSpotForDetail({
            ...spot,
            images
          }),
          loading: false,
          bookingDate: this.formatDate(new Date()),
          panoramaImages: spot.panoramaImages || [],
          panoramaHotspots: spot.panoramaHotspots || []
        })

        this.loadRecommendSpots(id)
        this.loadRecommendedHotels()
        return
      }
    } catch (err) {
      console.error('加载云端景点失败，尝试按名称查询:', err)
    }

    if (pureName) {
      try {
        const db = wx.cloud.database()
        const byName = await db.collection('scenic').where({ name: pureName }).limit(1).get()
        const spotByName = byName && byName.data && byName.data[0] ? byName.data[0] : null
        if (spotByName) {
          const images = spotByName.images && spotByName.images.length > 0
            ? spotByName.images
            : (spotByName.img ? [spotByName.img] : [])
          wx.hideLoading()
          this.setData({
            spot: this.normalizeSpotForDetail({ ...spotByName, images }),
            loading: false,
            bookingDate: this.formatDate(new Date()),
            panoramaImages: spotByName.panoramaImages || [],
            panoramaHotspots: spotByName.panoramaHotspots || []
          })
          this.loadRecommendSpots(pureId || pureName)
          this.loadRecommendedHotels()
          return
        }
      } catch (e) {
        console.error('按名称查询景点失败:', e)
      }
    }

    // 兜底：本地appData
    const spotFromAppData = appData.scenic.find(item => String(item.id) === String(pureId || id) || String(item.name) === String(pureName))
    if (spotFromAppData) {
      const spot = {
        ...spotFromAppData,
        images: spotFromAppData.images && spotFromAppData.images.length > 0
          ? spotFromAppData.images
          : [spotFromAppData.img]
      }

      wx.hideLoading()
      this.setData({
        spot: this.normalizeSpotForDetail(spot),
        loading: false,
        bookingDate: this.formatDate(new Date()),
        panoramaImages: spot.panoramaImages || [],
        panoramaHotspots: spot.panoramaHotspots || []
      })

      this.loadRecommendSpots(id)
      this.loadRecommendedHotels()
      return
    }

    // 最后兜底默认数据
    const defaultSpot = this.getDefaultSpotData(String(pureId || id))
    if (defaultSpot) {
      wx.hideLoading()
      this.setData({
        spot: this.normalizeSpotForDetail(defaultSpot),
        loading: false,
        bookingDate: this.formatDate(new Date()),
        panoramaImages: defaultSpot.panoramaImages || [],
        panoramaHotspots: defaultSpot.panoramaHotspots || []
      })
      this.loadRecommendSpots(id)
      this.loadRecommendedHotels()
      return
    }

    wx.hideLoading()
    this.setData({ loading: false, spot: null })
    wx.showToast({
      title: '景点不存在',
      icon: 'none',
      duration: 2000
    })
  },
  
  normalizeSpotForDetail(spot = {}) {
    const images = Array.isArray(spot.images) && spot.images.length > 0
      ? spot.images
      : (spot.img ? [spot.img] : (spot.cover ? [spot.cover] : []))

    const category = spot.category || (spot.type ? String(spot.type).split(';').pop() : '景点')
    const description = spot.description || spot.desc || spot.intro || '暂无详细介绍'
    const phone = spot.phone || spot.tel || ''
    const openTime = spot.openTime || '以现场公告为准'

    return {
      ...spot,
      id: spot.id || spot._id,
      images,
      img: images[0] || spot.img || spot.cover || '',
      cover: images[0] || spot.cover || '',
      category,
      description,
      phone,
      openTime,
      lat: spot.lat || spot.latitude,
      lng: spot.lng || spot.longitude,
      highlights: Array.isArray(spot.highlights) && spot.highlights.length
        ? spot.highlights
        : [
            `位于${spot.town || '普宁市'}，交通可导航到达`,
            '在地人文与生态景观兼具，适合慢游拍照',
            '建议错峰出行，体验更佳'
          ],
      tips: Array.isArray(spot.tips) && spot.tips.length
        ? spot.tips
        : [
            '建议游览时间：1-2小时',
            '请遵守现场管理规定，文明参观',
            '出行前可先确认天气与开放安排'
          ],
      facilities: Array.isArray(spot.facilities) && spot.facilities.length
        ? spot.facilities
        : ['停车场', '公共卫生间', '步行游览']
    }
  },

  // 获取默认景点数据（用于新增景点，当数据库中没有数据时）
  getDefaultSpotData(id) {
    const defaultSpots = {
      '9': {
        id: '9',
        name: '大港码头',
        category: '码头',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头3.jpg'
        ],
        address: '广东省普宁市南溪镇大港码头',
        lat: 23.3015,
        lng: 116.0975,
        phone: '0766-7591234',
        openTime: '全天开放',
        description: '大港码头是南溪古镇重要的水运码头，连接水乡交通枢纽。这里曾是南溪水运的重要节点，见证了南溪水乡的繁荣发展。码头周边保留着传统的水乡建筑风貌，是体验南溪水运文化的重要场所。',
        highlights: ['水运文化', '传统建筑', '水乡风情'],
        tips: ['建议游览时间：30分钟', '可体验传统渡船', '注意安全，遵守码头秩序'],
        facilities: ['停车场', '卫生间'],
        checkIns: 420,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '10': {
        id: '10',
        name: '水上舞台',
        category: '文化场所',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台3.jpg'
        ],
        address: '广东省普宁市南溪镇水上舞台',
        lat: 23.2998,
        lng: 116.0955,
        phone: '0766-7591234',
        openTime: '全天开放',
        description: '水上舞台是南溪水乡特色文化表演场地，展现南溪民俗风情。舞台建在水面上，与周围的水乡环境完美融合，是欣赏传统戏曲、民俗表演的理想场所。',
        highlights: ['水乡特色', '文化表演', '民俗风情'],
        tips: ['建议游览时间：1小时', '可观看定期文化演出', '注意演出时间安排'],
        facilities: ['观众席', '卫生间'],
        checkIns: 380,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '11': {
        id: '11',
        name: '节庆广场',
        category: '广场',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场3.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场1.jpg'
        ],
        address: '广东省普宁市南溪镇节庆广场',
        lat: 23.3002,
        lng: 116.0988,
        phone: '0766-7591234',
        openTime: '全天开放',
        description: '节庆广场是南溪传统节庆活动举办地，体验浓郁地方文化。广场宽敞开阔，是南溪镇举办各类节庆活动、民俗庆典的重要场所，承载着南溪深厚的文化传统。',
        highlights: ['节庆活动', '文化庆典', '民俗体验'],
        tips: ['建议游览时间：1-2小时', '可参与节庆活动', '注意活动时间安排'],
        facilities: ['广场', '卫生间', '休息区'],
        checkIns: 560,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '13': {
        id: '13',
        name: '茶艺馆',
        category: '文化场所',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆3.jpg'
        ],
        address: '广东省普宁市南溪镇茶艺馆',
        lat: 23.2995,
        lng: 116.0978,
        phone: '0766-7591234',
        openTime: '9:00-21:00',
        description: '茶艺馆是品味南溪特色茶文化，体验传统茶艺表演的理想场所。这里不仅提供优质的茶叶，还有专业的茶艺师进行茶艺表演，让游客深入了解南溪的茶文化传统。',
        highlights: ['茶文化', '茶艺表演', '传统体验'],
        tips: ['建议游览时间：1小时', '可品茶体验', '注意茶艺表演时间'],
        facilities: ['茶室', '卫生间', '休息区'],
        checkIns: 280,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '14': {
        id: '14',
        name: '文艺夜市',
        category: '商业街',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市3.jpg'
        ],
        address: '广东省普宁市南溪镇文艺夜市',
        lat: 23.3010,
        lng: 116.0950,
        phone: '0766-7591234',
        openTime: '18:00-23:00',
        description: '文艺夜市是南溪水乡夜生活聚集地，品尝地道美食与手工艺品。夜市汇聚了南溪各种特色小吃、传统手工艺品，是体验南溪夜生活、感受水乡文化的重要场所。',
        highlights: ['夜市文化', '特色美食', '手工艺品'],
        tips: ['建议游览时间：2小时', '可品尝各种小吃', '注意营业时间'],
        facilities: ['餐饮', '购物', '卫生间'],
        checkIns: 680,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '15': {
        id: '15',
        name: '德溪园农庄',
        category: '农庄',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄3.jpg'
        ],
        address: '广东省普宁市南溪镇德溪园农庄',
        lat: 23.2985,
        lng: 116.0945,
        phone: '0766-7591234',
        openTime: '8:00-18:00',
        description: '德溪园农庄是体验田园生活，品尝新鲜农家菜，感受乡村慢生活的理想场所。农庄提供农家乐服务，游客可以体验农耕活动，品尝地道的农家菜，感受乡村的宁静与美好。',
        highlights: ['田园生活', '农家乐', '乡村体验'],
        tips: ['建议游览时间：半天', '可体验农耕活动', '可品尝农家菜'],
        facilities: ['餐饮', '住宿', '停车场', '卫生间'],
        checkIns: 350,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '18': {
        id: '18',
        name: '水上杉林',
        category: '自然景观',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林3.jpg'
        ],
        address: '广东省普宁市南溪镇水上杉林',
        lat: 23.2950,
        lng: 116.0980,
        phone: '0766-7591234',
        openTime: '全天开放',
        description: '水上杉林是水杉林生态景观，感受自然与人文的和谐之美。这里的水杉林与水面相映成趣，形成了独特的生态景观，是摄影、休闲、亲近自然的好去处。',
        highlights: ['生态景观', '水杉林', '自然风光'],
        tips: ['建议游览时间：1小时', '适合摄影', '注意保护环境'],
        facilities: ['步道', '休息区', '卫生间'],
        checkIns: 520,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      },
      '20': {
        id: '20',
        name: '双忠古庙',
        category: '古建筑',
        price: 0,
        originalPrice: 0,
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙3.jpg'
        ],
        address: '广东省普宁市南溪镇双忠古庙',
        lat: 23.2940,
        lng: 116.0990,
        phone: '0766-7591234',
        openTime: '8:00-18:00',
        description: '双忠古庙是历史悠久的古庙，承载南溪深厚的文化底蕴。古庙建筑精美，是南溪重要的历史文化遗产，见证了南溪的历史变迁，是了解南溪历史文化的重要场所。',
        highlights: ['古建筑', '历史文化', '宗教文化'],
        tips: ['建议游览时间：1小时', '注意文物保护', '尊重宗教文化'],
        facilities: ['停车场', '卫生间'],
        checkIns: 380,
        panoramaImages: [],
        panoramaHotspots: [],
        status: 'active'
      }
    }
    
    return defaultSpots[id] || null
  },

  // 加载推荐景点
  loadRecommendSpots(currentSpotId) {
    // 直接使用默认推荐列表，确保所有景点都有正确的图片
    // 这样可以避免数据库数据不完整导致的图片缺失问题
    this.setDefaultRecommendSpots(currentSpotId)
    
    // 可选：如果需要从数据库获取最新的打卡数据，可以异步更新
    const db = wx.cloud.database()
    db.collection('scenic')
      .where({
        status: 'active'
      })
      .orderBy('checkIns', 'desc')
      .limit(10)
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          // 更新推荐景点的打卡数据
          const currentSpots = this.data.recommendSpots || []
          const updatedSpots = currentSpots.map(spot => {
            const dbSpot = res.data.find(s => s.legacyId === Number(spot.id))
            if (dbSpot) {
              return {
                ...spot,
                checkIns: dbSpot.checkIns || spot.checkIns,
                // 确保图片始终使用默认数据中的图片
                img: this.getDefaultSpotData(String(spot.id))?.images?.[0] || spot.img
              }
            }
            return spot
          })
          
          // 按打卡人数重新排序
          updatedSpots.sort((a, b) => b.checkIns - a.checkIns)
          
          this.setData({
            recommendSpots: updatedSpots
          })
        }
      })
      .catch(err => {
        console.error('更新推荐景点数据失败:', err)
        // 忽略错误，使用默认数据即可
      })
  },
  
  // 获取默认推荐景点列表（辅助函数）
  getDefaultRecommendSpotsList(currentSpotId) {
    const allDefaultSpots = [
      { id: '1', name: '南溪古镇', desc: '岭南乌镇, 80公里水道环绕', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png', category: '古镇', checkIns: 1520 },
      { id: '2', name: '兰寨南江文化创意基地', desc: '南江文脉・艺创新生地', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png', category: '文创园', checkIns: 856 },
      { id: '3', name: '大湾古村', desc: '千年古村落', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png', category: '古村落', checkIns: 634 },
      { id: '4', name: '洪山洞自然保护区', desc: '自然生态宝地', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png', category: '自然景观', checkIns: 892 },
      { id: '9', name: '大港码头', desc: '南溪古镇重要的水运码头', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头1.jpg', category: '码头', checkIns: 420 },
      { id: '10', name: '水上舞台', desc: '南溪水乡特色文化表演场地', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台1.jpg', category: '文化场所', checkIns: 380 },
      { id: '11', name: '节庆广场', desc: '南溪传统节庆活动举办地', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场2.jpg', category: '广场', checkIns: 560 },
      { id: '13', name: '茶艺馆', desc: '品味南溪特色茶文化', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆1.jpg', category: '文化场所', checkIns: 280 },
      { id: '14', name: '文艺夜市', desc: '南溪水乡夜生活聚集地', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市1.jpg', category: '商业街', checkIns: 680 },
      { id: '15', name: '德溪园农庄', desc: '体验田园生活，品尝新鲜农家菜', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg', category: '农庄', checkIns: 350 },
      { id: '18', name: '水上杉林', desc: '水杉林生态景观', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg', category: '自然景观', checkIns: 520 },
      { id: '20', name: '双忠古庙', desc: '历史悠久的古庙', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙1.jpg', category: '古建筑', checkIns: 380 }
    ]
    
    return allDefaultSpots
      .filter(spot => spot.id !== String(currentSpotId))
      .sort((a, b) => b.checkIns - a.checkIns)
  },
  
  // 设置默认推荐景点（当数据库查询失败时使用）
  setDefaultRecommendSpots(currentSpotId) {
    const filteredSpots = this.getDefaultRecommendSpotsList(currentSpotId)
    
    this.setData({
      recommendSpots: filteredSpots.slice(0, 6)
    })
  },
  
  // 跳转到推荐景点详情
  navigateToRecommendSpot(e) {
    const { id } = e.currentTarget.dataset
    if (id) {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${id}`
      })
    }
  },

  // 加载评价
  loadReviews(spotId) {
    // 调用云数据库查询评价
    const db = wx.cloud.database()
    
    db.collection('reviews')
      .where({ spotId: spotId })
      .orderBy('createTime', 'desc')
      .limit(50)
      .get()
      .then(res => {
        let reviews = res.data || []
        
        // 兼容字段格式
        reviews = reviews.map(review => ({
          ...review,
          id: review.id || review._id,
          isLiked: false, // 默认未点赞
          replies: review.replies || []
        }))
        
        // 计算平均分
        const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 5), 0)
        const averageScore = reviews.length > 0 ? (totalRating / reviews.length).toFixed(1) : 0

        this.setData({
          reviews,
          reviewStats: {
            averageScore: parseFloat(averageScore),
            totalCount: reviews.length
          }
        })
      })
      .catch(err => {
        console.error('加载评价失败:', err)
        this.setData({
          reviews: [],
          reviewStats: {
            averageScore: 0,
            totalCount: 0
          }
        })
      })
  },

  // 检查收藏状态
  checkFavoriteStatus(spotId) {
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: {
        itemType: 'spot'
      }
    }).then(res => {
      if (res.result && res.result.success) {
        const isFavorite = res.result.data.some(item => item.itemId === spotId)
        this.setData({ isFavorite })
      }
    }).catch(err => {
      console.error('检查收藏状态失败:', err)
      // 降级到本地存储
      const favorites = wx.getStorageSync('favorites') || []
      const isFavorite = favorites.some(item => item.id === spotId && item.type === 'spot')
      this.setData({ isFavorite })
    })
  },

  // 检查预约状态
  checkBookingStatus(spotId) {
    // 从云数据库查询该景点的已支付订单
    const db = wx.cloud.database()
    db.collection('orders')
      .where({
        _openid: '{openid}',
        orderType: 'spot',
        targetId: String(spotId),
        status: db.command.in(['paid', 'completed'])
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          this.setData({ 
            hasBooked: true,
            bookedOrderId: res.data[0]._id
          })
        } else {
          this.setData({ 
            hasBooked: false,
            bookedOrderId: ''
          })
        }
      })
      .catch(err => {
        console.error('查询订单失败:', err)
      })
  },

  // 检查打卡状态
  checkCheckinStatus(spotId) {
    const checkinList = wx.getStorageSync('checkinList') || []
    const hasCheckedIn = checkinList.some(item => item.pointId === spotId)
    this.setData({ hasCheckedIn })
  },

  // 切换收藏
  toggleFavorite() {
    const { spot, isFavorite } = this.data
    
    wx.showLoading({ title: isFavorite ? '取消中...' : '收藏中...' })

    if (isFavorite) {
      // 取消收藏
      wx.cloud.callFunction({
        name: 'removeFavorite',
        data: {
          itemId: spot.id || spot._id,
          itemType: 'spot'
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '已取消收藏',
            icon: 'success'
          })
          this.setData({ isFavorite: false })
        } else {
          wx.showToast({
            title: res.result?.message || '操作失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('取消收藏失败:', err)
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        })
      })
    } else {
      // 添加收藏
      wx.cloud.callFunction({
        name: 'addFavorite',
        data: {
          itemId: spot.id || spot._id,
          itemType: 'spot',
          itemName: spot.name,
          itemImage: spot.images ? spot.images[0] : '',
          itemPrice: spot.price || 0
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '收藏成功',
            icon: 'success'
          })
          this.setData({ isFavorite: true })
        } else {
          wx.showToast({
            title: res.result?.message || '操作失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('添加收藏失败:', err)
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        })
      })
    }
  },

  // 图片轮播变化
  onSwiperChange(e) {
    this.setData({
      currentImageIndex: e.detail.current
    })
  },

  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset
    wx.previewImage({
      current: url,
      urls: this.data.spot.images
    })
  },

  // 打开地图导航
  openNavigation() {
    const { spot } = this.data
    
    if (!spot.lat || !spot.lng) {
      wx.showToast({
        title: '暂无位置信息',
        icon: 'none'
      })
      return
    }
    
    wx.openLocation({
      latitude: spot.lat,
      longitude: spot.lng,
      name: spot.name,
      address: spot.address,
      scale: 15
    })
  },

  onShareClick() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
    wx.showToast({ title: '点击右上角分享', icon: 'none' })
  },

  onFreeOpenClick() {
    wx.showToast({ title: '免费开放', icon: 'success' })
  },

  // 拨打电话
  callPhone() {
    const phone = (this.data.spot && (this.data.spot.phone || this.data.spot.tel)) || '0663-2788888'
    if (!phone) {
      wx.showToast({ title: '暂无联系电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: String(phone) })
  },

  // 查看已购票订单
  viewTicketOrder() {
    const { bookedOrderId } = this.data
    
    if (!bookedOrderId) {
      wx.showToast({
        title: '订单信息加载中',
        icon: 'none'
      })
      return
    }
    
    // 跳转到订单详情页，显示电子票
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${bookedOrderId}`
    })
  },
  
  // 打开预约弹窗
  openBookingModal() {
    const { hasBooked, spot } = this.data
    
    // 如果已购票，直接跳转到订单详情
    if (hasBooked) {
      this.viewTicketOrder()
      return
    }
    
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再预约',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }

    this.setData({ 
      showBookingModal: true,
      visitorName: userInfo.nickName || ''
    })
  },

  // 关闭预约弹窗
  closeBookingModal() {
    this.setData({ showBookingModal: false })
  },

  // 日期选择
  // 显示日期选择器
  showDatePicker() {
    this.setData({
      showDatePopup: true
    })
  },

  // 关闭日期选择器
  closeDatePicker() {
    this.setData({
      showDatePopup: false
    })
  },

  // 日期确认
  onDateConfirm(e) {
    this.setData({
      bookingDate: this.formatDate(new Date(e.detail)),
      showDatePopup: false
    })
  },

  // 显示时间选择器
  showTimePicker() {
    this.setData({
      showTimePopup: true
    })
  },

  // 关闭时间选择器
  closeTimePicker() {
    this.setData({
      showTimePopup: false
    })
  },

  // 时间确认
  onTimeConfirm(e) {
    this.setData({
      bookingTime: e.detail.value,
      showTimePopup: false
    })
  },

  // 游客数量变化
  onCountChange(e) {
    this.setData({
      visitorCount: e.detail
    })
  },

  // 姓名输入
  onNameInput(e) {
    this.setData({
      visitorName: e.detail
    })
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({
      visitorPhone: e.detail
    })
  },

  // 确认预约
  confirmBooking() {
    const { spot, bookingDate, bookingTime, visitorCount, visitorName, visitorPhone } = this.data

    // 表单验证
    if (!visitorName) {
      wx.showToast({
        title: '请输入姓名',
        icon: 'none'
      })
      return
    }

    if (!visitorPhone || !/^1[3-9]\d{9}$/.test(visitorPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      })
      return
    }

    if (!bookingTime) {
      wx.showToast({
        title: '请选择游览时间',
        icon: 'none'
      })
      return
    }

    // 创建预约订单
    const totalAmount = spot.price * visitorCount
    
    this.closeBookingModal()
    wx.showLoading({ title: '创建订单...' })

    // 创建订单数据
    const db = wx.cloud.database()
    const orderData = {
      orderType: 'spot',
      targetId: spot.id || spot._id,
      targetName: spot.name,
      products: [{
        _id: spot.id || spot._id,
        name: spot.name,
        image: spot.images ? spot.images[0] : '',
        price: spot.price,
        quantity: visitorCount
      }],
      bookingDate: bookingDate,
      bookingTime: bookingTime,
      visitorName: visitorName,
      visitorPhone: visitorPhone,
      visitorCount: visitorCount,
      goodsAmount: totalAmount,
      deliveryFee: 0,
      totalAmount: totalAmount,
      status: 'pending',
      createTime: new Date()
    }

    // 保存订单到云数据库
    db.collection('orders').add({
      data: orderData
    }).then(res => {
      wx.hideLoading()
      const orderId = res._id
      
      // 保存订单ID
      this.setData({ 
        bookedOrderId: orderId,
        hasBooked: true
      })

      // 显示预约成功弹窗
      const popup = this.selectComponent('#spotBookingPopup')
      popup.show({
        image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_期待.png',
        title: '预约成功',
        subtitle: `${bookingDate} ${bookingTime}`,
        autoCloseDuration: 2000
      })

      // 如果需要支付，跳转到支付页面
      if (totalAmount > 0) {
        setTimeout(() => {
          wx.navigateTo({
            url: `/pages/payment/payment?orderId=${orderId}&amount=${totalAmount}`
          })
        }, 2000)
      } else {
        // 免费预约，2秒后跳转到订单详情
        setTimeout(() => {
          wx.navigateTo({
            url: `/pages/order-detail/order-detail?id=${orderId}`
          })
        }, 2000)
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '创建订单失败，请重试',
        icon: 'none'
      })
    })
  },

  // 景点打卡
  handleCheckin() {
    const { spot, hasCheckedIn } = this.data
    
    if (hasCheckedIn) {
      // 已打卡，显示取消打卡确认
      wx.showModal({
        title: '取消打卡',
        content: '确定要取消打卡吗？',
        confirmText: '确定',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            this.cancelCheckin()
          }
        }
      })
      return
    }

    // 未打卡，执行打卡
    this.performCheckin()
  },

  // 执行打卡
  performCheckin() {
    const { spot } = this.data
    
    // 直接更新状态为已打卡
    this.setData({ hasCheckedIn: true })

    // 显示打卡成功弹窗
    const popup = this.selectComponent('#spotCheckinPopup')
    popup.show({
      image: XI_XIAOYOU_IMAGES.celebrate,
      title: '打卡成功',
      subtitle: '+10积分',
      autoCloseDuration: 4000
    })
    
    // 震动反馈
    wx.vibrateShort()
  },

  // 取消打卡
  cancelCheckin() {
    const { spot } = this.data
    
    wx.showLoading({ title: '取消中...' })
    
    // 从本地存储中移除打卡记录
    const checkinList = wx.getStorageSync('checkinList') || []
    const newCheckinList = checkinList.filter(item => item.pointId !== (spot.id || spot._id))
    wx.setStorageSync('checkinList', newCheckinList)
    
    // 更新状态
    this.setData({ hasCheckedIn: false })
    
    wx.hideLoading()
    wx.showToast({
      title: '已取消打卡',
      icon: 'success'
    })
  },

  // 打开评价弹窗
  openReviewModal() {
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再评价',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }

    this.setData({ showReviewModal: true })
  },

  // 关闭评价弹窗
  closeReviewModal() {
    this.setData({ showReviewModal: false })
  },

  // 评分变化
  onRatingChange(e) {
    this.setData({
      'userReview.rating': e.detail
    })
  },

  // 评价内容输入
  onReviewInput(e) {
    this.setData({
      'userReview.content': e.detail.value
    })
  },

  // 选择评价图片
  chooseReviewImages() {
    wx.chooseImage({
      count: 9 - this.data.userReview.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const images = [...this.data.userReview.images, ...res.tempFilePaths]
        this.setData({
          'userReview.images': images
        })
      }
    })
  },

  // 删除评价图片
  deleteReviewImage(e) {
    const { index } = e.currentTarget.dataset
    const images = this.data.userReview.images.filter((_, i) => i !== index)
    this.setData({
      'userReview.images': images
    })
  },

  // 提交评价
  submitReview() {
    const { userReview, spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')

    // 验证评价内容（去除空格后检查）
    const content = (userReview.content || '').trim()
    if (!content) {
      wx.showToast({
        title: '请输入评价内容',
        icon: 'none'
      })
      return
    }

    // 创建评价
    const review = {
      id: 'review-' + Date.now(),
      spotId,
      userId: 'user-' + Date.now(),
      userName: userInfo.nickName,
      avatar: userInfo.avatarUrl || '/images/panda.png',
      rating: userReview.rating,
      content: userReview.content,
      images: userReview.images,
      date: this.formatDate(new Date()),
      likes: 0,
      isLiked: false,
      replies: []
    }

    // 添加到评价列表
    // 调用云函数创建评价
    wx.showLoading({ title: '发布中...' })
    wx.cloud.callFunction({
      name: 'createReview',
      data: {
        spotId: spotId,
        spotName: this.data.spot.name,
        rating: userReview.rating,
        content: content, // 使用trim后的内容
        images: userReview.images || []
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        // 显示评价发布成功弹窗
        const popup = this.selectComponent('#reviewSuccessPopup')
        popup.show({
          image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_开心.png',
          title: '评价发布成功',
          subtitle: '感谢您的评价',
          autoCloseDuration: 2000
        })
        
        // 重新加载评价列表
        this.loadReviews(spotId)
        
        // 重置评价表单
        this.setData({
          userReview: {
            rating: 5,
            content: '',
            images: []
          }
        })
        
        // 2秒后关闭弹窗
        setTimeout(() => {
          this.closeReviewModal()
        }, 2000)
      } else {
        wx.showToast({
          title: res.result?.message || '发布失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('发布评价失败:', err)
      wx.showToast({
        title: '发布失败，请重试',
        icon: 'none'
      })
    })
  },

  // 滚动到讨论区域
  scrollToDiscussion() {
    wx.pageScrollTo({
      selector: '#discussion-section',
      duration: 300
    })
  },

  // 显示回复输入框
  showReplyInput(e) {
    const { id, username } = e.currentTarget.dataset
    
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再回复',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }
    
    this.setData({
      showReplyPopup: true,
      replyToId: id,
      replyToUserName: username,
      replyContent: ''
    })
  },

  // 回复输入
  onReplyInput(e) {
    this.setData({
      replyContent: e.detail.value
    })
  },

  // 关闭回复弹窗
  closeReplyPopup() {
    this.setData({
      showReplyPopup: false,
      replyToId: '',
      replyToUserName: '',
      replyContent: ''
    })
  },

  // 提交回复
  submitReply() {
    const { replyToId, replyContent, spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')
    
    if (!replyContent.trim()) {
      wx.showToast({
        title: '请输入回复内容',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '发送中...' })

    // 创建回复对象
    const reply = {
      userName: userInfo.nickName || '匿名用户',
      content: replyContent.trim(),
      time: new Date().toISOString()
    }

    // 更新本地数据
    const reviews = this.data.reviews.map(review => {
      if (review.id === replyToId) {
        const replies = review.replies || []
        replies.push(reply)
        return { ...review, replies }
      }
      return review
    })

    // 保存到本地存储
    let allReviews = wx.getStorageSync('spotReviews') || {}
    if (!allReviews[spotId]) {
      allReviews[spotId] = []
    }
    allReviews[spotId] = reviews
    wx.setStorageSync('spotReviews', allReviews)

    this.setData({ reviews })
    this.closeReplyPopup()

    wx.hideLoading()
    wx.showToast({
      title: '回复成功',
      icon: 'success'
    })
  },

  // 点赞评价
  likeReview(e) {
    const { id } = e.currentTarget.dataset
    const { spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')
    
    if (!userInfo || !userInfo.nickName) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    // 获取用户点赞记录
    let likedReviews = wx.getStorageSync('likedReviews') || {}
    const userLikedKey = `${userInfo.nickName}_${spotId}`
    let userLiked = likedReviews[userLikedKey] || []

    const reviews = this.data.reviews.map(review => {
      if (review.id === id) {
        const isLiked = userLiked.includes(id)
        
        if (isLiked) {
          // 取消点赞
          userLiked = userLiked.filter(rid => rid !== id)
          return {
            ...review,
            likes: Math.max(0, (review.likes || 0) - 1),
            isLiked: false
          }
        } else {
          // 点赞
          userLiked.push(id)
          return {
            ...review,
            likes: (review.likes || 0) + 1,
            isLiked: true
          }
        }
      }
      return review
    })

    // 保存用户点赞记录
    likedReviews[userLikedKey] = userLiked
    wx.setStorageSync('likedReviews', likedReviews)

    // 保存评价数据
    let allReviews = wx.getStorageSync('spotReviews') || {}
    allReviews[spotId] = reviews
    wx.setStorageSync('spotReviews', allReviews)

    this.setData({ reviews })

    wx.vibrateShort()
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 全景图切换
  onPanoramaChange(e) {
    this.setData({
      currentPanoramaIndex: e.detail.current
    })
  },

  // 切换回复展开/折叠
  toggleReplies(e) {
    const { id } = e.currentTarget.dataset
    const reviews = this.data.reviews.map(review => {
      if (review.id === id) {
        return {
          ...review,
          showAllReplies: !review.showAllReplies
        }
      }
      return review
    })
    this.setData({ reviews })
  },

  // 分享给好友（优化版，带积分奖励）
  onShareAppMessage() {
    const { spot } = this.data
    
    return {
      title: `${spot.name} - 南溪水乡文旅`,
      path: `/pages/spot-detail/spot-detail?id=${spot.id}`,
      imageUrl: spot.images[0],
      success: () => {
        // 分享成功奖励积分
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          userInfo.points = (userInfo.points || 0) + 5
          wx.setStorageSync('userInfo', userInfo)
          
          wx.showToast({
            title: '分享成功 +5积分',
            icon: 'success'
          })
        }
      }
    }
  },

  // 分享到朋友圈（优化版，带积分奖励）
  onShareTimeline() {
    const { spot } = this.data
    
    // 分享成功奖励积分
    setTimeout(() => {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo) {
        userInfo.points = (userInfo.points || 0) + 5
        wx.setStorageSync('userInfo', userInfo)
        
        wx.showToast({
          title: '分享成功 +5积分',
          icon: 'success'
        })
      }
    }, 500)
    
    return {
      title: `${spot.name} - 南溪水乡文旅`,
      query: `id=${spot.id}`,
      imageUrl: spot.images[0]
    }
  },

  // 返回上一页
  navigateBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }
    })
  },

  // 景点打卡弹窗关闭回调
  onSpotCheckinPopupClose() {
    // 弹窗关闭时的处理（如需要）
  },

  // 景点预约弹窗关闭回调
  onSpotBookingPopupClose() {
    // 弹窗关闭时的处理（如需要）
  },

  // 评价发布弹窗关闭回调
  onReviewSuccessPopupClose() {
    // 弹窗关闭时的处理（如需要）
  },

  // ========== 360全景浏览功能 ==========

  // 打开全景浏览
  openPanorama() {
    const { spot } = this.data
    
    if (!spot) {
      wx.showToast({
        title: '景点信息加载中',
        icon: 'none'
      })
      return
    }

    // 获取全景图片（从景点图片中获取或使用默认）
    const panoramaImages = spot.panoramaImages || spot.images || []
    
    if (panoramaImages.length === 0) {
      wx.showToast({
        title: '暂无全景图片',
        icon: 'none'
      })
      return
    }

    // 获取全景热点标注
    const panoramaHotspots = spot.panoramaHotspots || this.getDefaultHotspots(spot)

    this.setData({
      showPanorama: true,
      panoramaImages: panoramaImages,
      panoramaHotspots: panoramaHotspots,
      currentPanoramaIndex: 0
    })
  },

  // 关闭全景浏览
  closePanorama() {
    this.setData({
      showPanorama: false
    })
  },

  // 获取默认的热点标注
  getDefaultHotspots(spot) {
    return [
      {
        id: 1,
        name: '景点入口',
        icon: '🚪',
        position: { x: 20, y: 30 },
        description: '景点主入口，游客从这里进入',
        url: ''
      },
      {
        id: 2,
        name: '游客中心',
        icon: '🏢',
        position: { x: 50, y: 40 },
        description: '提供景点信息咨询和服务',
        url: ''
      },
      {
        id: 3,
        name: '休息区',
        icon: '🪑',
        position: { x: 80, y: 50 },
        description: '游客休息和用餐区域',
        url: ''
      },
      {
        id: 4,
        name: '摄影点',
        icon: '📷',
        position: { x: 60, y: 70 },
        description: '最佳拍照位置，景色优美',
        url: ''
      }
    ]
  },

  async loadRecommendedHotels() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getHotels',
        data: { page: 1, pageSize: 3, type: 'all' }
      })
      const list = (res.result && res.result.success && res.result.data && res.result.data.list) || []
      const recommendedHotels = list.map(item => ({
        id: item._id || item.id,
        name: item.name || '精选住宿',
        image: item.coverImg || item.image || item.img || '/images/default.png',
        price: item.price || 0,
        rating: item.rating || 0,
        address: item.address || item.location || ''
      }))
      this.setData({ recommendedHotels })
    } catch (e) {
      // 云函数失败时使用默认住宿
      const defaults = [
        { id: 'default1', name: '登峰生态民宿', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg', price: 288, rating: 4.9 },
        { id: 'default2', name: '南溪水乡客栈', image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png', price: 198, rating: 4.7 }
      ]
      this.setData({ recommendedHotels: defaults })
    }
  },

  async loadSpotReviews(spotId) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getSpotReviews',
        data: { spotId: String(spotId), pageNum: 1, pageSize: 20 }
      })
      const data = (res.result && res.result.success && res.result.data) || {}
      this.setData({
        reviews: data.reviews || [],
        reviewStats: data.stats || { averageScore: 0, totalCount: 0 }
      })
    } catch (e) {
      this.setData({
        reviews: [],
        reviewStats: { averageScore: 0, totalCount: 0 }
      })
    }
  },

  goHotelDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/hotel-detail/hotel-detail?id=${id}` })
  },

  callPhone() {
    const phone = (this.data.spot && (this.data.spot.phone || this.data.spot.tel)) || ''
    if (!phone) {
      wx.showToast({ title: '暂无联系电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: String(phone) })
  },

  // ========== 打卡论坛功能 ==========

  // 自动打卡（扫码触发）
  async autoCheckIn(spotId) {
    const { spot, hasCheckedIn } = this.data

    // 检查是否已打卡
    if (hasCheckedIn) {
      wx.showModal({
        title: '已打卡',
        content: '您今天已经在这里打卡过了，是否要发布动态分享？',
        confirmText: '去分享',
        success: (res) => {
          if (res.confirm) {
            this.goToPublishPost()
          }
        }
      })
      return
    }

    try {
      // 调用打卡云函数（使用现有的checkin或createCheckin）
      const res = await wx.cloud.callFunction({
        name: 'createCheckin',
        data: {
          spotId: spotId,
          spotName: spot ? spot.name : '未知景点',
          type: 'spot'
        }
      })

      if (res.result && res.result.success) {
        const checkInId = res.result.checkInId
        const points = res.result.points || 10

        this.setData({
          hasCheckedIn: true
        })

        // 显示成功弹窗，引导分享
        wx.showModal({
          title: '✅ 打卡成功！',
          content: `恭喜您获得${points}积分！是否要发布打卡动态，分享您的旅程？`,
          confirmText: '立即分享',
          confirmColor: '#2D5B27',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.goToPublishPost(checkInId)
            }
          }
        })
      } else {
        wx.showToast({
          title: res.result.message || '打卡失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('自动打卡失败:', error)
      wx.showToast({
        title: '打卡失败，请重试',
        icon: 'error'
      })
    }
  },

  // 点击打卡按钮
  onCheckInClick() {
    const { spot, hasCheckedIn, spotId } = this.data

    if (!spot) {
      wx.showToast({
        title: '景点信息加载中',
        icon: 'none'
      })
      return
    }

    if (hasCheckedIn) {
      // 已打卡，直接跳转发布页
      this.goToPublishPost()
    } else {
      // 未打卡，执行打卡
      this.doCheckIn()
    }
  },

  // 执行打卡
  async doCheckIn() {
    const { spot, spotId } = this.data

    wx.showLoading({ title: '打卡中...' })

    try {
      const res = await wx.cloud.callFunction({
        name: 'createCheckin',
        data: {
          spotId: spotId,
          spotName: spot.name,
          type: 'spot'
        }
      })

      wx.hideLoading()

      if (res.result && res.result.success) {
        const checkInId = res.result.checkInId
        const points = res.result.points || 10

        this.setData({
          hasCheckedIn: true
        })

        // 弹窗引导分享
        wx.showModal({
          title: '✅ 打卡成功！',
          content: `恭喜您获得${points}积分！是否要发布打卡动态？`,
          confirmText: '立即分享',
          confirmColor: '#2D5B27',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.goToPublishPost(checkInId)
            }
          }
        })
      } else {
        wx.showToast({
          title: res.result.message || '打卡失败',
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('打卡失败:', error)
      wx.showToast({
        title: '打卡失败，请重试',
        icon: 'error'
      })
    }
  },

  // 跳转到发布动态页面
  goToPublishPost(checkInId) {
    const { spot, spotId } = this.data

    if (!spot) {
      wx.showToast({
        title: '景点信息加载中',
        icon: 'none'
      })
      return
    }

    const params = {
      type: 'spot',
      id: spotId,
      name: encodeURIComponent(spot.name),
      image: spot.img || (spot.images && spot.images[0]) || '',
      checkInId: checkInId || ''
    }

    const query = Object.keys(params)
      .map(key => `${key}=${params[key]}`)
      .join('&')

    wx.navigateTo({
      url: `/pages/publish-post/publish-post?${query}`
    })
  }
})
