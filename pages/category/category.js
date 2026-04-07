// pages/category/category.js
// 页面名称：商城（mall）
// 页面定位：南溪特色农产品交易核心场景，实现浏览、选购、下单全流程

const DataService = require('../../utils/dataService')

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 搜索相关
    searchKeyword: "",
    isSearching: false,
    
    // 分类导航配置（将从云数据库加载）
    categoryList: [],
    categoryListFallback: [
      { type: "all", name: "全部农产", icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/个人界面图标/全部农产.png", activeIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/我的界面图标/全部农产选中.png" },
      { type: "fungus", name: "菌菇类", icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/个人界面图标/菌菇类.png", activeIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/我的界面图标/菌菇类选中.png" },
      { type: "fruit", name: "瓜果类", icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/个人界面图标/瓜果类.png", activeIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/我的界面图标/瓜果类选中.png" },
      { type: "vegetable", name: "蔬菜类", icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/个人界面图标/蔬菜类.png", activeIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/我的界面图标/蔬菜类选中.png" },
      { type: "gift", name: "礼盒类", icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/个人界面图标/礼盒类.png", activeIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/我的界面图标/礼盒类选中.png" }
    ],
    activeCategory: "all", // 默认选中全部
    isLoading: false,
    
    // 促销活动配置
    promotionBanner: {
      url: "",
      text: "产地直供 满100减30",
      link: "/pages/coupon/coupon"
    },
    
    // 商品列表数据
    goodsList: [],
    
    // 推荐专区数据（游玩伴手礼）
    giftList: [
      { 
        id: 'g1', 
        name: "南溪农产大礼盒", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/dlh1.jpg", 
        price: 128,
        origin: "博源文旅",
        tag: "热销",
        stock: 50
      },
      { 
        id: 'g2', 
        name: "红松茸精品礼盒", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/hsrlh1.png", 
        price: 88,
        origin: "登峰村",
        tag: "新品",
        stock: 30
      },
      { 
        id: 'g3', 
        name: "南溪土特产组合", 
        img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/ttc1.png", 
        price: 158,
        origin: "博源文旅",
        tag: "热销",
        stock: 20
      }
    ],
    
    // 购物车配置
    cartNum: 0, // 购物车商品数量
    showCartBtn: false // 底部结算按钮显示状态
  },
  
  // 页面加载时执行
  onLoad() {
    // 加载分类
    this.loadCategories();
    // 加载商品列表
    this.loadGoods(this.data.activeCategory);
    // 加载购物车数量
    this.loadCartNum();
  },
  
  onShow() {
    // 设置TabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 3
      });
    }
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
    // 更新购物车数量
    this.loadCartNum();
  },

  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({
      url: '/pages/index/index'
    });
  },
  
  // 页面滚动监听
  onPageScroll(e) {
    const scrollTop = e.scrollTop;
    // 滚动高度超过300rpx时显示按钮
    this.setData({ 
      showCartBtn: scrollTop > 300 
    });
  },
  
  // 切换分类
  categoryChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeCategory: type });
    // 加载对应分类商品，传入当前搜索关键词
    this.loadGoods(type, this.data.searchKeyword);
  },
  
  // 加载分类列表
  async loadCategories() {
    try {
      const result = await DataService.getCategories();
      console.log('分类数据加载成功:', result.data.length);
      
      // 确保分类顺序正确：全部农产 → 菌菇类 → 瓜果类 → 蔬菜类 → 礼盒类
      this.setData({
        categoryList: this.data.categoryListFallback
      });
    } catch (error) {
      console.error('加载分类失败:', error);
      // 降级：使用本地分类
      this.setData({
        categoryList: this.data.categoryListFallback
      });
    }
  },
  
  // 加载商品列表
  async loadGoods(type) {
    this.setData({ isLoading: true });
    
    try {
      // 从云数据库获取商品
      const query = { 
        pageSize: 100  // 获取全部商品
      };
      
      // 根据分类筛选
      if (type && type !== 'all') {
        query.filter = { category: type };
      }
      
      const result = await DataService.getProducts(query);
      console.log('商品数据加载成功:', result.data.length, '分类:', type);
      
      // 如果是"全部"分类，过滤掉礼盒类商品（礼盒只在"礼盒手礼"分类显示）
      let goodsList = result.data || [];
      if (type === 'all') {
        goodsList = goodsList.filter(item => item.category !== 'gift');
        console.log('过滤后商品数量:', goodsList.length);
      }
      
      this.setData({
        goodsList: goodsList,
        isLoading: false
      });
      
    } catch (error) {
      console.error('加载商品失败:', error);
      
      // 降级：使用硬编码数据
      setTimeout(() => {
      let list = [];
      switch (type) {
        case "fungus": // 菌菇类
          list = [
            { 
              id: 'f1', 
              name: "登峰村红松茸", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", 
              origin: "登峰村基地", 
              price: 39.9, 
              stock: 50,
              sales: 256
            },
            { 
              id: 'f2', 
              name: "林下香菇", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg", 
              origin: "洪山洞村", 
              price: 25.9, 
              stock: 100,
              sales: 432
            },
            { 
              id: 'f3', 
              name: "野生黑木耳", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr1.jpg", 
              origin: "大陇村", 
              price: 32.9, 
              stock: 80,
              sales: 189
            }
          ];
          break;
        case "fruit": // 瓜果类
          list = [
            { 
              id: 'fr1', 
              name: "水培樱桃番茄", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png", 
              origin: "科技示范基地", 
              price: 29.9, 
              stock: 80,
              sales: 567
            },
            { 
              id: 'fr2', 
              name: "麒麟西瓜", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png", 
              origin: "新溪村", 
              price: 35.9, 
              stock: 30,
              sales: 234
            },
            { 
              id: 'fr3', 
              name: "荔枝", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1lz.png", 
              origin: "南溪镇", 
              price: 28.9, 
              stock: 60,
              sales: 678
            }
          ];
          break;
        case "vegetable": // 蔬菜类
          list = [
            { 
              id: 'v1', 
              name: "大陇淮山", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg", 
              origin: "大陇村", 
              price: 19.9, 
              stock: 120,
              sales: 892
            },
            { 
              id: 'v2', 
              name: "南溪姜薯", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png", 
              origin: "篮兜村", 
              price: 22.9, 
              stock: 60,
              sales: 445
            },
            { 
              id: 'v3', 
              name: "有机芥蓝", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1jl.png", 
              origin: "科技示范基地", 
              price: 15.9, 
              stock: 90,
              sales: 356
            }
          ];
          break;
        case "gift": // 礼盒类
          list = this.data.giftList;
          break;
        default: // 全部农产（不包含礼盒）
          list = [
            { id: 'f1', name: "登峰村红松茸", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", origin: "登峰村基地", price: 39.9, stock: 50, sales: 256 },
            { id: 'fr1', name: "水培樱桃番茄", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png", origin: "科技示范基地", price: 29.9, stock: 80, sales: 567 },
            { id: 'v1', name: "大陇淮山", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg", origin: "大陇村", price: 19.9, stock: 120, sales: 892 },
            { id: 'f2', name: "林下香菇", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg", origin: "洪山洞村", price: 25.9, stock: 100, sales: 432 },
            { id: 'fr2', name: "麒麟西瓜", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png", origin: "新溪村", price: 35.9, stock: 30, sales: 234 },
            { id: 'v2', name: "南溪姜薯", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png", origin: "篮兜村", price: 22.9, stock: 60, sales: 445 }
          ];
      }
      this.setData({ goodsList: list, isLoading: false });
      }, 500);
    }
  },
  
  // 加载购物车数量
  loadCartNum() {
    const cart = wx.getStorageSync('cart') || [];
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    this.setData({ cartNum: count });
  },
  
  // 加入购物车
  addCart(e) {
    const { id } = e.currentTarget.dataset;
    // catchtap 已经自动阻止冒泡，不需要手动调用 stopPropagation
    
    // 跳转到商品详情页，并自动打开购买弹窗（加入购物车模式）
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${id}&action=addCart&autoOpen=1`
    });
  },
  
  // 快速购买（长按）
  quickBuy(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${id}&quickBuy=1`
    });
  },
  
  // 促销海报点击
  promotionClick() {
    wx.showToast({
      title: '促销活动开发中',
      icon: 'none'
    });
  },
  
  // 去购物车结算
  goToCart() {
    if (this.data.cartNum === 0) {
      wx.showToast({
        title: '购物车是空的',
        icon: 'none'
      });
      return;
    }
    wx.navigateTo({ url: "/pages/cart/cart" });
  },
  
  // 去搜索页面
  goToSearch() {
    wx.navigateTo({
      url: '/pages/global-search/global-search',
      fail: () => {
        wx.showToast({
          title: '搜索功能开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 去订单页面
  goToOrders() {
    wx.navigateTo({
      url: '/pages/order-list/order-list',
      fail: () => {
        wx.showToast({
          title: '订单功能开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 商品卡片点击
  goodsClick(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({ 
      url: `/pages/product-detail/product-detail?id=${id}`,
      fail: () => {
        wx.showToast({
          title: '商品详情开发中',
          icon: 'none'
        });
      }
    });
  },

  // 搜索相关方法
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  onSearchFocus() {
    // 可以在这里添加搜索历史记录等功能
  },

  onSearchBlur() {
    // 可以在这里添加搜索建议等功能
  },

  // 执行搜索
  performSearch() {
    const keyword = this.data.searchKeyword.trim();
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      });
      return;
    }

    this.setData({ isSearching: true });
    
    // 调用加载商品的方法，并传入搜索关键词
    this.loadGoods(this.data.activeCategory, keyword);
  },

  // 加载商品列表（支持搜索）
  async loadGoods(type, keyword) {
    this.setData({ isLoading: true });
    
    try {
      // 从云数据库获取商品
      const query = { 
        pageSize: 100  // 获取全部商品
      };
      
      // 根据分类筛选
      if (type && type !== 'all') {
        query.filter = { category: type };
      }
      
      const result = await DataService.getProducts(query);
      console.log('商品数据加载成功:', result.data.length, '分类:', type);
      
      // 如果是"全部"分类，过滤掉礼盒类商品（礼盒只在"礼盒手礼"分类显示）
      let goodsList = result.data || [];
      if (type === 'all') {
        goodsList = goodsList.filter(item => item.category !== 'gift');
        console.log('过滤后商品数量:', goodsList.length);
      }
      
      // 如果有关键词，进行搜索过滤
      if (keyword) {
        const lowerKeyword = keyword.toLowerCase();
        goodsList = goodsList.filter(item => 
          item.name.toLowerCase().includes(lowerKeyword) ||
          (item.origin && item.origin.toLowerCase().includes(lowerKeyword)) ||
          (item.description && item.description.toLowerCase().includes(lowerKeyword))
        );
        console.log('搜索后商品数量:', goodsList.length);
      }
      
      this.setData({
        goodsList: goodsList,
        isLoading: false,
        isSearching: false
      });
      
    } catch (error) {
      console.error('加载商品失败:', error);
      
      // 降级：使用硬编码数据
      setTimeout(() => {
      let list = [];
      switch (type) {
        case "fungus": // 菌菇类
          list = [
            { 
              id: 'f1', 
              name: "登峰村红松茸", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", 
              origin: "登峰村基地", 
              price: 39.9, 
              stock: 50,
              sales: 256
            },
            { 
              id: 'f2', 
              name: "林下香菇", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg", 
              origin: "洪山洞村", 
              price: 25.9, 
              stock: 100,
              sales: 432
            },
            { 
              id: 'f3', 
              name: "野生黑木耳", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr1.jpg", 
              origin: "大陇村", 
              price: 32.9, 
              stock: 80,
              sales: 189
            }
          ];
          break;
        case "fruit": // 瓜果类
          list = [
            { 
              id: 'fr1', 
              name: "水培樱桃番茄", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png", 
              origin: "科技示范基地", 
              price: 29.9, 
              stock: 80,
              sales: 567
            },
            { 
              id: 'fr2', 
              name: "麒麟西瓜", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png", 
              origin: "新溪村", 
              price: 35.9, 
              stock: 30,
              sales: 234
            },
            { 
              id: 'fr3', 
              name: "荔枝", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1lz.png", 
              origin: "南溪镇", 
              price: 28.9, 
              stock: 60,
              sales: 678
            }
          ];
          break;
        case "vegetable": // 蔬菜类
          list = [
            { 
              id: 'v1', 
              name: "大陇淮山", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg", 
              origin: "大陇村", 
              price: 19.9, 
              stock: 120,
              sales: 892
            },
            { 
              id: 'v2', 
              name: "南溪姜薯", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png", 
              origin: "篮兜村", 
              price: 22.9, 
              stock: 60,
              sales: 445
            },
            { 
              id: 'v3', 
              name: "有机芥蓝", 
              img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1jl.png", 
              origin: "科技示范基地", 
              price: 15.9, 
              stock: 90,
              sales: 356
            }
          ];
          break;
        case "gift": // 礼盒类
          list = this.data.giftList;
          break;
        default: // 全部农产（不包含礼盒）
          list = [
            { id: 'f1', name: "登峰村红松茸", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png", origin: "登峰村基地", price: 39.9, stock: 50, sales: 256 },
            { id: 'fr1', name: "水培樱桃番茄", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png", origin: "科技示范基地", price: 29.9, stock: 80, sales: 567 },
            { id: 'v1', name: "大陇淮山", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg", origin: "大陇村", price: 19.9, stock: 120, sales: 892 },
            { id: 'f2', name: "林下香菇", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg", origin: "洪山洞村", price: 25.9, stock: 100, sales: 432 },
            { id: 'fr2', name: "麒麟西瓜", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png", origin: "新溪村", price: 35.9, stock: 30, sales: 234 },
            { id: 'v2', name: "南溪姜薯", img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png", origin: "篮兜村", price: 22.9, stock: 60, sales: 445 }
          ];
      }
      
      // 如果有关键词，对硬编码数据进行搜索过滤
      if (keyword) {
        const lowerKeyword = keyword.toLowerCase();
        list = list.filter(item => 
          item.name.toLowerCase().includes(lowerKeyword) ||
          (item.origin && item.origin.toLowerCase().includes(lowerKeyword))
        );
      }
      
      this.setData({ goodsList: list, isLoading: false, isSearching: false });
      }, 500);
    }
  }
});
