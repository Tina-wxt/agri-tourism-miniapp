// pages/guide/guide.js
// 页面名称：导览（guide）
// 页面定位：南溪农文旅资源全景导览中心，提供分类查询与详细展示

// 引入高德地图服务
const amapService = require('../../utils/amapService');
// 引入统一数据源
const appData = require('../../utils/appData');

Page({
  data: {
    // 调试模式
    debugMode: false,
    lastMapLogTime: 0,
    
    // 分类标签配置
    tabs: [
      { type: "map", name: "地图" },
      { type: "all", name: "全部" },
      { type: "spot", name: "景点" },
      { type: "activity", name: "活动" },
      { type: "knowledge", name: "知识库" }
    ],
    activeTab: "map", // 默认选中地图
    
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
    
    // 景点筛选相关
    showSpotFilterDropdown: false, // 是否显示景点筛选下拉菜单
    selectedSpotFilter: '全部景点', // 选中的景点筛选条件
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
    
    // 内容列表数据（默认全部）
    contentList: [],
    isLoading: false,
    
    // 搜索相关
    searchKeyword: '', // 搜索关键词
    originalContentList: [], // 原始内容列表（用于搜索）
    showSearchPopup: false, // 是否显示搜索弹窗
    
    // AR 相关
    showARButton: true, // 显示 AR 按钮
    
    // 地图相关数据
    latitude: 23.298, // 地图中心点（将在初始化时计算为所有景点的中心）
    longitude: 116.093, // 地图中心点（将在初始化时计算为所有景点的中心）
    scale: 16, // 地图缩放级别（卫星图建议使用16-18）
    minScale: 10, // 最小缩放级别
    maxScale: 20, // 最大缩放级别
    enable3D: true, // 启用3D楼块显示
    enableOverlooking: true, // 启用俯视
    enableZoom: true, // 启用缩放（手指双击或双指缩放）
    enableScroll: true, // 启用拖动（手指拖动）
    enableRotate: true, // 启用旋转（双指旋转）
    showScale: true, // 显示比例尺
    showCompass: false, // 不显示指南针（避免与按钮重叠）
    enableSatellite: true, // 启用卫星图（默认）
    mapType: 'satellite', // 地图类型标记：用于UI显示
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
    markers: [
      // ========== 主景点 - 红褐色盾牌图标 + 文字框 ==========
      { 
        id: 1, 
        type: 'spot',
        isMain: true,
        route: 'ancient',
        latitude: 23.3008, 
        longitude: 116.0962,
        iconPath: '/images/map-marker-main.png', // 红褐色盾牌图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '南溪古镇', 
          color: '#000000', // 纯黑色文字，更清晰
          fontSize: 9, // 进一步缩小字体
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景，完全不透明
          padding: 4, // 适当增加内边距
          borderWidth: 1,
          borderColor: '#2D5B27', // 使用主题绿色边框，更清晰
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 2, 
        type: 'spot',
        isMain: true,
        route: 'cultural',
        latitude: 23.2956, 
        longitude: 116.0988,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '兰寨南江文化创意基地', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 3, 
        type: 'spot',
        isMain: true,
        route: 'ancient',
        latitude: 23.3042, 
        longitude: 116.0878,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '大湾古村', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 4, 
        type: 'spot',
        isMain: true,
        route: 'nature',
        latitude: 23.2915, 
        longitude: 116.0903,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '洪山洞自然保护区', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 5, 
        type: 'activity',
        isMain: true,
        route: 'field',
        latitude: 23.3031, 
        longitude: 116.0938,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '红松茸采摘节', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 6, 
        type: 'activity',
        isMain: true,
        route: 'ancient',
        latitude: 23.2987, 
        longitude: 116.1012,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '中秋乌篷船巡游', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 7, 
        type: 'activity',
        isMain: true,
        route: 'cultural',
        latitude: 23.2963, 
        longitude: 116.0925,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '潮剧表演', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 8, 
        type: 'activity',
        isMain: true,
        route: 'dragon',
        latitude: 23.2928, 
        longitude: 116.0865,
        iconPath: '/images/map-marker-main.png',
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '龙舟竞渡', 
          color: '#000000', // 纯黑色文字
          fontSize: 9, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      
      // ========== 其他小景点 - 统一使用小图标 ==========
      // 古圩盛景段
      { 
        id: 9, 
        type: 'spot',
        isMain: false,
        route: 'ancient',
        latitude: 23.3015, 
        longitude: 116.0975,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '大港码头', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, // 进一步缩小
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 10, 
        type: 'spot',
        isMain: false,
        route: 'ancient',
        latitude: 23.2998, 
        longitude: 116.0955,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '水上舞台', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 11, 
        type: 'spot',
        isMain: false,
        route: 'ancient',
        latitude: 23.3002, 
        longitude: 116.0988,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '节庆广场', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 13, 
        type: 'spot',
        isMain: false,
        route: 'ancient',
        latitude: 23.2995, 
        longitude: 116.0978,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '茶艺馆', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 14, 
        type: 'spot',
        isMain: false,
        route: 'ancient',
        latitude: 23.3010, 
        longitude: 116.0950,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '文艺夜市', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 水街印象段
      { 
        id: 15, 
        type: 'spot',
        isMain: false,
        route: 'waterstreet',
        latitude: 23.2985, 
        longitude: 116.0945,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '德溪园农庄', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 曲艺探索段
      { 
        id: 18, 
        type: 'spot',
        isMain: false,
        route: 'cultural',
        latitude: 23.2950, 
        longitude: 116.0980,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '水上杉林', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      { 
        id: 20, 
        type: 'spot',
        isMain: false,
        route: 'cultural',
        latitude: 23.2940, 
        longitude: 116.0990,
        iconPath: '/images/map-marker-main.png', // 统一使用相同图标
        width: 14, // 统一小尺寸
        height: 18, // 统一小尺寸
        callout: { 
          content: '双忠古庙', 
          color: '#000000', // 纯黑色文字
          fontSize: 8, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', // 纯白色背景
          padding: 4, 
          borderWidth: 1,
          borderColor: '#2D5B27', // 主题绿色边框
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      }
    ],
    // 路线数据 - 彩绘风格路线
    routeLines: []
  },
  
  // 页面加载时执行
  onLoad(options) {
    // 若从首页携带类型参数，直接切换对应分类
    if (options.type) {
      this.setData({ activeTab: options.type });
    }
    // 加载对应分类内容
    const activeTab = this.data.activeTab;
    if (activeTab === 'map') {
      // 地图模式，初始化地图
      this.initMap();
    } else {
      this.loadContent(activeTab);
    }
  },

  onShow() {
    // 设置TabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      });
    }
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
    
    // 检查是否有从首页传递过来的参数
    if (app.globalData.navigationParams && app.globalData.navigationParams.type) {
      const type = app.globalData.navigationParams.type;
      // 如果当前分类与传递的参数不一致，则切换分类
      if (this.data.activeTab !== type) {
        this.setData({ activeTab: type });
        if (type === 'map') {
          this.initMap();
        } else {
        this.loadContent(type);
        }
      }
      // 清除参数，避免重复触发
      app.globalData.navigationParams = null;
    } else if (this.data.activeTab === 'map') {
      // 如果当前是地图模式，确保地图已初始化
      this.initMap();
    }
  },
  
  // 切换分类标签
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    // 切换分类时，如果有搜索关键词，先清空搜索
    this.setData({ 
      activeTab: type,
      searchKeyword: '', // 清空搜索关键词
      showSpotFilterDropdown: false, // 关闭景点筛选下拉菜单
      selectedSpotFilter: '全部景点', // 重置景点筛选条件
      showKnowledgeFilterDropdown: false, // 关闭知识库筛选下拉菜单
      selectedKnowledgeFilter: '全部', // 重置知识库筛选条件
      showActivityFilterDropdown: false, // 关闭活动筛选下拉菜单
      selectedActivityFilter: '全部活动' // 重置活动筛选条件
    });
    // 根据类型加载对应内容
    if (type === 'map') {
      // 地图模式，初始化地图
      this.initMap();
    } else {
      // 列表模式，加载列表内容
    this.loadContent(type);
    }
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
  
  // 初始化地图
  initMap() {
    // 禁用自动调整视野，保持用户设置的缩放级别
    // 地图缩放完全由用户操作控制，不会自动缩放
    console.log('地图初始化完成，缩放级别由用户控制');
    
    // 计算所有景点的中心点，设置为地图初始中心
    // 使景点初始位于地图中心位置，方便用户查看
    this.calculateMapBounds();
    
    // 绘制彩绘路线
    this.drawRouteLines();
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
  
  // 加载分类内容
  loadContent(type) {
    // 显示骨架屏
    this.setData({ isLoading: true });
    
    // 模拟接口请求
    setTimeout(() => {
      let list = [];
      switch (type) {
        case "spot":
          // 景点列表数据（包括所有主景点和小景点）
          list = [
            // 主景点
            { 
              id: 1, 
              name: "南溪古镇", 
              desc: "岭南乌镇，80公里水道环绕", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png", 
              distance: "150km", 
              checkIns: 1520,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=1" 
            },
            { 
              id: 2, 
              name: "兰寨南江文化创意基地", 
              desc: "南江文脉・艺创新生地", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png", 
              distance: "152km",
              checkIns: 980,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=2" 
            },
            { 
              id: 3, 
              name: "大湾古村", 
              desc: "千年古村落", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png", 
              distance: "158km",
              checkIns: 856,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=3" 
            },
            { 
              id: 4, 
              name: "洪山洞自然保护区", 
              desc: "自然生态宝地", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png", 
              distance: "154km",
              checkIns: 642,
              category: "自然生态",
              link: "/pages/spot-detail/spot-detail?id=4" 
            },
            // 小景点 - 古圩盛景段
            { 
              id: 9, 
              name: "大港码头", 
              desc: "南溪古镇重要水运码头，连接水乡交通枢纽", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头3.jpg", 
              distance: "151km",
              checkIns: 420,
              category: "自然生态",
              link: "/pages/spot-detail/spot-detail?id=9" 
            },
            { 
              id: 10, 
              name: "水上舞台", 
              desc: "水乡特色文化表演场地，展现南溪民俗风情", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台2.jpg", 
              distance: "151km",
              checkIns: 380,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=10" 
            },
            { 
              id: 11, 
              name: "节庆广场", 
              desc: "南溪传统节庆活动举办地，体验浓郁地方文化", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场2.jpg", 
              distance: "151km",
              checkIns: 560,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=11" 
            },
            { 
              id: 13, 
              name: "茶艺馆", 
              desc: "品味南溪特色茶文化，体验传统茶艺表演", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆1.jpg", 
              distance: "151km",
              checkIns: 280,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=13" 
            },
            { 
              id: 14, 
              name: "文艺夜市", 
              desc: "南溪水乡夜生活聚集地，品尝地道美食与手工艺品", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市1.jpg", 
              distance: "151km",
              checkIns: 680,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=14" 
            },
            // 水街印象段
            { 
              id: 15, 
              name: "德溪园农庄", 
              desc: "体验田园生活，品尝新鲜农家菜，感受乡村慢生活", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg", 
              distance: "150km",
              checkIns: 350,
              category: "自然生态",
              link: "/pages/spot-detail/spot-detail?id=15" 
            },
            // 曲艺探索段
            { 
              id: 18, 
              name: "水上杉林", 
              desc: "水杉林生态景观，感受自然与人文的和谐之美", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg", 
              distance: "152km",
              checkIns: 520,
              category: "自然生态",
              link: "/pages/spot-detail/spot-detail?id=18" 
            },
            { 
              id: 20, 
              name: "双忠古庙", 
              desc: "历史悠久的古庙，承载南溪深厚的文化底蕴", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙1.jpg", 
              distance: "152km",
              checkIns: 380,
              category: "历史人文",
              link: "/pages/spot-detail/spot-detail?id=20" 
            }
          ];
          
          // 应用景点筛选
          if (this.data.selectedSpotFilter && this.data.selectedSpotFilter !== '全部景点') {
            list = list.filter(item => item.category === this.data.selectedSpotFilter);
          }
          break;
        case "goods":
          // 农产列表数据
          list = [
            { 
              id: 1, 
              name: "登峰村红松茸", 
              desc: "林下种植，营养丰富", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", 
              origin: "登峰村", 
              price: 39.9,
              sales: 256,
              link: "/pages/product-detail/product-detail?id=1" 
            }
          ];
          break;
        case "activity":
          // 活动列表数据
          list = [
            { 
              id: 1, 
              name: "中秋乌篷船巡游", 
              desc: "夜游水乡，赏中秋月色", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lzj.png", 
              time: "9月15日 19:00", 
              place: "大港码头",
              enrollCount: 125,
              category: "水乡活动",
              link: "/pages/activity-detail/activity-detail?id=1" 
            },
            { 
              id: 2, 
              name: "红松茸采摘节", 
              desc: "亲手采摘，体验农耕乐趣", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr.png", 
              time: "10月20日 09:00", 
              place: "登峰村基地",
              enrollCount: 89,
              category: "农业活动",
              link: "/pages/activity-detail/activity-detail?id=2" 
            },
            { 
              id: 3, 
              name: "潮剧表演", 
              desc: "国家级非遗，传统戏曲魅力", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png", 
              time: "每周六 19:30", 
              place: "南溪文化广场",
              enrollCount: 120,
              category: "文化活动",
              link: "/pages/activity-detail/activity-detail?id=3" 
            },
            { 
              id: 4, 
              name: "龙舟竞渡", 
              desc: "传统节日，感受水乡文化", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png", 
              time: "端午节 14:00", 
              place: "南溪水道",
              enrollCount: 300,
              category: "文化活动",
              link: "/pages/activity-detail/activity-detail?id=4" 
            }
          ];
          
          // 应用活动筛选
          if (this.data.selectedActivityFilter && this.data.selectedActivityFilter !== '全部活动') {
            const categoryMap = {
              '文化活动': '文化活动',
              '农业活动': '农业活动',
              '水乡活动': '水乡活动'
            };
            const selectedCategory = categoryMap[this.data.selectedActivityFilter];
            list = list.filter(item => item.category === selectedCategory);
          }
          break;
        case "knowledge":
          // 知识库数据（文化知识库内容）
          // 从文化知识库页面获取数据
          const cultureKnowledge = this.getCultureKnowledgeList();
          list = cultureKnowledge;
          
          // 应用知识库筛选
          if (this.data.selectedKnowledgeFilter && this.data.selectedKnowledgeFilter !== '全部') {
            const categoryMap = {
              '民俗文化': 'custom',
              '古迹遗产': 'heritage',
              '名人故事': 'celebrity'
            };
            const categoryId = categoryMap[this.data.selectedKnowledgeFilter];
            list = list.filter(item => {
              // 根据 id 前缀判断分类
              if (categoryId === 'custom') return item.id.startsWith('custom');
              if (categoryId === 'heritage') return item.id.startsWith('ht');
              if (categoryId === 'celebrity') return item.id.startsWith('cb');
              return true;
            });
          }
          break;
        default:
          // 全部内容（混合展示，按类型区分，包含所有景点和活动）
          list = [
            // 主景点
            { 
              type: "spot", 
              id: "spot-1", 
              name: "南溪古镇", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png", 
              desc: "岭南乌镇",
              distance: "150km",
              checkIns: 1520,
              link: "/pages/spot-detail/spot-detail?id=1" 
            },
            { 
              type: "activity", 
              id: "activity-1", 
              name: "红松茸采摘节", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr.png", 
              desc: "10月20日 09:00",
              time: "10月20日 09:00",
              place: "登峰村基地",
              enrollCount: 89,
              link: "/pages/activity-detail/activity-detail?id=2" 
            },
            { 
              type: "activity", 
              id: "activity-2", 
              name: "中秋乌篷船巡游", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lzj.png", 
              desc: "9月15日 19:00",
              time: "9月15日 19:00",
              place: "大港码头",
              enrollCount: 125,
              link: "/pages/activity-detail/activity-detail?id=1" 
            },
            { 
              type: "spot", 
              id: "spot-2", 
              name: "兰寨南江文化创意基地", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png", 
              desc: "南江文脉・艺创新生地",
              distance: "152km",
              checkIns: 980,
              link: "/pages/spot-detail/spot-detail?id=2" 
            },
            { 
              type: "activity", 
              id: "activity-3", 
              name: "潮剧表演", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png", 
              desc: "每周六 19:30",
              time: "每周六 19:30",
              place: "南溪文化广场",
              enrollCount: 120,
              link: "/pages/activity-detail/activity-detail?id=3" 
            },
            { 
              type: "spot", 
              id: "spot-3", 
              name: "大湾古村", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png", 
              desc: "千年古村落",
              distance: "158km",
              checkIns: 856,
              link: "/pages/spot-detail/spot-detail?id=3" 
            },
            { 
              type: "activity", 
              id: "activity-4", 
              name: "龙舟竞渡", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png", 
              desc: "端午节 14:00",
              time: "端午节 14:00",
              place: "南溪水道",
              enrollCount: 300,
              link: "/pages/activity-detail/activity-detail?id=4" 
            },
            { 
              type: "spot", 
              id: "spot-4", 
              name: "洪山洞自然保护区", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png", 
              desc: "自然生态宝地",
              distance: "154km",
              checkIns: 642,
              link: "/pages/spot-detail/spot-detail?id=4" 
            },
            // 小景点 - 古圩盛景段
            { 
              type: "spot", 
              id: "spot-9", 
              name: "大港码头", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/大港码头3.jpg", 
              desc: "南溪古镇重要水运码头，连接水乡交通枢纽",
              distance: "151km",
              checkIns: 420,
              link: "/pages/spot-detail/spot-detail?id=9" 
            },
            { 
              type: "spot", 
              id: "spot-10", 
              name: "水上舞台", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台2.jpg", 
              desc: "水乡特色文化表演场地，展现南溪民俗风情",
              distance: "151km",
              checkIns: 380,
              link: "/pages/spot-detail/spot-detail?id=10" 
            },
            { 
              type: "spot", 
              id: "spot-11", 
              name: "节庆广场", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场2.jpg", 
              desc: "南溪传统节庆活动举办地，体验浓郁地方文化",
              distance: "151km",
              checkIns: 560,
              link: "/pages/spot-detail/spot-detail?id=11" 
            },
            { 
              type: "spot", 
              id: "spot-13", 
              name: "茶艺馆", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆1.jpg", 
              desc: "品味南溪特色茶文化，体验传统茶艺表演",
              distance: "151km",
              checkIns: 280,
              link: "/pages/spot-detail/spot-detail?id=13" 
            },
            { 
              type: "spot", 
              id: "spot-14", 
              name: "文艺夜市", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市1.jpg", 
              desc: "南溪水乡夜生活聚集地，品尝地道美食与手工艺品",
              distance: "151km",
              checkIns: 680,
              link: "/pages/spot-detail/spot-detail?id=14" 
            },
            // 水街印象段
            { 
              type: "spot", 
              id: "spot-15", 
              name: "德溪园农庄", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg", 
              desc: "体验田园生活，品尝新鲜农家菜，感受乡村慢生活",
              distance: "150km",
              checkIns: 350,
              link: "/pages/spot-detail/spot-detail?id=15" 
            },
            // 曲艺探索段
            { 
              type: "spot", 
              id: "spot-18", 
              name: "水上杉林", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg", 
              desc: "水杉林生态景观，感受自然与人文的和谐之美",
              distance: "152km",
              checkIns: 520,
              link: "/pages/spot-detail/spot-detail?id=18" 
            },
            { 
              type: "spot", 
              id: "spot-20", 
              name: "双忠古庙", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙1.jpg", 
              desc: "历史悠久的古庙，承载南溪深厚的文化底蕴",
              distance: "152km",
              checkIns: 380,
              link: "/pages/spot-detail/spot-detail?id=20" 
            }
          ];
      }
      // 保存原始列表用于搜索
      this.setData({ 
        contentList: list, 
        originalContentList: list,
        isLoading: false 
      });
      
      // 如果有搜索关键词，执行搜索
      if (this.data.searchKeyword) {
        this.performSearch(this.data.searchKeyword);
      }
    }, 500);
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
    wx.navigateTo({ url: link });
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

  
  // 搜索框点击事件
  onSearchClick() {
    this.setData({ showSearchPopup: true });
  },
  
  // 关闭搜索弹窗
  closeSearchPopup() {
    this.setData({ showSearchPopup: false });
  },
  
  // 搜索输入
  onSearchInput(e) {
    const value = e.detail || '';
    this.setData({ searchKeyword: value });
    // 实时搜索
    if (value.trim()) {
      this.performSearch(value);
    } else {
      // 如果清空，恢复原始列表
      this.setData({ contentList: this.data.originalContentList });
    }
  },
  
  // 执行搜索（点击搜索按钮）
  onSearch(e) {
    const keyword = (e.detail && e.detail.value) || this.data.searchKeyword || '';
    if (keyword.trim()) {
      this.performSearch(keyword);
    }
    this.setData({ showSearchPopup: false });
  },
  
  // 清空搜索
  onClearSearch() {
    this.setData({ 
      searchKeyword: '',
      contentList: this.data.originalContentList
    });
  },
  
  // 执行搜索（在页面内搜索）
  performSearch(keyword) {
    if (!keyword || keyword.trim() === '') {
      // 如果关键词为空，显示原始列表
      this.setData({
        contentList: this.data.originalContentList,
        searchKeyword: ''
      });
      return;
    }
    
    const keywordLower = keyword.toLowerCase().trim();
    const { originalContentList } = this.data;
    
    // 过滤匹配的内容
    const filteredList = originalContentList.filter(item => {
      // 搜索名称和描述
      const nameMatch = item.name && item.name.toLowerCase().includes(keywordLower);
      const descMatch = item.desc && item.desc.toLowerCase().includes(keywordLower);
      
      // 只搜索景点和活动
      return (nameMatch || descMatch) && (item.type === 'spot' || item.type === 'activity');
    });
    
    this.setData({
      contentList: filteredList,
      searchKeyword: keyword
    });
  },

  // 地图标记点击事件
  onMarkerTap(e) {
    const markerId = e.detail.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (marker) {
      let link = '';
      // 根据类型跳转到对应详情页
      if (marker.type === 'spot') {
        // 所有景点都跳转到详情页，使用markerId作为id
        link = `/pages/spot-detail/spot-detail?id=${markerId}`;
      } else if (marker.type === 'activity') {
        // 活动跳转映射
        const activityLinks = {
          5: '/pages/activity-detail/activity-detail?id=2', // 红松茸采摘节
          6: '/pages/activity-detail/activity-detail?id=1', // 中秋乌篷船巡游
          7: '/pages/activity-detail/activity-detail?id=3', // 潮剧表演
          8: '/pages/activity-detail/activity-detail?id=4'  // 龙舟竞渡
        };
        link = activityLinks[markerId] || `/pages/activity-detail/activity-detail?id=${markerId}`;
      }
      
      if (link) {
        wx.navigateTo({
          url: link
        });
      } else {
        wx.showToast({
          title: '跳转失败',
          icon: 'none',
          duration: 2000
        });
      }
    }
  },
  
  // 地图区域变化事件
  onRegionChange(e) {
    // 地图视野变化时的回调
    // 只记录用户手动操作导致的缩放和拖动变化，不进行任何自动调整
    // 地图缩放和位置完全由用户操作控制，不会自动恢复
    
    // 如果正在自动调整，忽略此次事件
    if (this.data.isAutoAdjusting) {
      // 延迟重置标志，确保所有自动调整相关的事件都被忽略
      setTimeout(() => {
        this.setData({ isAutoAdjusting: false });
      }, 100);
      return;
    }
    
    if (e.type === 'end') {
      // 用户手动操作结束（拖动、缩放等），更新缩放级别和中心点
      const scale = e.detail.scale;
      const centerLocation = e.detail.centerLocation;
      
      if (scale && scale !== this.data.scale) {
        // 用户主动缩放，更新缩放级别
        // 确保缩放级别在允许范围内
        const validScale = Math.max(this.data.minScale, Math.min(this.data.maxScale, scale));
        
        this.setData({ 
          scale: validScale,
          userInitiatedZoom: true
        });
        console.log('用户手动缩放，缩放级别:', validScale);
      }
      
      // 更新中心点位置（用户拖动地图时）
      // 地图会跟随用户的拖动操作移动位置
      if (centerLocation && centerLocation.latitude && centerLocation.longitude) {
        this.setData({
          latitude: centerLocation.latitude,
          longitude: centerLocation.longitude
        });
        
        // 使用节流减少日志输出（每秒最多一条）
        const now = Date.now()
        if (now - this.data.lastMapLogTime > 1000) {
          console.log('地图中心点已更新（用户拖动）:', centerLocation.latitude, centerLocation.longitude);
          this.setData({ lastMapLogTime: now })
        }
      }
    } else if (e.type === 'begin') {
      // 用户开始操作（拖动、缩放等），标记为用户主动操作
      this.setData({ userInitiatedZoom: true });
    }
  },
  
  // 地图点击事件
  onMapTap(e) {
    // 可以在这里添加地图点击的处理逻辑
    if (this.data.debugMode) {
      console.log('地图点击', e);
    }
  },
  
  // 定位到中心点（仅移动中心点，不改变缩放级别）
  moveToCenter() {
    const mapCtx = wx.createMapContext('guide-map', this);
    // 先获取用户位置
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        // 设置自动调整标志，避免触发缩放更新
        this.setData({ isAutoAdjusting: true });
        
        // 仅移动中心点，不改变缩放级别
        // moveToLocation 会移动中心点但可能改变缩放，我们需要保持当前缩放级别
        this.setData({
          latitude: res.latitude,
          longitude: res.longitude,
          routeStart: {
            lng: res.longitude,
            lat: res.latitude,
            name: '我的位置'
          }
        });
        
        // 使用 moveToLocation 移动中心点
        mapCtx.moveToLocation({
          latitude: res.latitude,
          longitude: res.longitude
        });
        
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
        
        mapCtx.moveToLocation({
          latitude: this.data.latitude,
          longitude: this.data.longitude
        });
        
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
  }
});


