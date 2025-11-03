// pages/scenic/scenic.js
Page({
  data: {
    activeTab: 0, // 0-景点推荐, 1-美食推荐
    tabs: ['景点推荐', '特色美食'],
    
    // 景点列表
    scenicSpots: [
      {
        id: 1,
        name: '南溪古街',
        description: '千年古镇，明清建筑群保存完好',
        image: 'https://via.placeholder.com/750x500/42A5F5/FFFFFF?text=南溪古街',
        tags: ['历史文化', '古建筑', '必打卡'],
        rating: 4.8,
        distance: '1.2km',
        address: '南溪镇中心区',
        openTime: '全天开放',
        checkIns: 5230,
        isHot: true
      },
      {
        id: 2,
        name: '云台山风景区',
        description: '登高望远，云海日出美景如画',
        image: 'https://via.placeholder.com/750x500/5C6BC0/FFFFFF?text=云台山',
        tags: ['自然风光', '登山', '摄影'],
        rating: 4.7,
        distance: '8.5km',
        address: '南溪镇云台村',
        openTime: '6:00-18:00',
        checkIns: 4180
      },
      {
        id: 3,
        name: '南溪文庙',
        description: '明代建筑，文化底蕴深厚，研学胜地',
        image: 'https://via.placeholder.com/750x500/7E57C2/FFFFFF?text=南溪文庙',
        tags: ['文化', '古建', '研学'],
        rating: 4.6,
        distance: '1.8km',
        address: '南溪镇文化街',
        openTime: '9:00-17:00（周一闭馆）',
        checkIns: 2890
      },
      {
        id: 4,
        name: '竹海公园',
        description: '万亩竹林，天然氧吧，适合徒步休闲',
        image: 'https://via.placeholder.com/750x500/66BB6A/FFFFFF?text=竹海公园',
        tags: ['生态', '徒步', '亲子'],
        rating: 4.8,
        distance: '3.5km',
        address: '南溪镇东郊',
        openTime: '8:00-18:00',
        checkIns: 3567,
        isHot: true
      },
      {
        id: 5,
        name: '水乡风情园',
        description: '岭南水乡特色，小桥流水，诗情画意',
        image: 'https://via.placeholder.com/750x500/42A5F5/FFFFFF?text=水乡风情',
        tags: ['水乡', '休闲', '摄影'],
        rating: 4.7,
        distance: '2.1km',
        address: '南溪镇西区',
        openTime: '9:00-17:30',
        checkIns: 1923
      },
      {
        id: 6,
        name: '非遗体验馆',
        description: '展示南溪非遗文化，定期有互动体验活动',
        image: 'https://via.placeholder.com/750x500/EC407A/FFFFFF?text=非遗体验',
        tags: ['非遗', '体验', '研学'],
        rating: 4.7,
        distance: '1.5km',
        address: '南溪镇文化路88号',
        openTime: '9:30-17:00（周一闭馆）',
        checkIns: 2456
      }
    ],
    
    // 美食列表
    foods: [
      {
        id: 101,
        name: '南溪烧鹅',
        description: '传统烧鹅工艺，皮脆肉嫩，远近闻名',
        image: 'https://via.placeholder.com/750x500/FFA726/FFFFFF?text=南溪烧鹅',
        tags: ['必吃', '传统', '招牌'],
        rating: 4.8,
        price: 88,
        shop: '老字号',
        address: '南溪镇美食街18号',
        checkIns: 2340,
        isHot: true
      },
      {
        id: 102,
        name: '南溪豆腐脑',
        description: '百年老店传统工艺，嫩滑爽口',
        image: 'https://via.placeholder.com/750x500/FF9800/FFFFFF?text=豆腐脑',
        tags: ['早餐', '传统', '人气'],
        rating: 4.9,
        price: 12,
        shop: '百年老店',
        address: '南溪镇古街56号',
        checkIns: 1520,
        isHot: true
      },
      {
        id: 103,
        name: '竹筒饭',
        description: '新鲜竹筒蒸制，米香四溢，健康美味',
        image: 'https://via.placeholder.com/750x500/8BC34A/FFFFFF?text=竹筒饭',
        tags: ['特色', '健康', '网红'],
        rating: 4.7,
        price: 28,
        shop: '农家乐',
        address: '南溪镇竹海路12号',
        checkIns: 980
      },
      {
        id: 104,
        name: '艾糍粑',
        description: '传统节日美食，软糯香甜，老少皆宜',
        image: 'https://via.placeholder.com/750x500/4CAF50/FFFFFF?text=艾糍粑',
        tags: ['传统', '小吃', '甜品'],
        rating: 4.6,
        price: 15,
        shop: '阿婆糍粑铺',
        address: '南溪镇古镇街45号',
        checkIns: 756
      },
      {
        id: 105,
        name: '河鲜全席',
        description: '南溪特产河鲜，新鲜美味，营养丰富',
        image: 'https://via.placeholder.com/750x500/26C6DA/FFFFFF?text=河鲜',
        tags: ['河鲜', '特色', '宴请'],
        rating: 4.8,
        price: 198,
        shop: '水乡渔村',
        address: '南溪镇码头路8号',
        checkIns: 1234
      },
      {
        id: 106,
        name: '客家酿豆腐',
        description: '客家特色美食，鲜香可口，营养丰富',
        image: 'https://via.placeholder.com/750x500/FF7043/FFFFFF?text=酿豆腐',
        tags: ['客家', '特色', '健康'],
        rating: 4.7,
        price: 45,
        shop: '客家人家',
        address: '南溪镇美食街32号',
        checkIns: 890
      }
    ]
  },

  onLoad(options) {
    // 根据参数决定默认显示哪个tab
    if (options.tab === 'food') {
      this.setData({ activeTab: 1 })
    }
  },

  // 切换tab
  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index
    })
  },

  // 查看景点详情
  viewScenicDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/scenic-detail/scenic-detail?id=${id}`
    })
  },

  // 查看美食详情
  viewFoodDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/food-detail/food-detail?id=${id}`
    })
  },

  // 导航到景点
  navigateToScenic(e) {
    const { latitude, longitude, name } = e.currentTarget.dataset
    
    wx.openLocation({
      latitude: parseFloat(latitude) || 23.0,
      longitude: parseFloat(longitude) || 113.0,
      name: name,
      scale: 15
    })
  },

  // 打卡
  checkIn(e) {
    const { type, id } = e.currentTarget.dataset
    const listName = type === 'scenic' ? 'scenicSpots' : 'foods'
    const list = this.data[listName]
    const index = list.findIndex(item => item.id === id)
    
    if (index > -1) {
      list[index].checkIns += 1
      this.setData({ [listName]: list })
      
      wx.showToast({
        title: '打卡成功！',
        icon: 'success'
      })
    }
  },

  // 去打卡论坛
  goToForum() {
    wx.navigateTo({
      url: '/pages/forum/forum'
    })
  }
})

