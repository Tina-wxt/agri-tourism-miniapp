// pages/guide/guide.js
// 页面名称：导览（guide）
// 页面定位：南溪农文旅资源全景导览中心，提供分类查询与详细展示

Page({
  data: {
    // 分类标签配置
    tabs: [
      { type: "all", name: "全部" },
      { type: "spot", name: "景点" },
      { type: "activity", name: "活动" }
    ],
    activeTab: "all", // 默认选中全部
    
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
    
    // AR入口配置
    showARButton: true, // 显示AR按钮
    showAIFloat: false, // AI悬浮按钮
    
    // 内容列表数据（默认全部）
    contentList: [],
    isLoading: false,
    
    // 搜索相关
    searchKeyword: '', // 搜索关键词
    originalContentList: [], // 原始内容列表（用于搜索）
    showSearchPopup: false // 是否显示搜索弹窗
  },
  
  // 页面加载时执行
  onLoad(options) {
    // 若从首页携带类型参数，直接切换对应分类
    if (options.type) {
      this.setData({ activeTab: options.type });
    }
    // 加载对应分类内容
    this.loadContent(this.data.activeTab);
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
        this.loadContent(type);
      }
      // 清除参数，避免重复触发
      app.globalData.navigationParams = null;
    }
  },
  
  // 切换分类标签
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    // 切换分类时，如果有搜索关键词，先清空搜索
    this.setData({ 
      activeTab: type,
      searchKeyword: '' // 清空搜索关键词
    });
    // 加载对应分类内容
    this.loadContent(type);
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
          // 景点列表数据
          list = [
            { 
              id: 1, 
              name: "南溪古镇", 
              desc: "岭南乌镇，80公里水道环绕", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png", 
              distance: "2.5km", 
              checkIns: 1520,
              link: "/pages/spot-detail/spot-detail?id=1" 
            },
            { 
              id: 2, 
              name: "兰寨南江文化创意基地", 
              desc: "南江文脉・艺创新生地", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png", 
              distance: "3.2km",
              checkIns: 980,
              link: "/pages/spot-detail/spot-detail?id=2" 
            },
            { 
              id: 3, 
              name: "大湾古村", 
              desc: "千年古村落", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png", 
              distance: "4.5km",
              checkIns: 856,
              link: "/pages/spot-detail/spot-detail?id=3" 
            },
            { 
              id: 4, 
              name: "洪山洞自然保护区", 
              desc: "自然生态宝地", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png", 
              distance: "5.8km",
              checkIns: 642,
              link: "/pages/spot-detail/spot-detail?id=4" 
            }
          ];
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
              link: "/pages/activity-detail/activity-detail?id=4" 
            }
          ];
          break;
        default:
          // 全部内容（混合展示，按类型区分）
          list = [
            { 
              type: "spot", 
              id: "spot-1", 
              name: "南溪古镇", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png", 
              desc: "岭南乌镇",
              distance: "2.5km",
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
              distance: "3.2km",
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
              id: "spot-3", 
              name: "大湾古村", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png", 
              desc: "千年古村落",
              distance: "4.5km",
              checkIns: 856,
              link: "/pages/spot-detail/spot-detail?id=3" 
            },
            { 
              type: "spot", 
              id: "spot-4", 
              name: "洪山洞自然保护区", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png", 
              desc: "自然生态宝地",
              distance: "5.8km",
              checkIns: 642,
              link: "/pages/spot-detail/spot-detail?id=4" 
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
  
  // AR功能启动事件
  arClick() {
    wx.showToast({
      title: 'AR功能开发中',
      icon: 'none'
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
  }
});

