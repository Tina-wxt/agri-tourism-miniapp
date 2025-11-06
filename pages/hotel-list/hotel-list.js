// pages/hotel-list/hotel-list.js
// 页面名称：住宿列表（hotel-list）
// 页面定位：展示南溪特色民宿和酒店，提供预订入口

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 筛选标签
    tabs: [
      { type: 'all', name: '全部' },
      { type: 'hotel', name: '酒店' },
      { type: 'guesthouse', name: '民宿' },
      { type: 'farmhouse', name: '农家乐' }
    ],
    activeTab: 'all',
    
    // 排序方式
    sortType: 'default', // default默认 | price价格 | rating评分 | distance距离
    
    // 住宿列表
    hotelList: [],
    isLoading: false,
    
    // 推荐住宿
    recommendList: [
      {
        id: 'r1',
        name: '普宁•碧辉园',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/bhy1.jpg',
        link: '/pages/hotel-detail/hotel-detail?id=r1'
      },
      {
        id: 'r2',
        name: '登峰村生态民宿',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/dfms1.png',
        link: '/pages/hotel-detail/hotel-detail?id=r2'
      }
    ]
  },
  
  onLoad(options) {
    const type = options.type || 'all';
    this.setData({ activeTab: type });
    this.loadHotels(type);
  },
  
  onShow() {
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
  },
  
  // Tab切换
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeTab: type });
    this.loadHotels(type);
  },
  
  // 排序切换
  sortChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ sortType: type });
    this.sortHotels(type);
  },
  
  // 加载住宿列表
  loadHotels(type) {
    this.setData({ isLoading: true });
    
    setTimeout(() => {
      let list = [];
      
      switch (type) {
        case 'hotel': // 酒店
          list = [
            {
              id: 'h1',
              name: '普宁•碧辉园',
              type: 'hotel',
              img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/bhy1.jpg',
              address: '南溪镇文化路88号',
              distance: '1.2km',
              price: 298,
              originalPrice: 398,
              rating: 4.8,
              reviews: 256,
              tags: ['早餐', '停车', '空调', 'WiFi'],
              features: ['江景房', '24小时热水']
            },
            {
              id: 'h2',
              name: '芸朵S酒店',
              type: 'hotel',
              img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/yd1.jpg',
              address: '南溪镇中山路66号',
              distance: '0.8km',
              price: 168,
              originalPrice: 208,
              rating: 4.5,
              reviews: 432,
              tags: ['早餐', '停车', 'WiFi'],
              features: ['连锁品牌', '交通便利']
            }
          ];
          break;
          
        case 'guesthouse': // 民宿
          list = [
            {
              id: 'g1',
              name: '登峰村生态民宿',
              type: 'guesthouse',
              img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/dfms1.png',
              address: '登峰村生态旅游区',
              distance: '3.5km',
              price: 228,
              originalPrice: 288,
              rating: 4.9,
              reviews: 128,
              tags: ['田园风光', '有机早餐', '免费停车'],
              features: ['独栋小院', '农耕体验']
            },
            {
              id: 'g2',
              name: '新溪古韵民宿',
              type: 'guesthouse',
              img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/xx1.png',
              address: '新溪村古街12号',
              distance: '2.8km',
              price: 198,
              originalPrice: 248,
              rating: 4.7,
              reviews: 89,
              tags: ['传统建筑', '文化体验', 'WiFi'],
              features: ['客家特色', '手工茶艺']
            }
          ];
          break;
          
        case 'farmhouse': // 农家乐
          list = [
            {
              id: 'f1',
              name: '大陇村农家乐',
              type: 'farmhouse',
              img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/njl1.png',
              address: '大陇村淮山种植基地',
              distance: '4.2km',
              price: 128,
              originalPrice: 158,
              rating: 4.6,
              reviews: 167,
              tags: ['农家餐', '采摘', '垂钓'],
              features: ['包吃包住', '亲子活动']
            }
          ];
          break;
          
        default: // 全部
          list = [
            { id: 'h1', name: '普宁•碧辉园', type: 'hotel', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/bhy1.jpg', address: '南溪镇文化路88号', distance: '1.2km', price: 298, originalPrice: 398, rating: 4.8, reviews: 256, tags: ['早餐', '停车', '空调', 'WiFi'], features: ['江景房', '24小时热水'] },
            { id: 'g1', name: '登峰村生态民宿', type: 'guesthouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/dfms1.png', address: '登峰村生态旅游区', distance: '3.5km', price: 228, originalPrice: 288, rating: 4.9, reviews: 128, tags: ['田园风光', '有机早餐', '免费停车'], features: ['独栋小院', '农耕体验'] },
            { id: 'h2', name: '芸朵S酒店', type: 'hotel', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/yd1.jpg', address: '南溪镇中山路66号', distance: '0.8km', price: 168, originalPrice: 208, rating: 4.5, reviews: 432, tags: ['早餐', '停车', 'WiFi'], features: ['连锁品牌', '交通便利'] },
            { id: 'g2', name: '新溪古韵民宿', type: 'guesthouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/xx1.png', address: '新溪村古街12号', distance: '2.8km', price: 198, originalPrice: 248, rating: 4.7, reviews: 89, tags: ['传统建筑', '文化体验', 'WiFi'], features: ['客家特色', '手工茶艺'] },
            { id: 'f1', name: '大陇村农家乐', type: 'farmhouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/njl1.png', address: '大陇村淮山种植基地', distance: '4.2km', price: 128, originalPrice: 158, rating: 4.6, reviews: 167, tags: ['农家餐', '采摘', '垂钓'], features: ['包吃包住', '亲子活动'] }
          ];
      }
      
      this.setData({ 
        hotelList: list,
        isLoading: false 
      });
    }, 300);
  },
  
  // 排序住宿列表
  sortHotels(type) {
    const { hotelList } = this.data;
    let sorted = [...hotelList];
    
    switch (type) {
      case 'price':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'distance':
        sorted.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
        break;
      default:
        // 保持原顺序
        break;
    }
    
    this.setData({ hotelList: sorted });
  },
  
  // 轮播图点击
  bannerClick(e) {
    const { link } = e.currentTarget.dataset;
    wx.navigateTo({ 
      url: link,
      fail: () => {
        wx.showToast({
          title: '住宿详情开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 住宿卡片点击
  hotelClick(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/hotel-detail/hotel-detail?id=${id}`,
      fail: () => {
        wx.showToast({
          title: '住宿详情开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 快速预订
  quickBook(e) {
    const { id } = e.currentTarget.dataset;
    // 跳转到详情页面，不自动弹出弹窗，让用户点击详情页的"立即预订"按钮时才弹出
    wx.navigateTo({
      url: `/pages/hotel-detail/hotel-detail?id=${id}`,
      fail: () => {
        wx.showToast({
          title: '预订功能开发中',
          icon: 'none'
        });
      }
    });
  }
});

