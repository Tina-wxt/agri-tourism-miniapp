// pages/heritage/heritage.js
const DataService = require('../../utils/dataService')

Page({
  data: {
    activeTab: 0, // 0-文化宣传, 1-非遗活动, 2-非遗商品
    tabs: ['文化展示', '活动预告', '非遗商品'],
    
    // 加载状态
    isLoading: false,
    
    // 非遗文化项目（将从云数据库加载）
    cultures: [],
    culturesLocal: [
      {
        id: 1,
        name: '蜀绣',
        subtitle: '国家级非物质文化遗产',
        description: '蜀绣又称川绣，是中国四大名绣之一。以其明丽清秀的色彩和精湛细腻的针法著称于世。',
        image: 'https://via.placeholder.com/750x500/E91E63/FFFFFF?text=蜀绣',
        tags: ['国家级', '传统技艺', '四大名绣'],
        masterInfo: {
          name: '刘老师',
          title: '蜀绣传承人',
          years: 30
        }
      },
      {
        id: 2,
        name: '竹编',
        subtitle: '省级非物质文化遗产',
        description: '南溪竹编工艺历史悠久，以精巧的编织技法和实用美观的特点而闻名。',
        image: 'https://via.placeholder.com/750x500/4CAF50/FFFFFF?text=竹编',
        tags: ['省级', '传统工艺', '实用艺术'],
        masterInfo: {
          name: '张师傅',
          title: '竹编工艺传承人',
          years: 25
        }
      },
      {
        id: 3,
        name: '龙舟竞渡',
        subtitle: '市级非物质文化遗产',
        description: '南溪龙舟竞渡有着悠久的历史，每年端午节都会举行盛大的龙舟赛。',
        image: 'https://via.placeholder.com/750x500/2196F3/FFFFFF?text=龙舟',
        tags: ['市级', '传统体育', '节日民俗'],
        masterInfo: {
          name: '李教练',
          title: '龙舟队教练',
          years: 15
        }
      }
    ],
    
    // 非遗活动
    activities: [
      {
        id: 101,
        title: '蜀绣体验课',
        subtitle: '零基础也能学会的传统技艺',
        date: '2024-02-15',
        time: '14:00-16:00',
        location: '非遗文化馆',
        price: 88,
        capacity: 20,
        enrolled: 15,
        image: 'https://via.placeholder.com/750x400/E91E63/FFFFFF?text=蜀绣课',
        status: '报名中',
        teacher: '刘老师'
      },
      {
        id: 102,
        title: '竹编工艺工作坊',
        subtitle: '亲手编制属于你的竹艺品',
        date: '2024-02-18',
        time: '10:00-12:00',
        location: '竹林工作室',
        price: 68,
        capacity: 15,
        enrolled: 12,
        image: 'https://via.placeholder.com/750x400/4CAF50/FFFFFF?text=竹编坊',
        status: '报名中',
        teacher: '张师傅'
      },
      {
        id: 103,
        title: '非遗文化节',
        subtitle: '南溪非遗大集合',
        date: '2024-03-01',
        time: '全天',
        location: '南溪古镇',
        price: 0,
        capacity: 999,
        enrolled: 523,
        image: 'https://via.placeholder.com/750x400/FF9800/FFFFFF?text=文化节',
        status: '报名中',
        teacher: '多位传承人'
      }
    ],
    
    // 非遗商品
    products: [
      {
        id: 201,
        name: '蜀绣装饰画《熊猫戏竹》',
        price: 1280,
        originalPrice: 1680,
        image: 'https://via.placeholder.com/400x400/E91E63/FFFFFF?text=熊猫戏竹',
        sales: 156,
        stock: 23,
        tags: ['纯手工', '大师作品', '收藏级'],
        isNew: true
      },
      {
        id: 202,
        name: '竹编果篮',
        price: 138,
        originalPrice: 198,
        image: 'https://via.placeholder.com/400x400/4CAF50/FFFFFF?text=竹编果篮',
        sales: 423,
        stock: 56,
        tags: ['实用', '环保', '手工'],
        isHot: true
      },
      {
        id: 203,
        name: '蜀绣丝巾',
        price: 588,
        originalPrice: 788,
        image: 'https://via.placeholder.com/400x400/9C27B0/FFFFFF?text=蜀绣丝巾',
        sales: 234,
        stock: 34,
        tags: ['时尚', '送礼', '真丝']
      },
      {
        id: 204,
        name: '竹编茶具套装',
        price: 268,
        originalPrice: 368,
        image: 'https://via.placeholder.com/400x400/FF5722/FFFFFF?text=茶具',
        sales: 189,
        stock: 45,
        tags: ['茶道', '手工', '礼品']
      },
      {
        id: 205,
        name: '蜀锦手机壳',
        price: 128,
        originalPrice: 168,
        image: 'https://via.placeholder.com/400x400/9C27B0/FFFFFF?text=蜀锦壳',
        sales: 567,
        stock: 89,
        tags: ['文创', '实用', '时尚'],
        isNew: true
      },
      {
        id: 206,
        name: '蜀绣DIY体验套装',
        price: 199,
        image: 'https://via.placeholder.com/400x400/EC407A/FFFFFF?text=DIY套装',
        sales: 342,
        stock: 67,
        tags: ['体验', '学习', '亲子'],
        isHot: true
      }
    ]
  },

  onLoad() {
    // 加载非遗数据
    this.loadHeritage()
  },
  
  // 加载非遗数据（从云数据库）
  async loadHeritage() {
    this.setData({ isLoading: true })
    
    try {
      console.log('开始查询非遗数据...')
      const result = await DataService.getHeritage({ pageSize: 50 })
      
      console.log('查询非遗成功:', result.data.length)
      
      if (result.data && result.data.length > 0) {
        this.setData({
          cultures: result.data,
          isLoading: false
        })
      } else {
        // 如果云端没数据，使用本地数据
        console.log('云端无数据，使用本地数据')
        this.loadLocalHeritage()
      }
    } catch (error) {
      console.error('查询非遗失败:', error)
      // 降级：使用本地数据
      console.log('降级使用本地数据')
      this.loadLocalHeritage()
    }
  },
  
  // 加载本地非遗数据（降级方案）
  loadLocalHeritage() {
    this.setData({
      cultures: this.data.culturesLocal,
      isLoading: false
    })
  },

  // 切换tab
  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index
    })
  },

  // 查看文化详情
  viewCultureDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/heritage-detail/heritage-detail?id=${id}`
    })
  },

  // 报名活动
  enrollActivity(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认报名',
      content: '确定要报名参加此活动吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '报名成功',
            icon: 'success'
          })
          // TODO: 实际报名逻辑
        }
      }
    })
  },

  // 查看商品详情
  viewProductDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${id}&type=heritage`
    })
  },

  // 加入购物车
  addToCart(e) {
    const { product } = e.currentTarget.dataset
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    })
    // TODO: 实际购物车逻辑
  }
})

