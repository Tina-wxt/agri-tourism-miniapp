// pages/guide/guide.js
// 页面名称：导览（guide）
// 页面定位：南溪农文旅资源全景导览中心，提供分类查询与详细展示


const DataService = require('../../utils/dataService')

const FILTER_CACHE_KEY = 'guideCurrentFilter'
const CURRENT_TRIP_ID_KEY = 'currentTripId'

/** 与行程页一致：候选池 = trip_plans 中 status 为待选的状态 */
const GUIDE_TRIP_PLAN_CANDIDATE_STATUS = ['active', 'planned']

async function getTripPlansCandidateRefSet() {
  const set = new Set()
  if (!(wx.cloud && wx.cloud.database)) return set
  try {
    const db = wx.cloud.database()
    const cmd = db.command
    const res = await db.collection('trip_plans')
      .where({ status: cmd.in(GUIDE_TRIP_PLAN_CANDIDATE_STATUS) })
      .limit(200)
      .get()
    ;(res.data || []).forEach((doc) => {
      const k = String(doc.spotRefId || doc.spotId || '').trim()
      if (k) set.add(k)
    })
  } catch (e) {}
  return set
}

Page({
  data: {
    // 调试模式
    debugMode: false,
    lastMapLogTime: 0,
    
    // 分类标签配置
    tabs: [
      { type: "map", name: "地图" },
      { type: "list", name: "列表" }
    ],
    activeTab: "map", // 顶层：地图/列表
    viewFadeClass: 'fade-in',
    listTabs: [
      { type: "all", name: "全部" },
      { type: "spot", name: "景点" },
      { type: "stay", name: "住宿" },
      { type: "activity", name: "活动" },
      { type: "knowledge", name: "知识库" }
    ],
    activeListTab: "all", // 列表页二级分类

    // 景点列表快速筛选
    spotQuickFilters: {
      category: '全部类型',
      onlyFree: false,
      onlyWithImage: false,
      sortByNearest: false
    },
    spotCategoryOptions: ['全部类型', '古迹文保', '公园自然', '宗教人文', '古村古镇', '红色教育', '配套服务'],
    userLocation: null,
    
    // 筛选条件配置
    filterShow: false, // 筛选面板默认隐藏
    filters: {
      spot: { type: [], distance: [] }, // 景点筛选：类型、距离
      goods: { category: [], origin: [] }, // 农产筛选：品类、产地
      activity: { time: [], type: [] } // 活动筛选：时间、类型
    },
    
    // 筛选选项配置
    filterOptions: {
      spot: {
        type: ["自然生态", "历史人文", "红色教育"],
        distance: ["1km内", "3km内", "5km内"]
      },
      goods: {
        category: ["菌菇", "瓜果", "蔬菜"],
        origin: ["登峰村", "新溪村", "大陇村"]
      },
      activity: {
        time: ["本周", "本月", "全部"],
        type: ["民俗", "研学", "演出"]
      }
    },
    
    // 景点筛选相关（列表页快速筛选条）
    showSpotFilterDropdown: false, // 是否显示景点筛选下拉菜单
    selectedSpotFilter: '全部景点', // 兼容旧逻辑
    spotQuickFilters: {
      category: '全部', // 全部/古迹文保/公园自然/宗教人文/古村古镇/红色教育/配套服务
      onlyFree: false,
      onlyWithImage: false,
      sortByNearest: false
    },
    spotFilterCategories: ['全部', '古迹文保', '公园自然', '宗教人文', '古村古镇', '红色教育', '配套服务'],
    userLocation: null,
    spotCategoryMap: { // 景点分类映射
      '自然生态': ['南溪水乡湿地公园', '洪山洞'],
      '历史人文': ['南岩古寺', '南溪古桥', '南溪民俗文化园', '张氏家庙', '新溪村'],
      '红色教育': ['杨石魂故居仁厚里']
    },
    
    // 知识库筛选相关
    showKnowledgeFilterDropdown: false, // 是否显示知识库筛选下拉菜单
    selectedKnowledgeFilter: '全部', // 选中的知识库筛选条件
    knowledgeCategories: [
      { id: 'all', name: '全部' },
      { id: 'custom', name: '民俗文化' },
      { id: 'heritage', name: '古迹遗产' },
      { id: 'celebrity', name: '名人故事' }
    ],
    
    // 活动筛选相关
    showActivityFilterDropdown: false, // 是否显示活动筛选下拉菜单
    selectedActivityFilter: '全部活动', // 选中的活动筛选条件
    activityCategories: [
      { id: 'all', name: '全部活动' },
      { id: 'culture', name: '文化活动' },
      { id: 'agriculture', name: '农业活动' },
      { id: 'watertown', name: '水乡活动' }
    ],
    
    // 农场筛选相关
    showFarmFilterDropdown: false, // 是否显示农场筛选下拉菜单
    selectedFarmFilter: '全部农场', // 选中的农场筛选条件
    farmCategories: [
      { id: 'all', name: '全部农场' },
      { id: 'fruit', name: '果园农场' },
      { id: 'vegetable', name: '蔬菜农场' },
      { id: 'flower', name: '花卉农场' },
      { id: 'eco', name: '生态农场' }
    ],
    
    // 内容列表数据（默认全部）
    contentList: [],
    isLoading: false,
    
    // 搜索相关
    searchKeyword: '', // 搜索关键词
    originalContentList: [], // 原始内容列表（用于搜索）
    showListSearchCapsule: false, // 列表页搜索胶囊
    addedTripRefIds: {}, // 已加入待选/候选池的项目ID映射

    // AR 相关
    showARButton: true, // 显示 AR 按钮

    // 地图搜索与提示
    searchSuggestions: [],
    showSuggestions: false,
    
    // 用户标注流程
    showMarkerForm: false,
    pendingMarkerLocation: null,
    markerSubmitting: false,
    markerTypeOptions: ['美食', '美景', '住宿', '购物', '其他'],
    markerForm: {
      name: '',
      type: '美景',
      intro: '',
      images: []
    },
    markerIntroLength: 0,
    markerImageCount: 0,
    
    // 地图相关数据
    latitude: 23.298, // 地图中心点（将在初始化时计算为所有景点的中心）
    longitude: 116.093, // 地图中心点（将在初始化时计算为所有景点的中心）
    scale: 14, // 地图缩放级别（卫星图建议使用16-18）
    minScale: 5, // 最小缩放级别（调低以支持普宁全域视角）
    maxScale: 20, // 最大缩放级别
    enable3D: true, // 启用3D楼块显示
    enableOverlooking: true, // 启用俯视
    enableZoom: true, // 启用缩放（手指双击或双指缩放）
    enableScroll: true, // 启用拖动（手指拖动）
    enableRotate: true, // 启用旋转（双指旋转）
    showScale: true, // 显示比例尺
    showCompass: false, // 不显示指南针（避免与按钮重叠）
    enableSatellite: false, // 启用卫星图（默认）
    mapType: 'normal', // 地图类型标记：用于UI显示
    includePoints: [], // 不自动包含所有标记点，避免自动调整视野（已禁用）
    showLocation: true, // 显示当前位置
    polyline: [], // 路线规划路径
    routeType: 'walking', // 路线类型：walking-步行，driving-驾车，transit-公交
    showRoute: false, // 是否显示路线
    showRoutePanel: false, // 是否显示路线规划面板
    routeStart: null, // 路线起点 {lng, lat, name}
    routeEnd: null, // 路线终点 {lng, lat, name}
    routeStartText: '我的位置', // 起点文本
    routeEndText: '', // 终点文本
    userInitiatedZoom: false, // 标记是否是用户主动触发的缩放操作
    isAutoAdjusting: false, // 标记是否正在自动调整地图视野
    markers: [],
    baseMarkers: [],
    tempSearchMarker: null,
    // 镇筛选与景点数据
    towns: [
      '全部',
      '赤岗镇',
      '大坝镇',
      '洪阳镇',
      '南溪镇',
      '广太镇',
      '麒麟镇',
      '南径镇',
      '占陇镇',
      '军埠镇',
      '下架山镇',
      '高埔镇',
      '云落镇',
      '大坪镇',
      '船埔镇',
      '梅林镇',
      '里湖镇',
      '梅塘镇',
      '普侨镇'
    ],
    selectedTown: '南溪镇',
    townRows: [[], []],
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
    showMapCategoryPanel: true,
    // 地图底部镇筛选面板：可上下滑动收起
    mapBottomPanelCollapsed: false,
    mapBottomPanelOffset: 0,
    mapBottomPanelMaxOffset: 0,
    mapBottomPanelTouchStartY: 0,
    mapBottomPanelTouchStartOffset: 0,
    mapCategoryFilters: [
      { id: 'spot', name: '景点', icon: '/images/景点.png', color: '#8B3A2B', active: true },
      { id: 'farm', name: '农场', icon: '/images/农产品.png', color: '#2D5B27', active: true },
      { id: 'food', name: '餐饮', icon: '/images/导航.png', color: '#D97706', active: false },
      { id: 'stay', name: '民宿', icon: '/images/历史记录.png', color: '#2563EB', active: false },
      { id: 'service', name: '服务', icon: '/images/复制.png', color: '#6B7280', active: false },
      { id: 'ugc', name: '用户标注', icon: '', color: '#A16207', active: true, isCheckbox: true }
    ],
    mapCategoryMap: {
      spot: '景点',
      farm: '农场',
      food: '餐饮',
      stay: '住宿',
      service: '服务',
      ugc: '用户'
    },
    currentTripId: '',
    isMapReady: false,
    officialSpots: [
      { id: 1, name: '南溪古镇', town: '南溪镇', latitude: 23.49, longitude: 116.25 },
      { id: 2, name: '大港码头', town: '南溪镇', latitude: 23.50, longitude: 116.25 },
      { id: 3, name: '赤岗山文化公园', town: '赤岗镇', latitude: 23.43, longitude: 116.17 },
      { id: 4, name: '仙洞村生态公园', town: '赤岗镇', latitude: 23.42, longitude: 116.19 },
      { id: 5, name: '五福屿党建公园', town: '赤岗镇', latitude: 23.44, longitude: 116.20 },
      { id: 6, name: '云石岩', town: '大坝镇', latitude: 23.38, longitude: 116.15 },
      { id: 7, name: '白坑湖', town: '大坝镇', latitude: 23.36, longitude: 116.16 },
      { id: 8, name: '五福堂', town: '大坝镇', latitude: 23.35, longitude: 116.19 }
    ],
    userSpots: [
      { id: 101, name: '南溪水边打卡点', town: '南溪镇', latitude: 23.495, longitude: 116.245 },
      { id: 102, name: '赤岗村口老榕树', town: '赤岗镇', latitude: 23.426, longitude: 116.185 }
    ],
    townCenters: {
      '赤岗镇': { latitude: 23.43, longitude: 116.18 },
      '大坝镇': { latitude: 23.36, longitude: 116.17 },
      '洪阳镇': { latitude: 23.43, longitude: 116.22 },
      '南溪镇': { latitude: 23.49, longitude: 116.25 },
      '广太镇': { latitude: 23.47, longitude: 116.30 },
      '麒麟镇': { latitude: 23.38, longitude: 116.27 },
      '南径镇': { latitude: 23.34, longitude: 116.27 },
      '占陇镇': { latitude: 23.29, longitude: 116.27 },
      '军埠镇': { latitude: 23.26, longitude: 116.27 },
      '下架山镇': { latitude: 23.25, longitude: 116.25 },
      '高埔镇': { latitude: 23.20, longitude: 116.05 },
      '云落镇': { latitude: 23.24, longitude: 116.12 },
      '大坪镇': { latitude: 23.22, longitude: 115.95 },
      '船埔镇': { latitude: 23.28, longitude: 115.88 },
      '梅林镇': { latitude: 23.30, longitude: 116.05 },
      '里湖镇': { latitude: 23.36, longitude: 116.04 },
      '梅塘镇': { latitude: 23.34, longitude: 116.10 },
      '普侨镇': { latitude: 23.20, longitude: 116.15 }
    },
    markers: [],
    showQuickCard: false,
    quickCardSpot: null,
    likedSpotMap: {},
    plannedSpotMap: {},
    likeLoading: false,
    lastMarkerTapAt: 0,

    // 管理员模式预留（后续从云端读）
    enableAdminSpotManage: false,

    // 路线数据 - 彩绘风格路线
    routeLines: [],
    mapInitialized: false
  },

  // 占位：管理员后续可追加景点
  addOfficialSpotPlaceholder() {
    if (!this.data.enableAdminSpotManage) {
      return;
    }
  },
  
  // 页面加载时执行
  onLoad(options) {
    this.restoreViewFilterFromCache(options)
    // 无论首屏是地图还是列表，都先构建镇按钮行，避免列表首屏空白
    this.buildTownRows();
    this.tryGetUserLocation();
    // 加载对应分类内容
    const activeTab = this.data.activeTab;
    if (activeTab === 'map') {
      // 地图模式，初始化地图（仅首次）
      this.ensureMapInitialized();
    } else {
      this.loadContent(this.data.activeListTab);
    }
  },

  onReady() {
    this.setData({ isMapReady: true })
    this.initMapBottomPanelGesture()
  },

  onShow() {
    // 设置TabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      });
    }
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });

    this.refreshFavoriteState();
    this.refreshCurrentTripState();
    this.refreshAddedTripRefIds();
    
    // 检查是否有从首页传递过来的参数
    if (app.globalData.navigationParams && app.globalData.navigationParams.type) {
      const type = app.globalData.navigationParams.type;
      const navTown = app.globalData.navigationParams.town || ''
      const targetTopTab = type === 'map' ? 'map' : 'list'
      const targetListTab = type === 'map' ? this.data.activeListTab : type

      const shouldSwitchTab = this.data.activeTab !== targetTopTab || (targetTopTab === 'list' && this.data.activeListTab !== targetListTab)
      const shouldSwitchTown = targetTopTab === 'map' && navTown && navTown !== this.data.selectedTown

      if (shouldSwitchTab || shouldSwitchTown) {
        const nextData = {
          activeTab: targetTopTab,
          activeListTab: targetListTab
        }
        if (shouldSwitchTown) {
          nextData.selectedTown = navTown
        }

        this.setData(nextData);
        if (targetTopTab === 'map') {
          this.ensureMapInitialized();
          if (shouldSwitchTown) {
            this.updateMarkersByTown()
            const center = this.getTownCenter(navTown)
            if (center) {
              this.updateMapCenter(center.latitude, center.longitude)
            }
          }
        } else {
          this.loadContent(targetListTab);
        }
        this.triggerViewFade();
      }
      // 清除参数，避免重复触发
      app.globalData.navigationParams = null;
    } else if (this.data.activeTab === 'map') {
      // 如果当前是地图模式，仅确保地图已初始化，避免反复重置
      this.ensureMapInitialized();
    }
  },
  
  restoreViewFilterFromCache(options = {}) {
    const app = getApp()
    const cache = wx.getStorageSync(FILTER_CACHE_KEY) || app.globalData.currentFilter || {}
    const optionType = options && options.type
    const next = {
      activeTab: cache.viewType === 'list' ? 'list' : 'map',
      activeListTab: cache.category || 'all',
      selectedTown: cache.currentTown || this.data.selectedTown,
      mapCategoryFilters: (this.data.mapCategoryFilters || []).map(item => {
        if (item.id === 'ugc') {
          return { ...item, active: cache.showUserMark !== false }
        }
        return item
      })
    }

    if (optionType) {
      if (optionType === 'map') {
        next.activeTab = 'map'
      } else {
        next.activeTab = 'list'
        next.activeListTab = optionType
      }
    }

    this.setData(next)
    this.persistCurrentFilter()
  },

  persistCurrentFilter() {
    const app = getApp()
    const mapFilters = this.data.mapCategoryFilters || []
    const currentFilter = {
      viewType: this.data.activeTab,
      category: this.data.activeListTab || 'all',
      showUserMark: ((mapFilters.find(item => item.id === 'ugc') || {}).active) !== false,
      currentTown: this.data.selectedTown || ''
    }
    app.globalData.currentFilter = currentFilter
    wx.setStorageSync(FILTER_CACHE_KEY, currentFilter)
  },

  triggerViewFade() {
    this.setData({ viewFadeClass: 'fade-out' })
    setTimeout(() => {
      this.setData({ viewFadeClass: 'fade-in' })
    }, 120)
  },

  async refreshCurrentTripState() {
    try {
      const db = wx.cloud.database()
      const res = await db.collection('trips').where({ status: 'active' }).orderBy('updatedAt', 'desc').limit(1).get()
      const trip = (res.data && res.data[0]) || null
      const tripId = trip ? trip._id : ''
      this.setData({ currentTripId: tripId })
      if (tripId) {
        wx.setStorageSync(CURRENT_TRIP_ID_KEY, tripId)
      } else {
        wx.removeStorageSync(CURRENT_TRIP_ID_KEY)
      }
      if (this.data.activeTab === 'map') {
        this.applyTripRoute(trip)
      }
    } catch (e) {
      const cachedTripId = wx.getStorageSync(CURRENT_TRIP_ID_KEY) || ''
      this.setData({ currentTripId: cachedTripId })
      if (!cachedTripId && this.data.activeTab === 'map') {
        this.setData({ polyline: this.data.routeLines || [], showRoute: false })
      }
    }
  },

  applyTripRoute(trip) {
    if (!trip || !Array.isArray(trip.days)) {
      this.setData({ polyline: this.data.routeLines || [], showRoute: false })
      return
    }
    const points = []
    trip.days.forEach(day => {
      const items = Array.isArray(day.items) ? day.items : []
      items.forEach(item => {
        const lat = Number(item.latitude || item.lat)
        const lng = Number(item.longitude || item.lng)
        if (lat && lng) {
          points.push({ latitude: lat, longitude: lng })
        }
      })
    })
    if (points.length < 2) {
      this.setData({ polyline: this.data.routeLines || [], showRoute: false })
      return
    }
    const tripLine = [{
      points,
      color: '#2563EB',
      width: 5,
      arrowLine: true
    }]
    this.setData({
      polyline: [...(this.data.routeLines || []), ...tripLine],
      showRoute: true
    })
  },
  
  // 顶层切换：地图 / 列表
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ 
      activeTab: type,
      searchKeyword: '',
      showListSearchCapsule: false,
      showSpotFilterDropdown: false,
      showKnowledgeFilterDropdown: false,
      showActivityFilterDropdown: false,
      showFarmFilterDropdown: false
    });

    if (type === 'map') {
      this.ensureMapInitialized();
      this.refreshCurrentTripState();
    } else {
      this.loadContent(this.data.activeListTab || 'all');
    }
    this.persistCurrentFilter();
    this.triggerViewFade();
  },

  // 列表模式下二级分类切换
  listTabChange(e) {
    const type = e.currentTarget.dataset.type;
    if (!type) return;
    this.setData({
      activeListTab: type,
      searchKeyword: '',
      showSpotFilterDropdown: false,
      selectedSpotFilter: '全部景点',
      showKnowledgeFilterDropdown: false,
      selectedKnowledgeFilter: '全部',
      showActivityFilterDropdown: false,
      selectedActivityFilter: '全部活动',
      showFarmFilterDropdown: false,
      selectedFarmFilter: '全部农场'
    });
    this.loadContent(type);
    this.persistCurrentFilter();
    this.triggerViewFade();
  },

  // 选择镇（地图+列表共用）
  selectTown(e) {
    const town = e.currentTarget.dataset.town;
    if (!town || town === this.data.selectedTown) {
      return;
    }

    this.setData({ selectedTown: town });

    if (this.data.activeTab === 'map') {
      this.updateMarkersByTown();
      // “全部”不强制移动到某镇中心，保留全域视角
      if (town !== '全部') {
        const center = this.getTownCenter(town)
        if (center) {
          this.updateMapCenter(center.latitude, center.longitude)
        }
      }
    } else {
      // 列表模式下切镇后立即刷新列表，实现镇筛选
      this.loadContent(this.data.activeListTab || 'all');
    }

    this.persistCurrentFilter();
  },

  // 切换景点筛选下拉菜单
  toggleSpotFilter() {
    this.setData({
      showSpotFilterDropdown: !this.data.showSpotFilterDropdown
    });
  },

  // 选择景点筛选条件
  selectSpotFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      selectedSpotFilter: filter,
      showSpotFilterDropdown: false
    });
    // 重新加载内容（应用筛选）
    this.loadContent('spot');
  },

  // 切换知识库筛选下拉菜单
  toggleKnowledgeFilter() {
    this.setData({
      showKnowledgeFilterDropdown: !this.data.showKnowledgeFilterDropdown
    });
  },

  // 选择知识库筛选条件
  selectKnowledgeFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      selectedKnowledgeFilter: filter,
      showKnowledgeFilterDropdown: false
    });
    // 重新加载内容（应用筛选）
    this.loadContent('knowledge');
  },

  // 切换活动筛选下拉菜单
  toggleActivityFilter() {
    this.setData({
      showActivityFilterDropdown: !this.data.showActivityFilterDropdown
    });
  },

  // 选择活动筛选条件
  selectActivityFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      selectedActivityFilter: filter,
      showActivityFilterDropdown: false
    });
    // 重新加载内容（应用筛选）
    this.loadContent('activity');
  },

  // 切换农场筛选下拉菜单
  toggleFarmFilter() {
    this.setData({
      showFarmFilterDropdown: !this.data.showFarmFilterDropdown
    });
  },

  // 选择农场筛选条件
  selectFarmFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      selectedFarmFilter: filter,
      showFarmFilterDropdown: false
    });
    // 重新加载内容（应用筛选）
    this.loadContent('stay');
  },
  
  // 确保地图仅初始化一次，避免反复重置导致缩放抖动
  async ensureMapInitialized() {
    if (this.data.mapInitialized) {
      return
    }
    await this.initMap()
    this.setData({ mapInitialized: true })
  },
  
  // 初始化地图
  async initMap() {
    // 禁用自动调整视野，保持用户设置的缩放级别
    // 地图缩放完全由用户操作控制，不会自动缩放
    console.log('地图初始化完成，缩放级别由用户控制');
    
    // 初始化镇按钮两行布局
    this.buildTownRows();

    // 加载云端景点与用户标注
    await this.loadMapData();

    // 先显示默认镇的标注
    this.updateMarkersByTown();

    // 默认打开普宁市全域视角（覆盖17个镇）
    this.setDefaultPuningView();
  },

  // 默认展示普宁市全域视角（覆盖17个镇）
  setDefaultPuningView() {
    const centers = this.data.townCenters || {}
    const towns = Object.keys(centers)
    const allSpots = [...(this.data.officialSpots || []), ...(this.data.userSpots || [])]
    const spotPoints = allSpots
      .filter(item => item.latitude && item.longitude)
      .map(item => ({ latitude: item.latitude, longitude: item.longitude }))

    const points = spotPoints.length
      ? spotPoints
      : towns.map((town) => ({
          latitude: centers[town].latitude,
          longitude: centers[town].longitude
        }))

    if (!points.length) {
      return
    }

    let minLat = Number.MAX_VALUE
    let maxLat = -Number.MAX_VALUE
    let minLng = Number.MAX_VALUE
    let maxLng = -Number.MAX_VALUE

    points.forEach((point) => {
      minLat = Math.min(minLat, point.latitude)
      maxLat = Math.max(maxLat, point.latitude)
      minLng = Math.min(minLng, point.longitude)
      maxLng = Math.max(maxLng, point.longitude)
    })

    const latitude = (minLat + maxLat) / 2
    const longitude = (minLng + maxLng) / 2

    this.setData({
      latitude,
      longitude,
      isAutoAdjusting: true,
      selectedTown: ''
    })

    // 用 includePoints 一次性自适应到全域范围，确保看到全部标注
    const mapCtx = wx.createMapContext('guide-map', this)
    if (mapCtx && mapCtx.includePoints) {
      setTimeout(() => {
        mapCtx.includePoints({
          points,
          padding: [60, 40, 300, 40],
          complete: () => {
            this.setData({ isAutoAdjusting: false })
            this.updateMarkersByTown()
          }
        })
      }, 80)
    } else {
      this.setData({ isAutoAdjusting: false })
      this.updateMarkersByTown()
    }
  },

  locateUserOnMap() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude,
          isAutoAdjusting: true
        })
        this.ensureTownSelectionByLocation(res.latitude, res.longitude)
      },
      fail: () => {
        const fallbackTown = '南溪镇'
        this.setData({ selectedTown: fallbackTown, isAutoAdjusting: true })
        this.updateMarkersByTown()
        const fallbackCenter = this.getTownCenter(fallbackTown)
        if (fallbackCenter) {
          this.updateMapCenter(fallbackCenter.latitude, fallbackCenter.longitude)
        } else {
        setTimeout(() => {
          this.setData({ isAutoAdjusting: false })
        }, 200)
        }
      }
    })
  },

  ensureTownSelectionByLocation(latitude, longitude) {
    if (!this.data.townCenters) {
      return
    }
    let nearestTown = ''
    let minDistance = Number.MAX_VALUE
    Object.keys(this.data.townCenters).forEach((town) => {
      const center = this.data.townCenters[town]
      const distance = Math.pow(center.latitude - latitude, 2) + Math.pow(center.longitude - longitude, 2)
      if (distance < minDistance) {
        minDistance = distance
        nearestTown = town
      }
    })
    if (nearestTown) {
      this.setData({ selectedTown: nearestTown, isAutoAdjusting: true })
      this.updateMarkersByTown()
      const center = this.getTownCenter(nearestTown)
      if (center) {
        this.updateMapCenter(center.latitude, center.longitude)
      } else {
      setTimeout(() => {
        this.setData({ isAutoAdjusting: false })
      }, 200)
      }
    }
  },
  
  // 构建两行镇按钮
  buildTownRows() {
    const towns = this.data.towns || [];
    const row1 = [];
    const row2 = [];

    towns.forEach((town, index) => {
      if (index % 2 === 0) {
        row1.push(town);
      } else {
        row2.push(town);
      }
    });

    this.setData({
      townRows: [row1, row2]
    });
  },

  async loadMapData() {
    const localOfficial = this.data.officialSpots || []
    const localUser = this.data.userSpots || []
    try {
      const [spotResult, postResult] = await Promise.all([
        DataService.getScenic({ pageSize: 200 }),
        DataService.getPosts({ pageSize: 200 })
      ])

      const postList = postResult.data?.list || postResult.data || []
      const introByName = {}
      postList.forEach(post => {
        const name = String(post.spotName || post.title || post.name || '').trim().toLowerCase()
        const intro = post.intro || post.description || post.desc || post.content || post.summary || ''
        if (name && intro && !introByName[name]) {
          introByName[name] = intro
        }
      })

      const officialSpots = (spotResult.data || []).map(item => {
        const name = item.name || ''
        return {
        id: item._id || item.id,
        legacyId: item.legacyId || item.id || null,
          name,
        town: this.normalizeTownName(item.town) || '南溪镇',
        latitude: item.latitude || item.lat,
        longitude: item.longitude || item.lng,
        cover: item.image || item.img || item.cover || '',
          intro: introByName[String(name).trim().toLowerCase()] || item.intro || item.description || item.desc || '',
        type: 'official'
        }
      }).filter(item => item.latitude && item.longitude)

      const userSpots = postList.filter(item => item.type === 'map')
        .map(item => ({
          id: item._id || item.id,
          name: item.title || item.name || '用户标注',
          town: this.normalizeTownName(item.town) || '南溪镇',
          latitude: item.latitude || item.lat,
          longitude: item.longitude || item.lng,
          cover: (item.images && item.images[0]) || '',
          intro: item.intro || item.description || item.desc || item.content || item.summary || '',
          type: 'user'
        })).filter(item => item.latitude && item.longitude)

      this.setData({
        officialSpots: this.mergeSpots(localOfficial, officialSpots),
        userSpots: this.mergeSpots(localUser, userSpots)
      })
    } catch (error) {
      console.error('加载地图数据失败:', error)
      this.setData({
        officialSpots: localOfficial,
        userSpots: localUser
      })
      wx.showToast({
        title: '地图数据加载失败，已使用本地数据',
        icon: 'none'
      })
    }
  },

  mergeSpots(localList, remoteList) {
    const merged = [...(localList || [])]
    const toKey = (item = {}) => {
      const name = String(item.name || '').trim().toLowerCase()
      const town = String(item.town || '').trim().toLowerCase()
      const lat = Number(item.latitude || item.lat || 0).toFixed(6)
      const lng = Number(item.longitude || item.lng || 0).toFixed(6)
      return `${name}|${town}|${lat}|${lng}`
    }

    const exists = new Set(merged.map(toKey))
    ;(remoteList || []).forEach(item => {
      const key = toKey(item)
      if (!exists.has(key)) {
        merged.push(item)
        exists.add(key)
      }
    })
    return merged
  },

  normalizeTownName(town) {
    if (!town) return ''
    const trimmed = String(town).trim()
    if (trimmed.endsWith('镇')) {
      return trimmed
    }
    return `${trimmed}镇`
  },

  // 根据选中镇更新地图标注（未选镇时展示全域）
  updateMarkersByTown() {
    const { officialSpots, userSpots, selectedTown, mapCategoryFilters } = this.data;

    const activeIds = (mapCategoryFilters || []).filter(item => item.active).map(item => item.id)
    const isAllTown = !selectedTown || selectedTown === '全部'
    const official = isAllTown ? officialSpots : officialSpots.filter(spot => spot.town === selectedTown);
    const user = isAllTown ? userSpots : userSpots.filter(spot => spot.town === selectedTown);

    const officialMarkers = official
      .filter(spot => this.isCategoryVisible(spot, activeIds, false))
      .map((spot, index) => {
        const category = this.resolveSpotCategory(spot)
        const iconConfig = this.getCategoryIconConfig(category)
        return {
          id: index + 1,
          refId: spot.legacyId || spot.id,
          type: 'official',
          category,
          latitude: spot.latitude,
          longitude: spot.longitude,
          iconPath: iconConfig.icon,
          width: 28,
          height: 38,
          callout: {
            content: spot.name,
            color: iconConfig.color,
            fontSize: 13,
            borderRadius: 14,
            bgColor: '#FFFFFF',
            padding: 10,
            borderWidth: 1,
            borderColor: iconConfig.color,
            display: 'ALWAYS',
            textAlign: 'center'
          }
        }
      });

    const userMarkers = user
      .filter(spot => this.isCategoryVisible(spot, activeIds, true))
      .map((spot, index) => {
        const iconConfig = this.getCategoryIconConfig('ugc')
        return {
          id: 10000 + index + 1,
          refId: spot.id,
          type: 'user',
          category: 'ugc',
          latitude: spot.latitude,
          longitude: spot.longitude,
          iconPath: iconConfig.icon,
          width: 28,
          height: 38,
          callout: {
            content: spot.name,
            color: iconConfig.color,
            fontSize: 13,
            borderRadius: 14,
            bgColor: '#FFFFFF',
            padding: 10,
            borderWidth: 1,
            borderColor: iconConfig.color,
            display: 'ALWAYS',
            textAlign: 'center'
          }
        }
      });

    const markers = [...officialMarkers, ...userMarkers];

    this.setData({
      markers,
      baseMarkers: markers
    });
  },

  resolveSpotCategory(spot) {
    if (spot && spot.category) {
      return spot.category
    }
    if (spot && spot.type === 'user') {
      return 'ugc'
    }
    return 'spot'
  },

  isCategoryVisible(spot, activeIds, isUser) {
    if (isUser) {
      return activeIds.includes('ugc')
    }
    const category = this.resolveSpotCategory(spot)
    return activeIds.includes(category) || activeIds.includes('spot')
  },

  getCategoryIconConfig(category) {
    const map = {
      spot: { icon: '/images/景点.png', color: '#8B3A2B' },
      farm: { icon: '/images/农产品.png', color: '#2D5B27' },
      food: { icon: '/images/导航.png', color: '#D97706' },
      stay: { icon: '/images/历史记录.png', color: '#2563EB' },
      service: { icon: '/images/复制.png', color: '#6B7280' },
      ugc: { icon: '/images/用户.png', color: '#A16207' }
    }
    return map[category] || map.spot
  },

  toggleMapCategory(e) {
    const id = e.currentTarget.dataset.id
    const filters = (this.data.mapCategoryFilters || []).map(item => {
      if (item.id === id) {
        return { ...item, active: !item.active }
      }
      return item
    })
    this.setData({ mapCategoryFilters: filters })
    this.updateMarkersByTown()
    this.persistCurrentFilter()
  },

  toggleMapCategoryPanel() {
    this.setData({ showMapCategoryPanel: !this.data.showMapCategoryPanel })
  },

  initMapBottomPanelGesture() {
    try {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : {}
      const h = Number(win.windowHeight || 667)
      const maxOffset = Math.max(140, Math.round(h * 0.24))
      this.setData({ mapBottomPanelMaxOffset: maxOffset })
    } catch (e) {
      this.setData({ mapBottomPanelMaxOffset: 180 })
    }
  },

  onMapPanelTouchStart(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return
    this.setData({
      mapBottomPanelTouchStartY: touch.clientY,
      mapBottomPanelTouchStartOffset: this.data.mapBottomPanelOffset || 0
    })
  },

  onMapPanelTouchMove(e) {
    const touch = e.touches && e.touches[0]
    if (!touch) return

    const startY = Number(this.data.mapBottomPanelTouchStartY || 0)
    const startOffset = Number(this.data.mapBottomPanelTouchStartOffset || 0)
    const maxOffset = Number(this.data.mapBottomPanelMaxOffset || 180)

    const deltaY = touch.clientY - startY
    const nextOffset = Math.min(Math.max(startOffset + deltaY, 0), maxOffset)

    this.setData({ mapBottomPanelOffset: nextOffset })
  },

  onMapPanelTouchEnd() {
    const maxOffset = Number(this.data.mapBottomPanelMaxOffset || 180)
    const current = Number(this.data.mapBottomPanelOffset || 0)
    const collapseThreshold = maxOffset * 0.45
    const shouldCollapse = current >= collapseThreshold
    const finalOffset = shouldCollapse ? maxOffset : 0

    this.setData({
      mapBottomPanelCollapsed: shouldCollapse,
      mapBottomPanelOffset: finalOffset
    })
  },

  toggleMapBottomPanel() {
    const isCollapsed = !!this.data.mapBottomPanelCollapsed
    this.setData({
      mapBottomPanelCollapsed: !isCollapsed,
      mapBottomPanelOffset: isCollapsed ? 0 : Number(this.data.mapBottomPanelMaxOffset || 180)
    })
  },

  // 平滑定位到所选镇中心，避免触发 regionchange 回写导致抖动
  centerMapToSpots(spots) {
    if (!spots.length) {
      const fallbackCenter = this.getTownCenter(this.data.selectedTown);
      if (fallbackCenter) {
        this.updateMapCenter(fallbackCenter.latitude, fallbackCenter.longitude);
      }
      return;
    }

    let minLat = spots[0].latitude;
    let maxLat = spots[0].latitude;
    let minLng = spots[0].longitude;
    let maxLng = spots[0].longitude;

    spots.forEach(spot => {
      minLat = Math.min(minLat, spot.latitude);
      maxLat = Math.max(maxLat, spot.latitude);
      minLng = Math.min(minLng, spot.longitude);
      maxLng = Math.max(maxLng, spot.longitude);
    });

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    this.updateMapCenter(centerLat, centerLng);
  },

  updateMapCenter(latitude, longitude) {
    this.setData({ isAutoAdjusting: true });

    const mapCtx = wx.createMapContext('guide-map', this);
    if (mapCtx && mapCtx.moveToLocation) {
      mapCtx.moveToLocation({
        latitude,
        longitude,
        fail: () => {
          // 开发者工具偶发报错，忽略以避免刷屏
        }
      });
    }

    this.setData({
      latitude,
      longitude
    });

    setTimeout(() => {
      this.setData({ isAutoAdjusting: false });
    }, 200);
  },

  getTownCenter(town) {
    const centers = this.data.townCenters || {};
    return centers[town] || null;
  },

  updateScaleBySpotCount(count) {
    const scale = count <= 1 ? 14 : count <= 3 ? 13 : 12;
    this.setData({ scale });
  },

  // 根据景点数据计算地图中心
  calculateMapCenterBySpots(spots) {
    if (!spots.length) return;

    let minLat = spots[0].latitude;
    let maxLat = spots[0].latitude;
    let minLng = spots[0].longitude;
    let maxLng = spots[0].longitude;

    spots.forEach(spot => {
      minLat = Math.min(minLat, spot.latitude);
      maxLat = Math.max(maxLat, spot.latitude);
      minLng = Math.min(minLng, spot.longitude);
      maxLng = Math.max(maxLng, spot.longitude);
    });

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    this.setData({
      latitude: centerLat,
      longitude: centerLng
    });
  },

  // 根据景点数据计算地图中心
  calculateMapCenterBySpots(spots) {
    if (!spots.length) return;

    let minLat = spots[0].latitude;
    let maxLat = spots[0].latitude;
    let minLng = spots[0].longitude;
    let maxLng = spots[0].longitude;

    spots.forEach(spot => {
      minLat = Math.min(minLat, spot.latitude);
      maxLat = Math.max(maxLat, spot.latitude);
      minLng = Math.min(minLng, spot.longitude);
      maxLng = Math.max(maxLng, spot.longitude);
    });

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    this.setData({
      latitude: centerLat,
      longitude: centerLng
    });
  },
  
  // 计算地图边界，设置地图中心点为所有景点的中心
  calculateMapBounds() {
    const markers = this.data.markers;
    if (markers.length === 0) return;
    
    let minLat = markers[0].latitude;
    let maxLat = markers[0].latitude;
    let minLng = markers[0].longitude;
    let maxLng = markers[0].longitude;
    
    markers.forEach(marker => {
      minLat = Math.min(minLat, marker.latitude);
      maxLat = Math.max(maxLat, marker.latitude);
      minLng = Math.min(minLng, marker.longitude);
      maxLng = Math.max(maxLng, marker.longitude);
    });
    
    // 计算所有景点的中心点
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    
    // 设置地图中心点为所有景点的中心，使景点初始位于地图中心
    // 不设置include-points，避免自动调整视野和缩放
    this.setData({
      latitude: centerLat,
      longitude: centerLng,
      includePoints: [] // 清空include-points，避免自动调整视野
    });
    
    console.log('地图中心点已设置为所有景点的中心:', centerLat, centerLng);
  },
  
  // 生成蜿蜒曲折的路线点（模拟真实交通线路，有迂回但不过于复杂）
  generateCurvedPath(start, end, numPoints = 20) {
    const points = [];
    const dx = end.longitude - start.longitude;
    const dy = end.latitude - start.latitude;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 0.0001) {
      // 如果距离太近，直接返回起点和终点
      return [{ latitude: start.latitude, longitude: start.longitude }, 
              { latitude: end.latitude, longitude: end.longitude }];
    }
    
    // 计算单位向量
    const unitX = dx / distance;
    const unitY = dy / distance;
    
    // 垂直向量（用于创建弯曲）
    const perpX = -unitY;
    const perpY = unitX;
    
    // 使用确定性哈希生成随机但稳定的偏移
    const hash = Math.abs(
      Math.floor(start.latitude * 10000) + 
      Math.floor(start.longitude * 10000) + 
      Math.floor(end.latitude * 10000) + 
      Math.floor(end.longitude * 10000)
    );
    
    // 生成多个控制点，形成蜿蜒曲折的路径
    const controlPoints = [];
    const numSegments = 3; // 将路径分成3段，每段有自己的弯曲
    
    for (let i = 0; i <= numSegments; i++) {
      const t = i / numSegments;
      const baseLat = start.latitude + dy * t;
      const baseLng = start.longitude + dx * t;
      
      // 计算该段的弯曲方向和强度
      const segmentHash = (hash + i * 1000) % 1000;
      const curveDirection = (segmentHash % 2 === 0) ? 1 : -1;
      const curveStrength = (segmentHash % 100) / 100; // 0-1之间的强度
      
      // 弯曲强度随距离变化，中间段弯曲更明显
      const curveFactor = Math.sin(t * Math.PI); // 中间弯曲最大，两端较小
      const offset = distance * 0.15 * curveFactor * curveStrength * curveDirection;
      
      // 添加轻微的随机偏移，模拟真实道路的蜿蜒
      const randomOffset = (segmentHash % 50 - 25) / 10000; // 很小的随机偏移
      
      controlPoints.push({
        latitude: baseLat + perpY * offset + randomOffset * 0.5,
        longitude: baseLng + perpX * offset + randomOffset * 0.5
      });
    }
    
    // 使用三次贝塞尔曲线或分段线性插值生成平滑路径
    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      
      // 找到对应的控制段
      const segmentIndex = Math.floor(t * numSegments);
      const segmentT = (t * numSegments) - segmentIndex;
      
      let point;
      if (segmentIndex >= numSegments) {
        point = { latitude: end.latitude, longitude: end.longitude };
      } else if (segmentIndex === 0) {
        // 第一段：从起点到第一个控制点
        const p0 = { latitude: start.latitude, longitude: start.longitude };
        const p1 = controlPoints[1];
        point = {
          latitude: p0.latitude + (p1.latitude - p0.latitude) * segmentT,
          longitude: p0.longitude + (p1.longitude - p0.longitude) * segmentT
        };
      } else if (segmentIndex === numSegments - 1) {
        // 最后一段：从最后一个控制点到终点
        const p0 = controlPoints[numSegments - 1];
        const p1 = { latitude: end.latitude, longitude: end.longitude };
        point = {
          latitude: p0.latitude + (p1.latitude - p0.latitude) * segmentT,
          longitude: p0.longitude + (p1.longitude - p0.longitude) * segmentT
        };
      } else {
        // 中间段：在控制点之间插值
        const p0 = controlPoints[segmentIndex];
        const p1 = controlPoints[segmentIndex + 1];
        point = {
          latitude: p0.latitude + (p1.latitude - p0.latitude) * segmentT,
          longitude: p0.longitude + (p1.longitude - p0.longitude) * segmentT
        };
      }
      
      // 添加轻微的蜿蜒效果，使路径更自然
      const waveOffset = Math.sin(t * Math.PI * 2) * (distance * 0.03);
      point.latitude += perpY * waveOffset;
      point.longitude += perpX * waveOffset;
      
      points.push(point);
    }
    
    return points;
  },
  
  // 绘制彩绘风格路线（蜿蜒曲折、细线条）
  drawRouteLines() {
    const markers = this.data.markers;
    const routeLines = [];
    
    // 按路线类型分组所有景点（包括主景点和小景点）
    const routeGroups = {
      'ancient': markers.filter(m => m.route === 'ancient'),
      'cultural': markers.filter(m => m.route === 'cultural'),
      'waterstreet': markers.filter(m => m.route === 'waterstreet'),
      'nature': markers.filter(m => m.route === 'nature'),
      'field': markers.filter(m => m.route === 'field'),
      'dragon': markers.filter(m => m.route === 'dragon')
    };
    
    // 为每个路线段绘制蜿蜒曲折的路线
    Object.keys(routeGroups).forEach(routeKey => {
      const routeMarkers = routeGroups[routeKey];
      if (routeMarkers.length < 2) return;
      
      // 按位置排序，形成连贯路线
      const sortedMarkers = [...routeMarkers].sort((a, b) => {
        const distA = Math.sqrt(Math.pow(a.latitude - 23.298, 2) + Math.pow(a.longitude - 116.093, 2));
        const distB = Math.sqrt(Math.pow(b.latitude - 23.298, 2) + Math.pow(b.longitude - 116.093, 2));
        return distA - distB;
      });
      
      // 为相邻的景点之间生成蜿蜒路线
      const routePoints = [];
      for (let i = 0; i < sortedMarkers.length - 1; i++) {
        const start = {
          latitude: sortedMarkers[i].latitude,
          longitude: sortedMarkers[i].longitude
        };
        const end = {
          latitude: sortedMarkers[i + 1].latitude,
          longitude: sortedMarkers[i + 1].longitude
        };
        
        // 生成蜿蜒路径（增加点数使路径更平滑）
        const curvedPath = this.generateCurvedPath(start, end, 25);
        
        // 如果是第一条路径，添加起点
        if (i === 0) {
          routePoints.push({ latitude: start.latitude, longitude: start.longitude });
        }
        
        // 添加曲线路径点（跳过第一个点，避免重复）
        curvedPath.slice(1).forEach(point => {
          routePoints.push(point);
        });
      }
      
      // 根据路线类型设置颜色
      let routeColor = '#9E9E9E'; // 默认灰色
      if (routeKey === 'ancient') routeColor = '#4CAF50'; // 绿色
      else if (routeKey === 'cultural') routeColor = '#2196F3'; // 蓝色
      else if (routeKey === 'waterstreet') routeColor = '#4CAF50'; // 绿色
      else if (routeKey === 'field') routeColor = '#FF9800'; // 橙色
      else if (routeKey === 'dragon') routeColor = '#616161'; // 灰色
      
      if (routePoints.length > 1) {
        routeLines.push({
          points: routePoints,
          color: routeColor,
          width: 2, // 微信地图要求整数
          arrowLine: false,
          dottedLine: false
        });
      }
    });
    
    // 连接主景点之间的主要路线（更粗一些）
    const mainSpots = markers.filter(m => m.isMain === true);
    if (mainSpots.length >= 2) {
      // 按位置排序
      const sortedMainSpots = [...mainSpots].sort((a, b) => {
        return a.latitude - b.latitude;
      });
      
      const mainRoutePoints = [];
      for (let i = 0; i < sortedMainSpots.length - 1; i++) {
        const start = {
          latitude: sortedMainSpots[i].latitude,
          longitude: sortedMainSpots[i].longitude
        };
        const end = {
          latitude: sortedMainSpots[i + 1].latitude,
          longitude: sortedMainSpots[i + 1].longitude
        };
        
        const curvedPath = this.generateCurvedPath(start, end, 30);
        
        if (i === 0) {
          mainRoutePoints.push({ latitude: start.latitude, longitude: start.longitude });
        }
        
        curvedPath.slice(1).forEach(point => {
          mainRoutePoints.push(point);
        });
      }
      
      if (mainRoutePoints.length > 1) {
        routeLines.push({
          points: mainRoutePoints,
          color: '#2D5B27', // 主路线颜色
          width: 3, // 微信地图要求整数
          arrowLine: false,
          dottedLine: false
        });
      }
    }
    
    // 更新路线数据
    this.setData({
      routeLines: routeLines
    });
    
    // 初始加载时显示基础路线
    if (!this.data.showRoute) {
      this.setData({
        polyline: routeLines
      });
    }
  },
  
  // 调整地图视野（已禁用自动调用，仅保留供手动调用）
  adjustMapView() {
    // 此方法已禁用，不再自动调整地图视野
    // 如需手动调整视野，可以调用此方法，但需要用户明确操作触发
    console.log('地图视野调整功能已禁用，请用户手动控制缩放');
  },
  
  matchByCategory(value, candidates = []) {
    const source = String(value || '').toLowerCase()
    return candidates.some(item => source.includes(String(item || '').toLowerCase()))
  },

  tryGetUserLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          userLocation: {
            latitude: res.latitude,
            longitude: res.longitude
          }
        })
      },
      fail: () => {
        this.setData({ userLocation: null })
      }
    })
  },

  normalizeSpotCategory(item = {}) {
    const text = `${item.category || ''} ${item.type || ''} ${item.name || ''} ${item.desc || ''}`

    if (/(遗址|文保|学宫|古塔|古窑|纪念|文昌|城隍|牌坊)/.test(text)) return '古迹文保'
    if (/(公园|湿地|生态|湖|水库|山|森林|桃花|梅园|茶园)/.test(text)) return '公园自然'
    if (/(寺|庙|宫|祠|佛|道观|伯公)/.test(text)) return '宗教人文'
    if (/(古村|古镇|古寨|府第|老街)/.test(text)) return '古村古镇'
    if (/(红色|革命|烈士|旧址)/.test(text)) return '红色教育'
    if (/(停车|厕所|卫生间|游客中心|服务)/.test(text)) return '配套服务'
    return '公园自然'
  },

  calculateDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = d => (d * Math.PI) / 180
    const R = 6371
    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  },

  applySpotQuickFilters(list = []) {
    const { spotQuickFilters, userLocation } = this.data
    let next = [...list]

    // 类型筛选
    if (spotQuickFilters.category && spotQuickFilters.category !== '全部') {
      next = next.filter(item => (item.categoryNorm || this.normalizeSpotCategory(item)) === spotQuickFilters.category)
    }

    // 是否免费
    if (spotQuickFilters.onlyFree) {
      next = next.filter(item => item.isFree)
    }

    // 有无图片
    if (spotQuickFilters.onlyWithImage) {
      next = next.filter(item => !!item.img)
    }

    // 距离最近排序
    if (spotQuickFilters.sortByNearest && userLocation) {
      next = next
        .map(item => {
          const lat = Number(item.latitude || item.lat)
          const lng = Number(item.longitude || item.lng)
          if (!lat || !lng) return { ...item, _distanceKm: Number.MAX_VALUE }
          return {
            ...item,
            _distanceKm: this.calculateDistanceKm(userLocation.latitude, userLocation.longitude, lat, lng)
          }
        })
        .sort((a, b) => a._distanceKm - b._distanceKm)
        .map(({ _distanceKm, ...rest }) => rest)
    }

    return next
  },

  onSpotCategoryChange(e) {
    const category = e.currentTarget.dataset.category || '全部'
    this.setData({
      'spotQuickFilters.category': category
    })
    if (this.data.activeTab === 'list' && this.data.activeListTab === 'spot') {
      this.loadContent('spot')
    }
  },

  toggleSpotFreeFilter() {
    this.setData({
      'spotQuickFilters.onlyFree': !this.data.spotQuickFilters.onlyFree
    })
    if (this.data.activeTab === 'list' && this.data.activeListTab === 'spot') {
      this.loadContent('spot')
    }
  },

  toggleSpotImageFilter() {
    this.setData({
      'spotQuickFilters.onlyWithImage': !this.data.spotQuickFilters.onlyWithImage
    })
    if (this.data.activeTab === 'list' && this.data.activeListTab === 'spot') {
      this.loadContent('spot')
    }
  },

  toggleSpotNearestSort() {
    this.setData({
      'spotQuickFilters.sortByNearest': !this.data.spotQuickFilters.sortByNearest
    })
    if (this.data.activeTab === 'list' && this.data.activeListTab === 'spot') {
      this.loadContent('spot')
    }
  },

  inferTownFromItem(item = {}) {
    const towns = this.data.towns || []
    const rawTown = this.normalizeTownName(item.town || '')
    if (rawTown) return rawTown

    const text = `${item.address || ''} ${item.place || ''} ${item.location || ''} ${item.desc || ''} ${item.name || ''}`
    const matched = towns.find(t => text.includes(t) || text.includes(t.replace('镇', '')))
    return matched || '南溪镇'
  },

  // 加载分类内容
  async loadContent(type) {
    // 显示骨架屏
    this.setData({ isLoading: true });

    try {
      let list = []
      if (type === 'spot') {
        const res = await DataService.getScenic({ pageSize: 200 })
        list = (res.data || []).map(item => {
          const ticketPrice = Number(item.ticketPrice || item.price || item.fee || 0)
          const isFree = !ticketPrice || ticketPrice <= 0
          return {
            type: 'spot',
            id: item._id || item.id,
            name: item.name,
            desc: item.desc || item.description || '',
            img: item.image || item.img || item.cover || '',
            latitude: item.latitude || item.lat || null,
            longitude: item.longitude || item.lng || null,
            distance: item.distance || '',
            checkIns: item.checkIns || 0,
            category: item.category || '其他',
            categoryNorm: this.normalizeSpotCategory(item),
            town: this.inferTownFromItem(item),
            isFree,
            feeText: isFree ? '免费' : `¥${ticketPrice}起`,
            link: `/pages/spot-detail/spot-detail?id=${item.legacyId || item.id || item._id}`
          }
        })

        // 旧下拉筛选（兼容）
        if (this.data.selectedSpotFilter && this.data.selectedSpotFilter !== '全部景点') {
          const spotFilterMap = {
            '自然生态': ['自然', '生态', '湿地', '公园', '山', '湖', '水乡'],
            '历史人文': ['历史', '人文', '古', '祠', '桥', '寺', '文化', '古镇'],
            '红色教育': ['红色', '革命', '教育', '纪念', '故居']
          }
          const candidates = spotFilterMap[this.data.selectedSpotFilter] || [this.data.selectedSpotFilter]
          list = list.filter(item => this.matchByCategory(item.category, candidates) || this.matchByCategory(item.name, candidates) || this.matchByCategory(item.desc, candidates))
        }

        // 快捷筛选条
        list = this.applySpotQuickFilters(list)
      } else if (type === 'activity') {
        const res = await DataService.getActivities({ pageSize: 200 })
        list = (res.data || []).map(item => {
          const fee = Number(item.price || item.fee || 0)
          const isFree = !fee || fee <= 0
          return {
            type: 'activity',
            id: item._id || item.id,
            name: item.name,
            desc: item.desc || item.description || '',
            img: item.img || item.image || item.cover || '',
            time: item.time || item.startTime || '',
            place: item.place || item.location || '',
            town: this.inferTownFromItem(item),
            enrollCount: item.enrollCount || 0,
            category: item.category || '其他',
            isFree,
            feeText: isFree ? '免费' : `¥${fee}起`,
            link: `/pages/activity-detail/activity-detail?id=${item._id || item.id}`
          }
        })

        if (this.data.selectedActivityFilter && this.data.selectedActivityFilter !== '全部活动') {
          const activityFilterMap = {
            '文化活动': ['文化', '民俗', '演出', '节', '戏', '英歌', '龙舟'],
            '农业活动': ['农业', '农耕', '采摘', '种植', '基地', '田园'],
            '水乡活动': ['水乡', '游船', '码头', '河', '溪', '舟']
          }
          const candidates = activityFilterMap[this.data.selectedActivityFilter] || [this.data.selectedActivityFilter]
          list = list.filter(item => this.matchByCategory(item.category, candidates) || this.matchByCategory(item.name, candidates) || this.matchByCategory(item.desc, candidates) || this.matchByCategory(item.place, candidates))
        }
      } else if (type === 'stay') {
        const res = await DataService.getHotels({ pageSize: 200 })
        list = (res.data || []).map(item => {
          const fee = Number(item.price || item.fee || 0)
          const isFree = !fee || fee <= 0
          return {
            type: 'stay',
            id: item._id || item.id,
            name: item.name,
            desc: item.desc || item.description || '',
            img: item.image || item.img || item.cover || '',
            address: item.address || item.location || '',
            town: this.inferTownFromItem(item),
            category: item.category || '住宿',
            isFree,
            feeText: isFree ? '免费' : `¥${fee}起`,
            link: `/pages/hotel-detail/hotel-detail?id=${item._id || item.id}`
          }
        })
      } else if (type === 'knowledge') {
        const res = await DataService.getKnowledge({ pageSize: 200 })
        list = (res.data || []).map(item => ({
          id: item._id || item.id,
          type: 'knowledge',
          name: item.name,
          desc: item.desc || item.description || '',
          img: item.img || item.image || item.cover || '',
          readCount: item.readCount || 0,
          likeCount: item.likeCount || 0,
          link: item.link || `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${item._id || item.id}`
        }))

        if (this.data.selectedKnowledgeFilter && this.data.selectedKnowledgeFilter !== '全部') {
          const categoryMap = {
            '民俗文化': 'custom',
            '古迹遗产': 'heritage',
            '名人故事': 'celebrity'
          }
          const categoryId = categoryMap[this.data.selectedKnowledgeFilter]
          list = list.filter(item => {
            if (categoryId === 'custom') return item.id.startsWith('custom')
            if (categoryId === 'heritage') return item.id.startsWith('ht')
            if (categoryId === 'celebrity') return item.id.startsWith('cb')
            return true
          })
        }
      } else if (type === 'goods') {
        const res = await DataService.getProducts({ pageSize: 200 })
        list = (res.data || []).map(item => ({
          id: item._id || item.id,
          name: item.name,
          desc: item.desc || item.description || '',
          img: item.img || item.image || item.cover || '',
          origin: item.origin || '',
          price: item.price || 0,
          sales: item.sales || 0,
          link: `/pages/product-detail/product-detail?id=${item._id || item.id}`
        }))
      } else {
        const [spotRes, activityRes, hotelRes] = await Promise.all([
          DataService.getScenic({ pageSize: 50 }),
          DataService.getActivities({ pageSize: 50 }),
          DataService.getHotels({ pageSize: 50 })
        ])

        const spotList = (spotRes.data || []).map(item => {
          const ticketPrice = Number(item.ticketPrice || item.price || item.fee || 0)
          const isFree = !ticketPrice || ticketPrice <= 0
          return {
            type: 'spot',
            id: item._id || item.id,
            name: item.name,
            img: item.image || item.img || item.cover || '',
            desc: item.desc || item.description || '',
            town: this.inferTownFromItem(item),
            distance: item.distance || '',
            checkIns: item.checkIns || 0,
            isFree,
            feeText: isFree ? '免费' : `¥${ticketPrice}起`,
            link: `/pages/spot-detail/spot-detail?id=${item.legacyId || item.id || item._id}`
          }
        })

        const activityList = (activityRes.data || []).map(item => {
          const fee = Number(item.price || item.fee || 0)
          const isFree = !fee || fee <= 0
          return {
            type: 'activity',
            id: item._id || item.id,
            name: item.name,
            img: item.img || item.image || item.cover || '',
            desc: item.desc || item.description || '',
            time: item.time || item.startTime || '',
            place: item.place || item.location || '',
            town: this.inferTownFromItem(item),
            enrollCount: item.enrollCount || 0,
            isFree,
            feeText: isFree ? '免费' : `¥${fee}起`,
            link: `/pages/activity-detail/activity-detail?id=${item._id || item.id}`
          }
        })

        const stayList = (hotelRes.data || []).map(item => {
          const fee = Number(item.price || item.fee || 0)
          const isFree = !fee || fee <= 0
          return {
            type: 'stay',
            id: item._id || item.id,
            name: item.name,
            img: item.image || item.img || item.cover || '',
            desc: item.desc || item.description || '',
            address: item.address || item.location || '',
            town: this.inferTownFromItem(item),
            isFree,
            feeText: isFree ? '免费' : `¥${fee}起`,
            link: `/pages/hotel-detail/hotel-detail?id=${item._id || item.id}`
          }
        })

        list = [...spotList, ...activityList, ...stayList]
      }

      if (this.data.selectedTown) {
        list = list.filter(item => {
          if (!item || !item.type) return false
          if (item.type === 'knowledge') return true
          if (!this.data.selectedTown || this.data.selectedTown === '全部') return true
          return !item.town || item.town === this.data.selectedTown
        })
      }

      this.setData({
        contentList: list,
        originalContentList: list,
        isLoading: false
      })

      if (this.data.searchKeyword) {
        this.performSearch(this.data.searchKeyword)
      }
    } catch (error) {
      console.error('加载内容失败:', error)
      this.setData({ isLoading: false })
      wx.showToast({
        title: '内容加载失败，已使用本地数据',
        icon: 'none'
      })
    }
  },
  
  // 显示/隐藏筛选面板
  toggleFilter() {
    this.setData({ filterShow: !this.data.filterShow });
  },
  
  // 筛选条件选择
  filterSelect(e) {
    const { key, value } = e.currentTarget.dataset;
    const activeTab = this.data.activeTab;
    const filters = this.data.filters;
    
    // 切换选中状态
    const index = filters[activeTab][key].indexOf(value);
    if (index > -1) {
      filters[activeTab][key].splice(index, 1);
    } else {
      filters[activeTab][key].push(value);
    }
    this.setData({ filters });
  },
  
  // 重置筛选条件
  filterReset() {
    const filters = {
      spot: { type: [], distance: [] },
      goods: { category: [], origin: [] },
      activity: { time: [], type: [] }
    };
    this.setData({ filters });
  },
  
  // 确认筛选
  filterConfirm() {
    // 根据筛选条件过滤内容列表（此处可添加具体过滤逻辑）
    this.loadContent(this.data.activeTab);
    this.setData({ filterShow: false });
  },
  
  // 内容卡片点击事件
  contentClick(e) {
    const link = e.currentTarget.dataset.link;
    if (!link) {
      wx.showToast({ title: '详情页建设中', icon: 'none' })
      return
    }
    wx.navigateTo({ url: link });
  },

  buildTripPoolItem(item) {
    const kind = item.type === 'activity' ? 'activity' : item.type === 'stay' ? 'hotel' : 'spot'
    const lat = Number(item.latitude || item.lat || 0)
    const lng = Number(item.longitude || item.lng || 0)
    return {
      spotId: String(item.id || ''),
      spotRefId: String(item.id || ''),
      name: item.name || '未命名项目',
      type: kind,
      town: this.inferTownFromItem(item),
      category: item.category || kind,
      address: item.address || item.place || item.location || '',
      intro: item.desc || item.description || '',
      image: item.img || item.image || item.cover || '',
      images: item.img || item.image || item.cover ? [item.img || item.image || item.cover] : [],
      latitude: lat,
      longitude: lng,
      preciseLatitude: lat,
      preciseLongitude: lng,
      source: 'guide_list',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }
  },

  async refreshAddedTripRefIds() {
    const set = await getTripPlansCandidateRefSet()
    const map = {}
    set.forEach((k) => { map[k] = true })
    this.setData({ addedTripRefIds: map })
  },

  async addToTripPool(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.id || !item.name) {
      wx.showToast({ title: '数据异常，无法加入', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '加入中...' })
      const db = wx.cloud.database()
      const cmd = db.command
      const refId = String(item.id)

      const dup = await db.collection('trip_plans')
        .where(cmd.and([
          cmd.or([{ spotRefId: refId }, { spotId: refId }]),
          { status: cmd.in(GUIDE_TRIP_PLAN_CANDIDATE_STATUS) }
        ]))
        .limit(1)
        .get()

      if (dup.data && dup.data.length) {
        wx.hideLoading()
        wx.showToast({ title: '已在候选池', icon: 'none' })
        return
      }

      const payload = this.buildTripPoolItem(item)
      await db.collection('trip_plans').add({ data: payload })

      const nextAdded = { ...(this.data.addedTripRefIds || {}), [refId]: true }
      this.setData({ addedTripRefIds: nextAdded })

      wx.hideLoading()
      wx.showToast({ title: '已加入候选池', icon: 'success' })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '加入失败', icon: 'none' })
    }
  },
  
  // 农产加入购物车事件
  addCart(e) {
    const { id, name, price } = e.currentTarget.dataset;
    e.stopPropagation(); // 阻止冒泡
    
    // 弹出数量选择器
    wx.showActionSheet({
      itemList: ["1斤", "2斤", "3斤", "5斤", "10斤"],
      success: (res) => {
        const nums = [1, 2, 3, 5, 10];
        const num = nums[res.tapIndex];
        
        // 添加到购物车
        const cart = wx.getStorageSync('cart') || [];
        const existIndex = cart.findIndex(item => item._id === id);
        
        if (existIndex > -1) {
          cart[existIndex].quantity += num;
        } else {
          cart.push({
            _id: id,
            name: name,
            price: price,
            quantity: num,
            selected: true,
            images: [`https://via.placeholder.com/400x300/D2691E/FFFFFF?text=${name}`]
          });
        }
        
        wx.setStorageSync('cart', cart);
        wx.showToast({ title: `已加入${num}斤到购物车` });
      }
    });
  },

  // 列表页搜索：点击右侧图标展开/收起小胶囊
  onSearchClick() {
    if (this.data.activeTab !== 'list') {
      return
    }
    const nextShow = !this.data.showListSearchCapsule
    this.setData({
      showListSearchCapsule: nextShow,
      searchKeyword: nextShow ? this.data.searchKeyword : ''
    })
    if (!nextShow) {
      this.setData({ contentList: this.data.originalContentList || [] })
    }
  },

  // 列表页搜索输入（实时筛选）
  onListSearchInput(e) {
    const keyword = (e.detail.value || '').trim()
    this.setData({ searchKeyword: keyword })
    this.performSearch(keyword)
  },

  // 执行列表内容搜索（按相关度排序：名称 > 地点 > 描述）
  performSearch(keyword) {
    const source = this.data.originalContentList || []
    const raw = String(keyword || '').trim()
    if (!raw) {
      this.setData({ contentList: source })
      return
    }

    const lower = raw.toLowerCase()
    const terms = lower.split(/\s+/).filter(Boolean)

    const scored = source
      .map((item) => {
        const name = String(item.name || '').toLowerCase()
        const desc = String(item.desc || '').toLowerCase()
        const place = String(item.place || item.address || item.origin || '').toLowerCase()
        const full = `${name} ${place} ${desc}`

        // 多关键词时要求全部命中，减少“看起来不相关”的结果
        const allMatched = terms.every(term => full.includes(term))
        if (!allMatched) return null

        let score = 0
        // 名称匹配权重最高
        if (name === lower) score += 120
        else if (name.startsWith(lower)) score += 90
        else if (name.includes(lower)) score += 60

        // 地点次高
        if (place === lower) score += 80
        else if (place.startsWith(lower)) score += 55
        else if (place.includes(lower)) score += 35

        // 描述最低（避免描述里一个字导致结果太乱）
        if (desc.includes(lower)) score += raw.length <= 1 ? 8 : 18

        // 关键词分别命中名称再加分
        terms.forEach(term => {
          if (name.includes(term)) score += 12
          if (place.includes(term)) score += 8
          if (desc.includes(term)) score += 3
        })

        return { item, score }
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .map(entry => entry.item)

    this.setData({ contentList: scored })
  },
  
  // 地图搜索输入（实时提示）
  onMapSearchInput(e) {
    const value = e.detail.value || '';
    this.setData({ searchKeyword: value });

    if (!value.trim()) {
      this.setData({
        searchSuggestions: [],
        showSuggestions: false
      });
      return;
    }

    const keyword = value.trim();
    const localCandidates = [...this.data.officialSpots, ...this.data.userSpots]
      .map(item => ({
        id: item.id,
        name: item.name,
        latitude: item.latitude,
        longitude: item.longitude,
        source: this.data.officialSpots.find(s => s.id === item.id) ? 'official' : 'user'
      }))
      .filter(item => item.name.includes(keyword))
      .slice(0, 6);

    this.setData({
      searchSuggestions: localCandidates,
      showSuggestions: localCandidates.length > 0
    });

  },

  onMapSearchFocus() {
    if (this.data.searchSuggestions.length > 0) {
      this.setData({ showSuggestions: true });
    }
  },

  onMapSearchBlur() {
    setTimeout(() => {
      this.setData({ showSuggestions: false });
    }, 200);
  },

  onSuggestionTap(e) {
    const id = e.currentTarget.dataset.id;

    const target = [...this.data.officialSpots, ...this.data.userSpots].find(item => item.id === id);
    if (!target) {
      return;
    }

    this.updateMapCenter(target.latitude, target.longitude);
    this.highlightExistingMarker(target.id);
  },

  highlightExistingMarker(id) {
    const baseMarkers = this.data.baseMarkers || [];
    const markers = baseMarkers.map(marker => ({
      ...marker,
      callout: {
        ...marker.callout,
        borderColor: marker.id === id ? '#D97706' : marker.callout.borderColor,
        bgColor: marker.id === id ? '#FFF7ED' : marker.callout.bgColor
      }
    }));

    this.setData({ markers });
  },

  showQuickCardByMarkerId(markerId) {
    const marker = this.data.markers.find(m => m.id === markerId);
    if (!marker) return;

    const sourceList = marker.type === 'user' ? (this.data.userSpots || []) : (this.data.officialSpots || []);
    const spot = sourceList.find(item => String(item.id) === String(marker.refId || marker.id)) || {};
    const name = spot.name || (marker.callout && marker.callout.content) || '未命名标注';
    const town = spot.town || this.data.selectedTown || '';
    const refId = String(marker.refId || marker.id || '')
    const key = `spot-${refId}`

    this.setData({
      showQuickCard: true,
      quickCardSpot: {
        key,
        markerId: marker.id,
        refId,
        type: marker.type || 'official',
        name,
        town,
        cover: spot.cover || '',
        desc: spot.intro || spot.description || spot.desc || spot.summary || name,
        inPlan: !!(this.data.plannedSpotMap || {})[key],
        latitude: marker.latitude,
        longitude: marker.longitude
      }
    });

    this.syncQuickPlanState(refId, key)
  },

  // 地图标记点击事件：仅展示快速卡片，不直接跳转
  onMarkerTap(e) {
    const markerId = e.detail.markerId;
    this.setData({ lastMarkerTapAt: Date.now() });
    this.showQuickCardByMarkerId(markerId);
  },

  // 标注文字点击事件：也展示快速卡片
  onCalloutTap(e) {
    const markerId = e.detail.markerId;
    this.setData({ lastMarkerTapAt: Date.now() });
    this.showQuickCardByMarkerId(markerId);
  },

  stopQuickCardTap() {},

  async syncQuickPlanState(refId, key) {
    if (!refId || !key) return
    try {
      const set = await getTripPlansCandidateRefSet()
      const inPlan = set.has(String(refId).trim())

      const plannedSpotMap = { ...(this.data.plannedSpotMap || {}) }
      if (inPlan) {
        plannedSpotMap[key] = true
      } else {
        delete plannedSpotMap[key]
      }

      const patch = { plannedSpotMap }
      if (this.data.quickCardSpot && this.data.quickCardSpot.key === key) {
        patch['quickCardSpot.inPlan'] = inPlan
      }
      this.setData(patch)
    } catch (e) {
      // 忽略状态读取失败
    }
  },

  async refreshFavoriteState() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getFavorites',
        data: { itemType: 'spot' }
      })
      const list = (res.result && res.result.data) || []
      const likedSpotMap = {}
      list.forEach(item => {
        const idKey = String(item.itemId || '').trim()
        if (idKey) likedSpotMap[`spot-${idKey}`] = true
      })
      this.setData({ likedSpotMap })
    } catch (e) {
      // 忽略收藏状态读取失败
    }
  },

  async toggleQuickLike() {
    const spot = this.data.quickCardSpot
    if (!spot || this.data.likeLoading) return

    const itemId = String(spot.refId || '')
    if (!itemId) {
      wx.showToast({ title: '景点ID缺失', icon: 'none' })
      return
    }

    const likeKey = `spot-${itemId}`
    const liked = !!(this.data.likedSpotMap || {})[likeKey]

    try {
      this.setData({ likeLoading: true })
      if (liked) {
        await wx.cloud.callFunction({
          name: 'removeFavorite',
          data: { itemId, itemType: 'spot' }
        })
      } else {
        await wx.cloud.callFunction({
          name: 'addFavorite',
          data: {
            itemId,
            itemType: 'spot',
            itemName: spot.name || '',
            itemImage: spot.cover || '',
            itemPrice: 0
          }
        })
      }

      const likedSpotMap = { ...(this.data.likedSpotMap || {}) }
      likedSpotMap[likeKey] = !liked
      this.setData({ likedSpotMap })
      wx.showToast({ title: liked ? '已取消点赞' : '已点赞', icon: 'none' })
    } catch (e) {
      wx.showToast({ title: '操作失败，请重试', icon: 'none' })
    } finally {
      this.setData({ likeLoading: false })
    }
  },

  async toggleQuickPlan() {
    const spot = this.data.quickCardSpot
    if (!spot) return

    const refId = String(spot.refId || '')
    if (!refId) {
      wx.showToast({ title: '景点ID缺失', icon: 'none' })
      return
    }

    const db = wx.cloud.database()
    const cmd = db.command
    try {
      const res = await db.collection('trip_plans')
        .where(cmd.and([
          cmd.or([{ spotId: refId }, { spotRefId: refId }]),
          { status: cmd.in(GUIDE_TRIP_PLAN_CANDIDATE_STATUS) }
        ]))
        .limit(1)
        .get()

      if (res.data && res.data.length > 0) {
        await db.collection('trip_plans').doc(res.data[0]._id).update({
          data: {
            status: 'cancelled',
            updatedAt: new Date()
          }
        })

        const plannedSpotMap = { ...(this.data.plannedSpotMap || {}) }
        delete plannedSpotMap[spot.key]
        this.setData({
          plannedSpotMap,
          'quickCardSpot.inPlan': false
        })
        this.refreshAddedTripRefIds()
        wx.showToast({ title: '已移出计划', icon: 'none' })
        return
      }

      const lat = Number(spot.latitude || 0)
      const lng = Number(spot.longitude || 0)
      const intro = spot.desc || ''
      await db.collection('trip_plans').add({
        data: {
          spotId: refId,
          spotRefId: refId,
          name: spot.name || '未命名景点',
          town: spot.town || '',
          category: '景点',
          address: '',
          latitude: lat,
          longitude: lng,
          preciseLatitude: lat,
          preciseLongitude: lng,
          image: spot.cover || '',
          images: spot.cover ? [spot.cover] : [],
          intro,
          source: 'guide_map_quick',
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      })

      const plannedSpotMap = { ...(this.data.plannedSpotMap || {}), [spot.key]: true }
      this.setData({
        plannedSpotMap,
        'quickCardSpot.inPlan': true
      })
      this.refreshAddedTripRefIds()
      wx.showToast({ title: '已加入计划', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: '操作失败，请重试', icon: 'none' })
    }
  },

  quickNavigate() {
    const spot = this.data.quickCardSpot;
    if (!spot) return;
    wx.openLocation({
      latitude: Number(spot.latitude),
      longitude: Number(spot.longitude),
      name: spot.name,
      address: spot.town || '普宁市',
      scale: 16
    });
  },

  openQuickDetail() {
    const spot = this.data.quickCardSpot;
    if (!spot) return;

    if (spot.type === 'official') {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${spot.refId}`
      });
      return;
    }

    wx.showToast({ title: '用户标注暂未开放详情页', icon: 'none' });
  },
  
  // 地图区域变化事件
  onRegionChange(e) {
    if (e.type !== 'end') {
      return;
    }
    
    // 仅释放自动调整状态，不再回写 scale，避免手势缩放被回拉
    if (this.data.isAutoAdjusting) {
      this.setData({ isAutoAdjusting: false })
    }
  },
  
  // 地图点击事件：点击空白处关闭快速卡片
  onMapTap(e) {
    const now = Date.now();
    if (now - (this.data.lastMarkerTapAt || 0) < 280) {
      return;
    }

    if (this.data.showQuickCard) {
      this.setData({ showQuickCard: false, quickCardSpot: null });
    }
    if (this.data.debugMode) {
      console.log('地图点击', e);
    }
  },
  
  onLocationAction() {
    wx.showLoading({ title: '定位中...', mask: true })
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        wx.hideLoading()
        this.moveToCenterWithPosition(res.latitude, res.longitude)
        wx.showModal({
          title: '添加位置标注',
          content: '是否在当前位置添加用户标注？其他用户也能看到哦～',
          confirmText: '添加标注',
          cancelText: '再想想',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.openMarkerForm(res.latitude, res.longitude)
            }
          }
        })
      },
      fail: (err) => {
        wx.hideLoading()
        const latitude = Number(this.data.latitude || 0)
        const longitude = Number(this.data.longitude || 0)
        this.moveToCenter()
        wx.showModal({
          title: '添加位置标注',
          content: '定位权限未开启，将使用当前地图中心点添加标注，是否继续？',
          confirmText: '添加标注',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.openMarkerForm(latitude, longitude)
            }
          }
        })
      },
      complete: () => {
        wx.hideLoading()
      }
    })
  },

  openMarkerForm(latitude, longitude) {
        this.setData({
      showMarkerForm: true,
      pendingMarkerLocation: { latitude, longitude },
      markerForm: {
        name: '',
        type: '美景',
        intro: '',
        images: []
      },
      markerIntroLength: 0,
      markerImageCount: 0
    })
  },

  closeMarkerForm() {
    this.setData({ showMarkerForm: false })
  },

  onMarkerNameInput(e) {
    this.setData({ 'markerForm.name': e.detail.value || '' })
  },

  onMarkerTypeSelect(e) {
    const type = e.currentTarget.dataset.type || '美景'
    this.setData({ 'markerForm.type': type })
  },

  onMarkerIntroInput(e) {
    const value = e.detail.value || ''
    this.setData({
      'markerForm.intro': value,
      markerIntroLength: value.length
    })
  },

  chooseMarkerImages() {
    const left = 3 - ((this.data.markerForm.images || []).length)
    if (left <= 0) return
    wx.chooseMedia({
      count: left,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: async (res) => {
        const tempFiles = (res.tempFiles || []).map(f => f.tempFilePath).filter(Boolean)
        if (!tempFiles.length) return
        wx.showLoading({ title: '上传中...' })
        try {
          const uploaded = []
          for (let i = 0; i < tempFiles.length; i += 1) {
            const filePath = tempFiles[i]
            const uploadRes = await wx.cloud.uploadFile({
              cloudPath: `map-marks/${Date.now()}_${i}.jpg`,
              filePath
            })
            uploaded.push(uploadRes.fileID)
          }
          wx.hideLoading()
          const nextImages = [...(this.data.markerForm.images || []), ...uploaded].slice(0, 3)
          this.setData({
            'markerForm.images': nextImages,
            markerImageCount: nextImages.length
          })
        } catch (e) {
          wx.hideLoading()
          wx.showToast({ title: '图片上传失败', icon: 'none' })
        }
      }
    })
  },

  removeMarkerImage(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const list = [...(this.data.markerForm.images || [])]
    if (idx >= 0) {
      list.splice(idx, 1)
      this.setData({
        'markerForm.images': list,
        markerImageCount: list.length
      })
    }
  },

  async submitMarkerForm() {
    if (this.data.markerSubmitting) return
    const { markerForm, pendingMarkerLocation } = this.data
    const name = String(markerForm.name || '').trim()
    const intro = String(markerForm.intro || '').trim()
    if (!pendingMarkerLocation) {
      wx.showToast({ title: '定位信息缺失', icon: 'none' })
      return
    }
    if (!name) {
      wx.showToast({ title: '请填写标注名称', icon: 'none' })
      return
    }
    if (intro.length < 5) {
      wx.showToast({ title: '介绍至少5个字', icon: 'none' })
      return
    }

    try {
      this.setData({ markerSubmitting: true })
      const db = wx.cloud.database()
      const center = this.getTownCenter(this.data.selectedTown || '') || {}
      await db.collection('posts').add({
        data: {
          type: 'map',
          title: name,
          name,
          category: markerForm.type || '美景',
          content: intro,
          intro,
          description: intro,
          images: markerForm.images || [],
          latitude: Number(pendingMarkerLocation.latitude),
          longitude: Number(pendingMarkerLocation.longitude),
          town: this.data.selectedTown || '',
          relatedType: 'spot',
          relatedId: '',
          status: 'active',
          likes: 0,
          comments: 0,
          views: 0,
          createTime: db.serverDate(),
          updateTime: db.serverDate(),
          centerLat: center.latitude || null,
          centerLng: center.longitude || null
        }
      })

      this.setData({ showMarkerForm: false, markerSubmitting: false })
      wx.showToast({ title: '标注添加成功', icon: 'success' })
      await this.loadMapData()
      this.updateMarkersByTown()
    } catch (e) {
      this.setData({ markerSubmitting: false })
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
    }
  },

  moveToCenterWithPosition(latitude, longitude) {
    const mapCtx = wx.createMapContext('guide-map', this)
    this.setData({
      isAutoAdjusting: true,
      latitude,
      longitude,
          routeStart: {
        lng: longitude,
        lat: latitude,
            name: '我的位置'
          }
    })

    try {
      mapCtx.moveToLocation({ latitude, longitude })
    } catch (e) {
      // 开发者工具不支持 moveToLocation，真机可用
    }

        setTimeout(() => {
      this.setData({ isAutoAdjusting: false })
    }, 200)
  },

  // 定位到中心点（仅移动中心点，不改变缩放级别）
  moveToCenter() {
    const mapCtx = wx.createMapContext('guide-map', this);
    // 先获取用户位置
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.moveToCenterWithPosition(res.latitude, res.longitude)
        wx.showToast({
          title: '已定位到当前位置',
          icon: 'success'
        });
      },
      fail: () => {
        // 如果获取位置失败，定位到默认中心点
        this.setData({ isAutoAdjusting: true });
        this.setData({
          latitude: this.data.latitude,
          longitude: this.data.longitude
        });
        
        try {
        mapCtx.moveToLocation({
          latitude: this.data.latitude,
            longitude: this.data.longitude,
            fail: () => {}
        });
        } catch (e) {}

        setTimeout(() => {
          this.setData({ isAutoAdjusting: false });
        }, 200);
        
        wx.showToast({
          title: '已定位到南溪',
          icon: 'success'
        });
      }
    });
  },
  
  // 切换地图类型
  switchMapType(e) {
    const type = e.currentTarget.dataset.type;
    
    // 防止重复切换
    if (this.data.mapType === type) {
      return;
    }
    
    if (type === 'satellite') {
      // 卫星图模式：高清卫星影像
      this.setData({ 
        enableSatellite: true, // 关键：启用卫星图
        mapType: 'satellite',
        enable3D: true,
        enableOverlooking: true,
        isAutoAdjusting: true
      });
      console.log('已切换到卫星图模式');
      wx.showToast({
        title: '已切换到卫星图',
        icon: 'success',
        duration: 1500
      });
    } else {
      // 标准地图模式：道路、建筑清晰标注
      this.setData({ 
        enableSatellite: false, // 关键：关闭卫星图
        mapType: 'normal',
        enable3D: true,
        enableOverlooking: false, // 标准地图建议关闭俯视
        isAutoAdjusting: true
      });
      console.log('已切换到标准地图模式');
      wx.showToast({
        title: '已切换到标准地图',
        icon: 'success',
        duration: 1500
      });
    }
    
    // 延迟重置标志
    setTimeout(() => {
      this.setData({ isAutoAdjusting: false });
    }, 200);
  },
  
  // 显示路线规划面板
  showRoutePanel() {
    this.setData({ showRoutePanel: true });
  },
  
  // 隐藏路线规划面板
  hideRoutePanel() {
    this.setData({ showRoutePanel: false });
  },
  
  // 设置路线类型
  setRouteType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ routeType: type });
  },
  
  // 选择路线起点
  selectRouteStart() {
    // 使用当前位置作为起点
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          routeStart: {
            lng: res.longitude,
            lat: res.latitude,
            name: '我的位置'
          },
          routeStartText: '我的位置'
        });
        wx.showToast({
          title: '已设置起点',
          icon: 'success'
        });
      },
      fail: () => {
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        });
      }
    });
  },
  
  // 选择路线终点
  selectRouteEnd() {
    // 显示标记点选择器
    const markers = this.data.markers;
    const itemList = markers.map(marker => marker.callout.content);
    
    wx.showActionSheet({
      itemList: itemList,
      success: (res) => {
        const selectedMarker = markers[res.tapIndex];
        this.setData({
          routeEnd: {
            lng: selectedMarker.longitude,
            lat: selectedMarker.latitude,
            name: selectedMarker.callout.content
          },
          routeEndText: selectedMarker.callout.content
        });
        wx.showToast({
          title: '已设置终点',
          icon: 'success'
        });
      }
    });
  },
  
  // 规划路线
  planRoute() {
    const { routeStart, routeEnd, routeType } = this.data;
    
    if (!routeStart || !routeEnd) {
      wx.showToast({
        title: '请先选择起点和终点',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({
      title: '规划路线中...',
      mask: true
    });
    
    // 使用高德地图进行路线规划
    this.planRouteWithTencent(routeStart, routeEnd, routeType);
  },
  
  // 使用高德地图规划路线
  async planRouteWithTencent(start, end, type) {
    try {
      let routeResult;
      
      // 根据路线类型调用不同的高德地图API
      switch (type) {
        case 'walking':
          routeResult = await amapService.planWalkingRoute(
            start.lng, start.lat, 
            end.lng, end.lat
          );
          break;
        case 'driving':
          routeResult = await amapService.planDrivingRoute(
            start.lng, start.lat, 
            end.lng, end.lat
          );
          break;
        case 'transit':
          routeResult = await amapService.planTransitRoute(
            start.lng, start.lat, 
            end.lng, end.lat
          );
          break;
        default:
          routeResult = await amapService.planWalkingRoute(
            start.lng, start.lat, 
            end.lng, end.lat
          );
      }
      
      // 将高德地图的路径点转换为小程序map组件需要的格式
      const userRoute = [{
        points: routeResult.polyline.map(point => ({
          longitude: point.longitude,
          latitude: point.latitude
        })),
        color: '#FF5722', // 橙色，更突出
        width: 8,
        borderColor: '#FFFFFF',
        borderWidth: 3,
        arrowLine: true
      }];
      
      // 合并基础路线和用户规划的路线
      const baseRoutes = this.data.routeLines || [];
      this.setData({
        polyline: [...baseRoutes, ...userRoute],
        showRoute: true,
        showRoutePanel: false
      });
      
      wx.hideLoading();
      wx.showToast({
        title: `路线规划完成，距离${(routeResult.distance / 1000).toFixed(1)}km`,
        icon: 'success',
        duration: 2000
      });
      
      console.log('高德地图路线规划完成，距离:', routeResult.distance, '米');
    } catch (error) {
      console.error('高德地图路线规划失败:', error);
      wx.hideLoading();
      
      // 如果高德地图API失败，使用简化的直线路径作为备用方案
      const userRoute = [{
        points: [
          { longitude: start.lng, latitude: start.lat },
          { longitude: end.lng, latitude: end.lat }
        ],
        color: '#FF5722',
        width: 8,
        borderColor: '#FFFFFF',
        borderWidth: 3,
        arrowLine: true
      }];
      
      const baseRoutes = this.data.routeLines || [];
      this.setData({
        polyline: [...baseRoutes, ...userRoute],
        showRoute: true,
        showRoutePanel: false
      });
      
      wx.showToast({
        title: '路线规划完成（简化路径）',
        icon: 'success'
      });
    }
  },
  
  // 清除路线
  clearRoute() {
    // 清除用户规划的路线，恢复基础路线
    this.setData({
      polyline: this.data.routeLines || [],
      showRoute: false,
      routeStart: null,
      routeEnd: null,
      routeStartText: '我的位置',
      routeEndText: ''
    });
    wx.showToast({
      title: '已清除路线',
      icon: 'success'
    });
  },
  
  // 地图渲染完成事件
  onMapUpdated(e) {
    // 仅在调试模式下输出日志
    if (this.data.debugMode) {
      console.log('地图渲染完成', e);
    }
    // 地图更新完成后可以执行一些操作
    // 例如：标记点加载完成提示
  },
  
  // POI点击事件
  onPoiTap(e) {
    // 仅在调试模式下输出日志
    if (this.data.debugMode) {
      console.log('点击POI', e);
    }
    // 可以在这里处理POI点击事件，显示详情等
  },

  // ========== 文化知识库数据 ==========

  // 获取文化知识库列表
  getCultureKnowledgeList() {
    // 合并所有文化知识库内容
    const customList = [
      {
        id: 'custom1',
        type: 'knowledge',
        name: '龙舟竞渡',
        desc: '南溪赛龙舟有近300年历史，主要分布在南溪、北溪、下尾张、新溪4个村...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
        readCount: 2100,
        likeCount: 180,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom1&category=custom'
      },
      {
        id: 'custom2',
        type: 'knowledge',
        name: '英歌舞',
        desc: '普宁英歌是国家级非物质文化遗产，源于水浒故事，有300余年历史...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png',
        readCount: 2300,
        likeCount: 195,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom2&category=custom'
      },
      {
        id: 'custom3',
        type: 'knowledge',
        name: '锣鼓文化',
        desc: '锣鼓文化响彻海内外，是南溪地方特色表达，常与英歌舞、龙舟竞渡等活动配合...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化1 .png',
        readCount: 1890,
        likeCount: 156,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom3&category=custom'
      },
      {
        id: 'custom4',
        type: 'knowledge',
        name: '武术文化',
        desc: '普宁市南溪镇张钊权家族四代习武，行医练习李家教拳术，传承南拳文化...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术1.png',
        readCount: 1650,
        likeCount: 142,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom4&category=custom'
      },
      {
        id: 'custom5',
        type: 'knowledge',
        name: '孝德文化',
        desc: '节孝坊位于南溪镇下尾王村，为清康熙45年颁旨建造，记载并传承着感人的孝德故事...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/孝德文化.png',
        readCount: 1780,
        likeCount: 158,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom5&category=custom'
      },
      {
        id: 'custom6',
        type: 'knowledge',
        name: '祠堂文化',
        desc: '新溪村祠宇建筑是村最大的特色文化之一，张氏家庙是粤东最大的"四厅抱印五子登科"祠堂...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂1.png',
        readCount: 1920,
        likeCount: 168,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom6&category=custom'
      }
    ];

    const heritageList = [
      {
        id: 'ht4',
        type: 'knowledge',
        name: '张氏家庙',
        desc: '粤东地区最大 "四厅抱印五子登科" 祠堂，有潮汕特色古寨建筑...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png',
        readCount: 1568,
        likeCount: 125,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht4&category=heritage'
      },
      {
        id: 'ht5',
        type: 'knowledge',
        name: '德安里',
        desc: '位于广东省普宁市洪阳镇，是国内现存规模最大、保存最完好的府第式巨型建筑群之一...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里1.png',
        readCount: 1423,
        likeCount: 118,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht5&category=heritage'
      },
      {
        id: 'ht6',
        type: 'knowledge',
        name: '城隍庙遗址',
        desc: '洪阳的城隍庙是一座保存完好、仍在使用的省级文物保护单位，是洪阳古镇的文化地标之一...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/城隍庙遗址1.png',
        readCount: 1389,
        likeCount: 112,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht6&category=heritage'
      },
      {
        id: 'ht7',
        type: 'knowledge',
        name: '南岩古寺',
        desc: '座落于南溪镇登峰村飞凤岭，历史悠久，有 "东方玉佛国" 美誉...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺.jpg',
        readCount: 1654,
        likeCount: 135,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht7&category=heritage'
      },
      {
        id: 'ht8',
        type: 'knowledge',
        name: '陈氏宗祠',
        desc: '陈氏宗祠，堂号"思源堂"，"思源"二字源自成语"饮水思源"...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠1.jpg',
        readCount: 1321,
        likeCount: 98,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht8&category=heritage'
      },
      {
        id: 'ht9',
        type: 'knowledge',
        name: '南溪水乡',
        desc: '有 "普宁乌镇""岭南水乡" 美誉，内河 80 多公里，41 个村庄沿溪河分布...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡1.png',
        readCount: 1890,
        likeCount: 156,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht9&category=heritage'
      }
    ];

    const celebrityList = [
      {
        id: 'cb1',
        type: 'knowledge',
        name: '杨石魂',
        desc: '潮汕革命的旗帜，中国共产党早期革命家，参与建立"潮汕七日红"革命政权...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png',
        readCount: 1456,
        likeCount: 112,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=cb1&category=celebrity'
      },
      {
        id: 'cb0',
        type: 'knowledge',
        name: '张文江',
        desc: '广东省佛山市南海区南溪村著名的民间龙舟漆画师，金鑑龙舟技艺的传承者...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png',
        readCount: 1234,
        likeCount: 98,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=cb0&category=celebrity'
      }
    ];

    // 返回合并后的列表
    return [...customList, ...heritageList, ...celebrityList];
  },

  // ========== AR 功能 ==========

  // AR 按钮点击事件
  arClick() {
    wx.navigateTo({
      url: '/pages/ar-view/ar-view',
      fail: () => {
        wx.showToast({
          title: '打开 AR 失败',
          icon: 'none'
        })
      }
    })
  },

  // 列表页：开始定制行程
  goTripPlanner() {
    wx.showActionSheet({
      itemList: ['我有计划（先选已加入计划）', '帮我规划（直接偏好规划）'],
      success: (res) => {
        var startPage = res.tapIndex === 0 ? 0 : 1
        var url = '/pages/tour-planner/tour-planner?mode=customize&from=guide&startPage=' + startPage + (startPage===1?'&entryMode=directPref':'')
        wx.navigateTo({
          url,
          fail: () => {
            wx.redirectTo({
              url,
              fail: () => {
                wx.showToast({
                  title: '页面打开失败',
                  icon: 'none'
                })
              }
            })
          }
        })
      }
    })
  }
});


