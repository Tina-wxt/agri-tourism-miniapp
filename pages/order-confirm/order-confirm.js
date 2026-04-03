// pages/order-confirm/order-confirm.js
// 页面名称：订单确认页
// 页面定位：用户确认订单信息并提交订单

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 订单类型：cart-购物车结算，buy-立即购买，activity-活动报名，hotel-酒店预订
    orderType: 'buy',
    
    // 商品列表
    products: [],
    
    // 收货地址
    address: null,
    
    // 备注
    remark: '',
    
    // 配送方式
    deliveryMethod: 'express', // express-快递配送，pickup-自提
    
    // 费用明细
    goodsAmount: 0, // 商品总额
    deliveryFee: 0, // 配送费
    couponDiscount: 0, // 优惠券优惠
    totalAmount: 0, // 总计
    
    // 优惠券相关
    showCouponPopup: false,
    selectedCoupon: null,
    availableCoupons: [],
    unavailableCoupons: [],
    
    // 是否显示地址选择器
    showAddressPicker: false,
    
    // 联系方式
    contactPhone: '',
    contactName: ''
  },

  onLoad(options) {
    const { type, productId, quantity, spec } = options
    
    this.setData({ orderType: type || 'buy' })
    
    if (type === 'cart') {
      // 从购物车结算
      this.loadCartProducts()
    } else if (type === 'buy' && productId) {
      // 立即购买
      this.loadSingleProduct(productId, quantity || 1, spec)
    }
    
    // 加载默认收货地址
    this.loadDefaultAddress()
    
    // 检查是否有预选优惠券
    this.checkPreselectedCoupon()
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 从地址选择页返回时，重新加载地址
    const selectedAddress = wx.getStorageSync('selectedAddress')
    if (selectedAddress) {
      this.setData({ address: selectedAddress })
      wx.removeStorageSync('selectedAddress')
      this.calculateFees()
    } else {
      // 如果没有选中地址，重新加载默认地址（确保获取最新数据）
      this.loadDefaultAddress()
    }
  },

  // 加载购物车商品
  loadCartProducts() {
    const checkoutProducts = wx.getStorageSync('checkoutProducts') || []
    this.setData({ products: checkoutProducts })
    this.calculateFees()
  },

  // 加载单个商品
  loadSingleProduct(productId, quantity, spec) {
    const pid = String(productId || '')
    const db = wx.cloud?.database?.()

    const useMock = () => {
      const mockProduct = this.getMockProduct(pid) || this.getMockProduct(productId)
      if (!mockProduct) {
        wx.showToast({ title: '商品不存在', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }
      this.initProductData(mockProduct, quantity, spec)
    }

    if (!db) {
      useMock()
      return
    }

    db.collection('products').doc(pid).get().then(res => {
      const item = res.data
      if (!item) {
        useMock()
        return
      }
      this.initProductData(this.normalizeProductFromDB(item), quantity, spec)
    }).catch(() => {
      db.collection('products').where({ id: pid }).limit(1).get().then(res2 => {
        const item2 = (res2.data && res2.data[0]) || null
        if (!item2) {
          useMock()
          return
        }
        this.initProductData(this.normalizeProductFromDB(item2), quantity, spec)
      }).catch(() => useMock())
    })
  },
  
  // 规范化数据库商品数据
  normalizeProductFromDB(dbItem) {
    const product = { ...dbItem }
    product._id = String(dbItem._id || dbItem.id || '')
    product.id = dbItem.id || product._id

    const images = []
    if (Array.isArray(dbItem.images) && dbItem.images.length) images.push(...dbItem.images)
    if (Array.isArray(dbItem.imageList) && dbItem.imageList.length) images.push(...dbItem.imageList)
    ;['image', 'img', 'coverImg', 'image1', 'image2', 'image3'].forEach(k => {
      if (dbItem[k] && typeof dbItem[k] === 'string') images.push(dbItem[k])
    })
    product.images = images.filter(Boolean).filter((v, i, a) => a.indexOf(v) === i)
    if (!product.images || !product.images.length) {
      product.images = ['https://via.placeholder.com/750x750/eeeeee/888888?text=No+Image']
    }
    return product
  },

  // 初始化商品数据
  initProductData(product, quantity, spec) {
    // 根据商品类型选择默认规格（如果未指定）
    let finalSpec = spec
    if (!finalSpec) {
      if (product.specs && product.specs.length > 0) {
        finalSpec = product.specs[0]
      } else if (product.category === 'gift' || product.isGiftBox) {
        finalSpec = '1盒'
      } else {
        finalSpec = '500g/份'
      }
    }
    
    // 根据规格计算价格
    const finalPrice = this.calculatePriceBySpec(product, finalSpec)
    
    const productData = {
      _id: product._id,
      name: product.name,
      price: finalPrice,
      quantity: parseInt(quantity) || 1,
      spec: finalSpec,
      image: product.images ? product.images[0] : '',
      img: product.images ? product.images[0] : '' // 兼容字段
    }
    
    this.setData({ products: [productData] })
    this.calculateFees()
  },

  // 获取mock商品数据（与商品详情页保持一致）
  getMockProduct(productId) {
    const mockProducts = {
      '1': {
        _id: '1',
        name: '登峰村红松茸',
        price: 39.9,
        originalPrice: 49.9,
        stock: 100,
        sales: 520,
        description: '产自登峰村高山地区的野生红松茸，肉质细嫩，营养丰富，具有提高免疫力、抗癌等功效。',
        category: 'fungus',
        origin: '登峰村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr3.png'
        ],
        specs: ['500g/份', '1000g/份', '2000g/份'],
        points: 200,
        tags: ['热销', '有机', '新鲜']
      },
      '2': {
        _id: '2',
        name: '水培樱桃番茄',
        price: 29.9,
        originalPrice: 35.9,
        stock: 200,
        sales: 680,
        description: '采用先进水培技术种植的樱桃番茄，口感清甜，富含维生素C和番茄红素。',
        category: 'fruit',
        origin: '新溪村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 150,
        tags: ['新品', '水培', '有机']
      },
      '3': {
        _id: '3',
        name: '大陇淮山',
        price: 19.9,
        originalPrice: 26.9,
        stock: 300,
        sales: 450,
        description: '大陇出产的优质淮山，粉糯香甜，营养丰富，是滋补佳品。',
        category: 'root',
        origin: '大陇村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs3.jpg'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 120,
        tags: ['新鲜', '当季']
      },
      '4': {
        _id: '4',
        name: '南溪土蜂蜜',
        price: 68,
        originalPrice: 79,
        stock: 120,
        sales: 260,
        description: '源自南溪山区土蜂，冷冻过滤保留活性成分，天然健康。',
        category: 'honey',
        origin: '南溪镇',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/fm1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/fm2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/fm3.png'
        ],
        specs: ['500g/瓶', '1000g/瓶'],
        points: 260,
        tags: ['天然', '无添加']
      },
      'p1': {
        _id: 'p1',
        name: '南溪有机香菇',
        price: 35.5,
        originalPrice: 40,
        stock: 150,
        sales: 320,
        description: '南溪本地种植的有机香菇，肉质饱满，香味浓郁，适合炖汤、炒菜。',
        category: 'fungus',
        origin: '登峰村',
        images: [
          'https://via.placeholder.com/750x750/8B4513/FFFFFF?text=有机香菇1',
          'https://via.placeholder.com/750x750/A0522D/FFFFFF?text=有机香菇2',
          'https://via.placeholder.com/750x750/D2691E/FFFFFF?text=有机香菇3'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 180,
        tags: ['热销', '有机']
      },
      // 菌菇类
      'f1': {
        _id: 'f1',
        name: '登峰村红松茸',
        price: 39.9,
        originalPrice: 49.9,
        stock: 50,
        sales: 256,
        description: '产自登峰村高山地区的野生红松茸，肉质细嫩，营养丰富，具有提高免疫力、抗癌等功效。',
        category: 'fungus',
        origin: '登峰村基地',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr3.png'
        ],
        specs: ['500g/份', '1000g/份', '2000g/份'],
        points: 200,
        tags: ['热销', '有机', '新鲜']
      },
      'f2': {
        _id: 'f2',
        name: '林下香菇',
        price: 25.9,
        originalPrice: 32.9,
        stock: 100,
        sales: 432,
        description: '在天然林下环境生长的香菇，肉质厚实，香味浓郁。',
        category: 'fungus',
        origin: '洪山洞村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 130,
        tags: ['新鲜', '有机']
      },
      'f3': {
        _id: 'f3',
        name: '野生黑木耳',
        price: 32.9,
        originalPrice: 39.9,
        stock: 80,
        sales: 189,
        description: '野生黑木耳，营养丰富，口感爽脆。',
        category: 'fungus',
        origin: '大陇村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr1.jpg'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 165,
        tags: ['野生', '新鲜']
      },
      // 瓜果类
      'fr1': {
        _id: 'fr1',
        name: '水培樱桃番茄',
        price: 29.9,
        originalPrice: 35.9,
        stock: 80,
        sales: 567,
        description: '采用先进水培技术种植的樱桃番茄，口感清甜，富含维生素C和番茄红素。',
        category: 'fruit',
        origin: '科技示范基地',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 150,
        tags: ['新品', '水培', '有机']
      },
      'fr2': {
        _id: 'fr2',
        name: '麒麟西瓜',
        price: 35.9,
        originalPrice: 42.9,
        stock: 30,
        sales: 234,
        description: '麒麟西瓜，果肉鲜红，甜度高，水分充足。',
        category: 'fruit',
        origin: '新溪村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 180,
        tags: ['新鲜', '当季']
      },
      'fr3': {
        _id: 'fr3',
        name: '荔枝',
        price: 28.9,
        originalPrice: 35.9,
        stock: 60,
        sales: 678,
        description: '新鲜荔枝，果肉饱满，甜度高。',
        category: 'fruit',
        origin: '南溪镇',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1lz.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 145,
        tags: ['新鲜', '当季']
      },
      // 蔬菜类
      'v1': {
        _id: 'v1',
        name: '大陇淮山',
        price: 19.9,
        originalPrice: 26.9,
        stock: 120,
        sales: 892,
        description: '大陇出产的优质淮山，粉糯香甜，营养丰富，是滋补佳品。',
        category: 'vegetable',
        origin: '大陇村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs3.jpg'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 120,
        tags: ['新鲜', '当季']
      },
      'v2': {
        _id: 'v2',
        name: '南溪姜薯',
        price: 22.9,
        originalPrice: 28.9,
        stock: 60,
        sales: 445,
        description: '南溪特产姜薯，口感粉糯，营养丰富。',
        category: 'vegetable',
        origin: '篮兜村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 115,
        tags: ['特产', '新鲜']
      },
      'v3': {
        _id: 'v3',
        name: '有机芥蓝',
        price: 15.9,
        originalPrice: 19.9,
        stock: 90,
        sales: 356,
        description: '有机种植的芥蓝，口感鲜嫩，营养丰富。',
        category: 'vegetable',
        origin: '科技示范基地',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1jl.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 80,
        tags: ['有机', '新鲜']
      },
      // 礼盒类
      'g1': {
        _id: 'g1',
        name: '南溪农产大礼盒',
        price: 128,
        originalPrice: 158,
        stock: 50,
        sales: 123,
        description: '精选南溪特色农产品组合，包含多种优质农产，是送礼佳品。',
        category: 'gift',
        origin: '博源文旅',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/dlh1.jpg'
        ],
        specs: ['1盒', '2盒'],
        points: 640,
        tags: ['热销', '礼盒'],
        isGiftBox: true
      },
      'g2': {
        _id: 'g2',
        name: '红松茸精品礼盒',
        price: 88,
        originalPrice: 108,
        stock: 30,
        sales: 89,
        description: '精选登峰村红松茸，包装精美，是送礼佳品。',
        category: 'gift',
        origin: '登峰村',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/hsrlh1.png'
        ],
        specs: ['1盒', '2盒'],
        points: 440,
        tags: ['新品', '礼盒'],
        isGiftBox: true
      },
      'g3': {
        _id: 'g3',
        name: '南溪土特产组合',
        price: 158,
        originalPrice: 198,
        stock: 20,
        sales: 67,
        description: '南溪特色土特产组合，包含多种当地优质农产品。',
        category: 'gift',
        origin: '博源文旅',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/ttc1.png'
        ],
        specs: ['1盒', '2盒'],
        points: 790,
        tags: ['热销', '礼盒'],
        isGiftBox: true
      }
    }
    
    return mockProducts[productId] || null
  },

  // 根据规格计算价格（与商品详情页保持一致）
  calculatePriceBySpec(product, spec) {
    if (!product || !spec) return product?.price || 0
    
    // 获取基础价格（500g/份或1盒的价格）
    const basePrice = product.price || 0
    
    // 根据规格计算价格
    // 礼盒类商品（规格为"盒"）
    if (spec.includes('盒')) {
      const boxCount = parseInt(spec) || 1
      return Math.round(basePrice * boxCount * 10) / 10  // 保留一位小数
    }
    // 普通商品规格
    // 500g/份 -> 基础价格
    // 1000g/份 -> 基础价格 * 1.8（稍微优惠）
    // 2000g/份 -> 基础价格 * 3.5（更优惠）
    else if (spec.includes('500')) {
      return basePrice
    } else if (spec.includes('1000')) {
      return Math.round(basePrice * 1.8 * 10) / 10  // 保留一位小数
    } else if (spec.includes('2000')) {
      return Math.round(basePrice * 3.5 * 10) / 10
    }
    
    // 默认返回基础价格
    return basePrice
  },

  // 加载默认收货地址
  loadDefaultAddress() {
    wx.cloud.callFunction({
      name: 'getAddresses'
    }).then(res => {
      if (res.result && res.result.success && res.result.data.length > 0) {
        const addresses = res.result.data
        const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0]
        
        if (defaultAddress) {
          this.setData({ address: defaultAddress })
          this.calculateFees()
        }
      }
    }).catch(err => {
      console.error('加载地址失败:', err)
      // 降级到本地存储
      const addresses = wx.getStorageSync('addresses') || []
      const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0]
      
      if (defaultAddress) {
        this.setData({ address: defaultAddress })
        this.calculateFees()
      }
    })
  },

  // 计算费用
  calculateFees() {
    const { products, deliveryMethod, selectedCoupon } = this.data
    
    // 计算商品总额
    let goodsAmount = 0
    products.forEach(product => {
      goodsAmount += product.price * product.quantity
    })
    
    // 计算配送费（满50免运费，自提免运费）
    let deliveryFee = 0
    if (deliveryMethod === 'express') {
      deliveryFee = goodsAmount >= 50 ? 0 : 6
    }
    
    // 计算优惠券优惠
    let couponDiscount = 0
    if (selectedCoupon && goodsAmount >= selectedCoupon.condition) {
      couponDiscount = selectedCoupon.amount
    }
    
    // 计算总计
    const totalAmount = Math.max(0, goodsAmount + deliveryFee - couponDiscount)
    
    this.setData({
      goodsAmount: goodsAmount.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      couponDiscount: couponDiscount.toFixed(2),
      totalAmount: totalAmount.toFixed(2)
    })
    
    // 加载可用优惠券
    this.loadAvailableCoupons(goodsAmount)
  },

  // 选择收货地址
  selectAddress() {
    wx.navigateTo({
      url: '/pages/address-list/address-list?from=order',
      fail: () => {
        wx.showToast({
          title: '地址管理开发中',
          icon: 'none'
        })
      }
    })
  },

  // 添加收货地址
  addAddress() {
    wx.navigateTo({
      url: '/pages/address-edit/address-edit?from=order',
      fail: () => {
        wx.showToast({
          title: '地址管理开发中',
          icon: 'none'
        })
      }
    })
  },

  // 选择配送方式
  selectDelivery(e) {
    const method = e.currentTarget.dataset.method
    this.setData({ deliveryMethod: method })
    this.calculateFees()
  },

  // 备注输入
  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  // 检查预选优惠券
  checkPreselectedCoupon() {
    const app = getApp()
    const selectedCouponId = app.globalData.selectedCoupon
    
    if (selectedCouponId) {
      const userCoupons = wx.getStorageSync('userCoupons') || []
      const coupon = userCoupons.find(c => c.couponId === selectedCouponId && c.status === 'available')
      
      if (coupon) {
        this.setData({ selectedCoupon: coupon })
        this.calculateFees()
      }
      
      // 清除全局状态
      app.globalData.selectedCoupon = null
    }
  },

  // 加载可用优惠券
  loadAvailableCoupons(goodsAmount) {
    const userCoupons = wx.getStorageSync('userCoupons') || []
    const available = userCoupons.filter(c => c.status === 'available')
    
    const availableCoupons = available.filter(c => goodsAmount >= c.condition)
    // 为不可用优惠券添加原因说明
    const unavailableCoupons = available
      .filter(c => goodsAmount < c.condition)
      .map(c => ({
        ...c,
        unavailableReason: goodsAmount < c.condition 
          ? `还差¥${(c.condition - goodsAmount).toFixed(2)}` 
          : '不满足使用条件'
      }))
    
    this.setData({
      availableCoupons,
      unavailableCoupons
    })
  },

  // 打开优惠券选择弹窗
  openCouponPopup() {
    this.setData({ showCouponPopup: true })
  },

  // 关闭优惠券选择弹窗
  closeCouponPopup() {
    this.setData({ showCouponPopup: false })
  },

  // 选择优惠券
  selectCoupon(e) {
    const { id } = e.currentTarget.dataset
    const coupon = this.data.availableCoupons.find(c => c.couponId === id)
    
    if (coupon) {
      this.setData({ selectedCoupon: coupon })
      this.calculateFees()
    }
  },

  // 不使用优惠券
  notUseCoupon() {
    this.setData({ selectedCoupon: null })
    this.calculateFees()
    this.closeCouponPopup()
  },

  // 确认使用优惠券
  confirmCoupon() {
    this.closeCouponPopup()
    
    if (this.data.selectedCoupon) {
      wx.showToast({
        title: `已优惠¥${this.data.couponDiscount}`,
        icon: 'success'
      })
    }
  },

  // 去领取优惠券
  goToCoupon() {
    wx.navigateTo({
      url: '/pages/coupon/coupon'
    })
  },

  // 联系人姓名输入
  onNameInput(e) {
    this.setData({ contactName: e.detail.value })
  },

  // 联系电话输入
  onPhoneInput(e) {
    this.setData({ contactPhone: e.detail.value })
  },

  // 提交订单
  submitOrder() {
    const { products, address, totalAmount, deliveryMethod, remark, contactName, contactPhone } = this.data
    
    // 验证
    if (products.length === 0) {
      wx.showToast({ title: '订单为空', icon: 'none' })
      return
    }
    
    if (deliveryMethod === 'express' && !address) {
      wx.showToast({ title: '请选择收货地址', icon: 'none' })
      return
    }
    
    if (deliveryMethod === 'pickup') {
      if (!contactName) {
        wx.showToast({ title: '请输入联系人姓名', icon: 'none' })
        return
      }
      if (!contactPhone || !/^1[3-9]\d{9}$/.test(contactPhone)) {
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }
    }
    
    // 创建订单
    const orderId = 'ORD' + Date.now()
    const order = {
      _id: orderId,
      id: orderId,
      type: this.data.orderType,
      products: products,
      address: address,
      deliveryMethod: deliveryMethod,
      contactName: contactName,
      contactPhone: contactPhone,
      remark: remark,
      goodsAmount: parseFloat(this.data.goodsAmount),
      deliveryFee: parseFloat(this.data.deliveryFee),
      totalAmount: parseFloat(totalAmount),
      status: 'pending', // pending-待付款，paid-待发货，shipped-配送中，completed-已完成，cancelled-已取消
      createTime: new Date().toISOString()
    }
    
    // 创建订单到云数据库
    wx.showLoading({ title: '创建订单...' })
    
    const db = wx.cloud.database()
    const orderData = {
      ...order,
      createTime: new Date()
    }
    delete orderData.id // 移除本地生成的 id，使用云数据库的 _id
    
    db.collection('orders').add({
      data: orderData
    }).then(res => {
      wx.hideLoading()
      const orderId = res._id
      
      // 如果是购物车结算，清空购物车中已结算的商品
      if (this.data.orderType === 'cart') {
        let cart = wx.getStorageSync('cart') || []
        const checkoutProductIds = products.map(p => p._id)
        cart = cart.filter(item => !checkoutProductIds.includes(item._id))
        wx.setStorageSync('cart', cart)
        wx.removeStorageSync('checkoutProducts')
      }
      
      // 跳转到支付页面
      wx.redirectTo({
        url: `/pages/payment/payment?orderId=${orderId}&amount=${totalAmount}`,
        fail: () => {
          wx.showToast({
            title: '跳转失败',
            icon: 'none'
          })
        }
      })
    }).catch(err => {
      wx.hideLoading()
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '创建订单失败，请重试',
        icon: 'none'
      })
    })
  }
})
