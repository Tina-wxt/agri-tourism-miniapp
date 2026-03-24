// pages/hotel-list/hotel-list.js
// 页面名称：住宿列表（hotel-list）
// 页面定位：展示南溪特色民宿和酒店，提供预订入口

const DataService = require('../../utils/dataService')

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 筛选弹窗
    showFilterModal: false,
    
    // 筛选选项
    filterTypes: [
      { type: 'all', name: '全部' },
      { type: 'hotel', name: '酒店' },
      { type: 'guesthouse', name: '民宿' },
      { type: 'farmhouse', name: '农家乐' }
    ],
    selectedFilterType: 'all',
    
    // 价格区间
    minPrice: '',
    maxPrice: '',
    
    // 评分选项
    ratingOptions: [
      { value: '', label: '全部' },
      { value: '4.5', label: '4.5分以上' },
      { value: '4.0', label: '4.0分以上' },
      { value: '3.5', label: '3.5分以上' }
    ],
    selectedRating: '',
    
    // 原始数据（用于筛选）
    allHotels: [],
    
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
    this.loadHotels('all');
  },
  
  onShow() {
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
  },
  
  // 打开酒店订单列表
  openHotelOrders() {
    wx.navigateTo({
      url: '/pages/hotel-order-list/hotel-order-list',
      fail: () => {
        wx.showToast({
          title: '页面加载失败',
          icon: 'none'
        });
      }
    });
  },
  
  // 打开筛选弹窗
  openFilter() {
    this.setData({ showFilterModal: true });
  },
  
  // 关闭筛选弹窗
  closeFilter() {
    this.setData({ showFilterModal: false });
  },
  
  // 选择筛选类型
  selectFilterType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ selectedFilterType: type });
  },
  
  // 最低价输入
  onMinPriceInput(e) {
    this.setData({ minPrice: e.detail.value });
  },
  
  // 最高价输入
  onMaxPriceInput(e) {
    this.setData({ maxPrice: e.detail.value });
  },
  
  // 选择评分
  selectRating(e) {
    const rating = e.currentTarget.dataset.rating;
    this.setData({ selectedRating: rating });
  },
  
  // 重置筛选
  resetFilter() {
    this.setData({
      selectedFilterType: 'all',
      minPrice: '',
      maxPrice: '',
      selectedRating: ''
    });
    this.applyFilter();
  },
  
  // 应用筛选
  applyFilter() {
    const { allHotels, selectedFilterType, minPrice, maxPrice, selectedRating } = this.data;
    
    let filtered = [...allHotels];
    
    // 类型筛选
    if (selectedFilterType !== 'all') {
      filtered = filtered.filter(item => item.type === selectedFilterType);
    }
    
    // 价格筛选
    if (minPrice) {
      filtered = filtered.filter(item => item.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter(item => item.price <= parseFloat(maxPrice));
    }
    
    // 评分筛选
    if (selectedRating) {
      filtered = filtered.filter(item => item.rating >= parseFloat(selectedRating));
    }
    
    this.setData({ 
      hotelList: filtered,
      showFilterModal: false 
    });
  },
  
  // 加载住宿列表（从云数据库加载）
  async loadHotels() {
    this.setData({ isLoading: true });
    
    try {
      // 从云数据库查询住宿数据
      console.log('开始查询住宿数据...')
      const result = await DataService.getHotels({ pageSize: 50 })
      
      console.log('查询住宿成功:', result.data.length)
      
      if (result.data && result.data.length > 0) {
        const normalizedList = result.data.map((item) => {
          const cover = item.img || item.image || item.cover || item.coverImg || (Array.isArray(item.images) ? item.images[0] : '') || 'https://dummyimage.com/600x400/f5f5f5/999999&text=%E6%9A%82%E6%97%A0%E5%9B%BE%E7%89%87'
          const tags = Array.isArray(item.tags)
            ? item.tags
            : String(item.tags || '').split(/[,，]/).map(t => t.trim()).filter(Boolean)
          return {
            ...item,
            img: cover,
            tags,
            reviews: item.reviews || item.reviewCount || 0,
            rating: item.rating || 4.5,
            distance: item.distance || '',
            type: item.type || 'hotel'
          }
        })

        this.setData({ 
          hotelList: normalizedList,
          allHotels: normalizedList, // 保存原始数据用于筛选
          isLoading: false 
        });
      } else {
        // 如果云端没数据，使用本地mock数据
        console.log('云端无数据，使用本地数据')
        this.loadLocalHotels()
      }
    } catch (error) {
      console.error('查询住宿失败:', error)
      // 降级：使用本地mock数据
      console.log('降级使用本地数据')
      this.loadLocalHotels()
    }
  },
  
  // 加载本地住宿数据（降级方案）
  loadLocalHotels() {
    // 加载所有住宿数据
    // 注意：价格应该与酒店详情页的房型最低价格保持一致
    const list = [
      { id: 'h1', name: '普宁•碧辉园', type: 'hotel', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/bhy1.jpg', address: '南溪镇文化路88号', distance: '150km', price: 398, originalPrice: 888, rating: 4.8, reviews: 256, tags: ['早餐', '停车', '空调', 'WiFi'], features: ['江景房', '24小时热水'] },
      { id: 'g1', name: '登峰村生态民宿', type: 'guesthouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/dfms1.png', address: '登峰村生态旅游区', distance: '150km', price: 288, originalPrice: 1288, rating: 4.9, reviews: 128, tags: ['田园风光', '有机早餐', '免费停车'], features: ['独栋小院', '农耕体验'] },
      { id: 'h2', name: '芸朵S酒店', type: 'hotel', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/yd1.jpg', address: '南溪镇中山路66号', distance: '150km', price: 298, originalPrice: 688, rating: 4.5, reviews: 432, tags: ['早餐', '停车', 'WiFi'], features: ['连锁品牌', '交通便利'] },
      { id: 'g2', name: '新溪古韵民宿', type: 'guesthouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/xx1.png', address: '新溪村古街12号', distance: '150km', price: 28, originalPrice: 1388, rating: 4.7, reviews: 89, tags: ['传统建筑', '文化体验', 'WiFi'], features: ['客家特色', '手工茶艺'] },
      { id: 'f1', name: '大陇村农家乐', type: 'farmhouse', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/hotels/njl1.png', address: '大陇村淮山种植基地', distance: '150km', price: 288, originalPrice: 328, rating: 4.6, reviews: 167, tags: ['农家餐', '采摘', '垂钓'], features: ['包吃包住', '亲子活动'] }
    ];
    
    this.setData({ 
      hotelList: list,
      allHotels: list, // 保存原始数据用于筛选
      isLoading: false 
    });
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
  },
  
  // 返回上一页
  navigateBack() {
    wx.navigateBack({
      delta: 1
    });
  }
});

