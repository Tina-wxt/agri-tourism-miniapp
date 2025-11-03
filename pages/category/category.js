// pages/category/category.js
// 页面名称：商城（mall）
// 页面定位：南溪特色农产品交易核心场景，实现浏览、选购、下单全流程

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 分类导航配置
    categoryList: [
      { type: "all", name: "全部农产", icon: "🛒" },
      { type: "fungus", name: "菌菇类", icon: "🍄" },
      { type: "fruit", name: "瓜果类", icon: "🍉" },
      { type: "vegetable", name: "蔬菜类", icon: "🥬" },
      { type: "gift", name: "礼盒类", icon: "🎁" }
    ],
    activeCategory: "all", // 默认选中全部
    isLoading: false,
    
    // 促销活动配置
    promotionBanner: {
      url: "https://via.placeholder.com/710x120/2D5B27/FFFFFF?text=产地直供+满100减30",
      text: "产地直供 满100减30",
      link: "/pages/promotion/promotion"
    },
    
    // 商品列表数据
    goodsList: [],
    
    // 推荐专区数据（游玩伴手礼）
    giftList: [
      { 
        id: 'g1', 
        name: "南溪农产大礼盒", 
        img: "https://via.placeholder.com/400x400/2D5B27/FFFFFF?text=大礼盒", 
        price: 128,
        origin: "博源文旅",
        tag: "热销",
        stock: 50
      },
      { 
        id: 'g2', 
        name: "红松茸精品礼盒", 
        img: "https://via.placeholder.com/400x400/8B4513/FFFFFF?text=松茸礼盒", 
        price: 88,
        origin: "登峰村",
        tag: "新品",
        stock: 30
      },
      { 
        id: 'g3', 
        name: "南溪土特产组合", 
        img: "https://via.placeholder.com/400x400/FF9800/FFFFFF?text=土特产", 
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
    // 加载商品列表
    this.loadGoods(this.data.activeCategory);
    // 加载购物车数量
    this.loadCartNum();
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
    // 更新购物车数量
    this.loadCartNum();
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
    // 加载对应分类商品
    this.loadGoods(type);
  },
  
  // 加载商品列表
  loadGoods(type) {
    this.setData({ isLoading: true });
    
    // 模拟接口请求
    setTimeout(() => {
      let list = [];
      switch (type) {
        case "fungus": // 菌菇类
          list = [
            { 
              id: 'f1', 
              name: "登峰村红松茸", 
              img: "https://via.placeholder.com/400x400/D2691E/FFFFFF?text=红松茸", 
              origin: "登峰村基地", 
              price: 39.9, 
              stock: 50,
              sales: 256
            },
            { 
              id: 'f2', 
              name: "林下香菇", 
              img: "https://via.placeholder.com/400x400/8B4513/FFFFFF?text=香菇", 
              origin: "洪山洞村", 
              price: 25.9, 
              stock: 100,
              sales: 432
            },
            { 
              id: 'f3', 
              name: "野生黑木耳", 
              img: "https://via.placeholder.com/400x400/000000/FFFFFF?text=黑木耳", 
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
              img: "https://via.placeholder.com/400x400/FF6347/FFFFFF?text=樱桃番茄", 
              origin: "科技示范基地", 
              price: 29.9, 
              stock: 80,
              sales: 567
            },
            { 
              id: 'fr2', 
              name: "麒麟西瓜", 
              img: "https://via.placeholder.com/400x400/90EE90/FFFFFF?text=麒麟西瓜", 
              origin: "新溪村", 
              price: 35.9, 
              stock: 30,
              sales: 234
            },
            { 
              id: 'fr3', 
              name: "荔枝", 
              img: "https://via.placeholder.com/400x400/DC143C/FFFFFF?text=荔枝", 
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
              img: "https://via.placeholder.com/400x400/D2B48C/FFFFFF?text=大陇淮山", 
              origin: "大陇村", 
              price: 19.9, 
              stock: 120,
              sales: 892
            },
            { 
              id: 'v2', 
              name: "南溪姜薯", 
              img: "https://via.placeholder.com/400x400/CD853F/FFFFFF?text=姜薯", 
              origin: "篮兜村", 
              price: 22.9, 
              stock: 60,
              sales: 445
            },
            { 
              id: 'v3', 
              name: "有机芥蓝", 
              img: "https://via.placeholder.com/400x400/228B22/FFFFFF?text=芥蓝", 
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
        default: // 全部农产
          list = [
            { id: 'f1', name: "登峰村红松茸", img: "https://via.placeholder.com/400x400/D2691E/FFFFFF?text=红松茸", origin: "登峰村基地", price: 39.9, stock: 50, sales: 256 },
            { id: 'fr1', name: "水培樱桃番茄", img: "https://via.placeholder.com/400x400/FF6347/FFFFFF?text=樱桃番茄", origin: "科技示范基地", price: 29.9, stock: 80, sales: 567 },
            { id: 'v1', name: "大陇淮山", img: "https://via.placeholder.com/400x400/D2B48C/FFFFFF?text=大陇淮山", origin: "大陇村", price: 19.9, stock: 120, sales: 892 },
            { id: 'g1', name: "南溪农产大礼盒", img: "https://via.placeholder.com/400x400/2D5B27/FFFFFF?text=大礼盒", origin: "博源文旅", price: 128, stock: 50, tag: "热销", sales: 123 },
            { id: 'f2', name: "林下香菇", img: "https://via.placeholder.com/400x400/8B4513/FFFFFF?text=香菇", origin: "洪山洞村", price: 25.9, stock: 100, sales: 432 },
            { id: 'fr2', name: "麒麟西瓜", img: "https://via.placeholder.com/400x400/90EE90/FFFFFF?text=麒麟西瓜", origin: "新溪村", price: 35.9, stock: 30, sales: 234 }
          ];
      }
      this.setData({ goodsList: list, isLoading: false });
    }, 500);
  },
  
  // 加载购物车数量
  loadCartNum() {
    const cart = wx.getStorageSync('cart') || [];
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    this.setData({ cartNum: count });
  },
  
  // 加入购物车
  addCart(e) {
    const { id, name, img, price } = e.currentTarget.dataset;
    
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
            images: [img],
            spec: '500g/份'
          });
        }
        
        wx.setStorageSync('cart', cart);
        
        // 更新购物车数量
        this.loadCartNum();
        
        wx.showToast({ 
          title: `已加入${num}斤到购物车`,
          icon: 'success'
        });
      }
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
      url: '/pages/search/search',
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
  }
});
