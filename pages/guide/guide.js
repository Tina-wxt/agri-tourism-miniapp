// pages/guide/guide.js
// 页面名称：导览（guide）
// 页面定位：南溪农文旅资源全景导览中心，提供分类查询与详细展示

Page({
  data: {
    // 分类标签配置
    tabs: [
      { type: "all", name: "全部" },
      { type: "spot", name: "景点" },
      { type: "goods", name: "农产" },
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
    isLoading: false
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
  },
  
  // 切换分类标签
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeTab: type });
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
              name: "南溪水乡", 
              desc: "岭南乌镇，80公里水道环绕", 
              img: "https://via.placeholder.com/400x300/2D5B27/FFFFFF?text=南溪水乡", 
              distance: "2.5km", 
              checkIns: 1520,
              link: "/pages/spot-detail/spot-detail?id=1" 
            },
            { 
              id: 2, 
              name: "南岩古寺", 
              desc: "千年古寺，东方玉佛国", 
              img: "https://via.placeholder.com/400x300/45a049/FFFFFF?text=南岩古寺", 
              distance: "3.2km",
              checkIns: 980,
              link: "/pages/spot-detail/spot-detail?id=2" 
            },
            { 
              id: 3, 
              name: "杨石魂故居", 
              desc: "红色教育基地，革命先驱故居", 
              img: "https://via.placeholder.com/400x300/388e3c/FFFFFF?text=杨石魂故居", 
              distance: "1.8km",
              checkIns: 756,
              link: "/pages/spot-detail/spot-detail?id=3" 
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
              img: "https://via.placeholder.com/400x300/D2691E/FFFFFF?text=红松茸", 
              origin: "登峰村", 
              price: 39.9,
              sales: 256,
              link: "/pages/product-detail/product-detail?id=1" 
            },
            { 
              id: 2, 
              name: "水培樱桃番茄", 
              desc: "无土栽培，酸甜可口", 
              img: "https://via.placeholder.com/400x300/FF6347/FFFFFF?text=樱桃番茄", 
              origin: "科技示范基地", 
              price: 29.9,
              sales: 432,
              link: "/pages/product-detail/product-detail?id=2" 
            },
            { 
              id: 3, 
              name: "大陇淮山", 
              desc: "粉质细腻，药食同源", 
              img: "https://via.placeholder.com/400x300/8B4513/FFFFFF?text=大陇淮山", 
              origin: "大陇村", 
              price: 19.9,
              sales: 589,
              link: "/pages/product-detail/product-detail?id=3" 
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
              img: "https://via.placeholder.com/400x300/4A7C47/FFFFFF?text=中秋巡游", 
              time: "9月15日 19:00", 
              place: "大港码头",
              enrollCount: 125,
              link: "/pages/activity-detail/activity-detail?id=1" 
            },
            { 
              id: 2, 
              name: "红松茸采摘节", 
              desc: "亲手采摘，体验农耕乐趣", 
              img: "https://via.placeholder.com/400x300/8B4513/FFFFFF?text=采摘节", 
              time: "10月20日 09:00", 
              place: "登峰村基地",
              enrollCount: 89,
              link: "/pages/activity-detail/activity-detail?id=2" 
            },
            { 
              id: 3, 
              name: "潮剧经典演出", 
              desc: "国家级非遗，传统戏曲魅力", 
              img: "https://via.placeholder.com/400x300/DC143C/FFFFFF?text=潮剧演出", 
              time: "每周六 20:00", 
              place: "南溪文化广场",
              enrollCount: 234,
              link: "/pages/activity-detail/activity-detail?id=3" 
            }
          ];
          break;
        default:
          // 全部内容（混合展示，按类型区分）
          list = [
            { 
              type: "spot", 
              id: "spot-1", 
              name: "南溪水乡", 
              img: "https://via.placeholder.com/400x300/2D5B27/FFFFFF?text=南溪水乡", 
              desc: "岭南乌镇",
              distance: "2.5km",
              checkIns: 1520,
              link: "/pages/spot-detail/spot-detail?id=1" 
            },
            { 
              type: "goods", 
              id: "goods-1", 
              name: "登峰村红松茸", 
              img: "https://via.placeholder.com/400x300/D2691E/FFFFFF?text=红松茸", 
              desc: "39.9元/斤",
              price: 39.9,
              sales: 256,
              link: "/pages/product-detail/product-detail?id=1" 
            },
            { 
              type: "activity", 
              id: "activity-1", 
              name: "中秋乌篷船巡游", 
              img: "https://via.placeholder.com/400x300/4A7C47/FFFFFF?text=中秋巡游", 
              desc: "9月15日 19:00",
              time: "9月15日 19:00",
              place: "大港码头",
              enrollCount: 125,
              link: "/pages/activity-detail/activity-detail?id=1" 
            },
            { 
              type: "spot", 
              id: "spot-2", 
              name: "南岩古寺", 
              img: "https://via.placeholder.com/400x300/45a049/FFFFFF?text=南岩古寺", 
              desc: "千年古寺",
              distance: "3.2km",
              checkIns: 980,
              link: "/pages/spot-detail/spot-detail?id=2" 
            },
            { 
              type: "goods", 
              id: "goods-2", 
              name: "水培樱桃番茄", 
              img: "https://via.placeholder.com/400x300/FF6347/FFFFFF?text=樱桃番茄", 
              desc: "29.9元/斤",
              price: 29.9,
              sales: 432,
              link: "/pages/product-detail/product-detail?id=2" 
            },
            { 
              type: "activity", 
              id: "activity-2", 
              name: "红松茸采摘节", 
              img: "https://via.placeholder.com/400x300/8B4513/FFFFFF?text=采摘节", 
              desc: "10月20日 09:00",
              time: "10月20日 09:00",
              place: "登峰村基地",
              enrollCount: 89,
              link: "/pages/activity-detail/activity-detail?id=2" 
            }
          ];
      }
      this.setData({ contentList: list, isLoading: false });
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
  }
});

