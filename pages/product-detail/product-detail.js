// pages/product-detail/product-detail.js
const { productApi } = require('../../utils/api')

const app = getApp()
const { XI_XIAOYOU_IMAGES } = require('../../utils/xiXiaoyouConfig')

Page({
  data: {
    productId: '',
    product: null,
    loading: true,
    
    // 当前选择的图片索引
    currentImageIndex: 0,
    
    // 购买数量
    quantity: 1,
    
    // 是否收藏
    isFavorite: false,
    
    // 显示购买弹窗
    showBuyPopup: false,
    
    // 购买类型：cart-加入购物车，buy-立即购买
    buyType: 'cart',
    
    // 选中的规格
    selectedSpec: '500g/份',
    
    // 当前价格（根据规格动态计算）
    currentPrice: null,
    
    // 当前积分（根据规格动态计算）
    currentPoints: null,
    
    // 支付方式：normal-普通支付，points-积分兑换
    paymentMethod: 'normal'
  },

  onLoad(options) {
    const productId = options.id
    const action = options.action // addCart 或 buy
    const autoOpen = options.autoOpen === '1' // 是否自动打开购买弹窗
    
    if (productId) {
      this.setData({ 
        productId,
        buyType: action === 'addCart' ? 'cart' : 'buy'
      })
      this.loadProductDetail(productId, autoOpen)
    }
  },

  onShow() {
    // 检查是否已收藏
    this.checkFavorite()
  },

  // 加载商品详情
  loadProductDetail(productId, autoOpen = false) {
    this.setData({ loading: true })
    const that = this
    
    // 优先读取云数据库，失败再回退本地 mock
    const db = wx.cloud?.database?.()
    if (db) {
      // 尝试使用原始ID查询（支持字符串ID）
      db.collection('products').where({ id: productId }).get().then(res => {
        const data = res.data && res.data[0]
        if (data) {
          const normalized = that.normalizeProductFromDB(data)
          that.initProductState(normalized, autoOpen)
          return
        }
        
        // 如果原始ID查询失败，尝试转换为数字ID查询
        const numId = Number(productId)
        if (!isNaN(numId)) {
          return db.collection('products').where({ id: numId }).get().then(res2 => {
            const data2 = res2.data && res2.data[0]
            if (data2) {
              const normalized = that.normalizeProductFromDB(data2)
              that.initProductState(normalized, autoOpen)
              return
            }
            throw new Error('empty')
          })
        }
        throw new Error('empty')
      }).catch(() => {
        // 优先用名称二次查询云端
        const mockForName = that.getMockProduct(productId)
        if (mockForName && mockForName.name) {
          db.collection('products').where({ name: mockForName.name }).limit(1).get().then(r2 => {
            const item = (r2.data && r2.data[0]) || null
            if (item) {
              const normalized = that.normalizeProductFromDB(item)
              // 保留 mock 中的规格与基础价等信息
              const merged = { ...mockForName, ...normalized, name: mockForName.name }
              that.initProductState(merged, autoOpen)
            } else {
              // 回退本地 mock
              that.initProductState(mockForName, autoOpen)
            }
          }).catch(() => {
            // 回退本地 mock
            if (mockForName) {
              that.initProductState(mockForName, autoOpen)
            } else {
              that.setData({ loading: false })
              wx.showModal({ title: '提示', content: '商品不存在', showCancel: false, success: () => wx.navigateBack() })
            }
          })
        } else {
          // 回退到本地 mock
          const mockProduct = that.getMockProduct(productId)
          if (mockProduct) {
            that.initProductState(mockProduct, autoOpen)
          } else {
            that.setData({ loading: false })
            wx.showModal({ title: '提示', content: '商品不存在', showCancel: false, success: () => wx.navigateBack() })
          }
        }
      })
    } else {
      // 无云能力，直接使用 mock
      const mockProduct = that.getMockProduct(productId)
      if (mockProduct) {
        that.initProductState(mockProduct, autoOpen)
      } else {
        that.setData({ loading: false })
        wx.showModal({ title: '提示', content: '商品不存在', showCancel: false, success: () => wx.navigateBack() })
      }
    }
  },

  // 规范化数据库返回的商品数据（兼容多种图片字段）
  normalizeProductFromDB(dbItem) {
    const product = { ...dbItem }
    product._id = String(dbItem._id || dbItem.id || '')
    product.id = dbItem.id || product._id
    const images = []
    if (Array.isArray(dbItem.images) && dbItem.images.length) images.push(...dbItem.images)
    if (Array.isArray(dbItem.imageList) && dbItem.imageList.length) images.push(...dbItem.imageList)
    ;['image','img','coverImg','image1','image2','image3'].forEach(k => {
      if (dbItem[k] && typeof dbItem[k] === 'string') images.push(dbItem[k])
    })
    // 去重、过滤空
    product.images = images.filter(Boolean).filter((v, i, a) => a.indexOf(v) === i)
    if (!product.images || product.images.length === 0) {
      // 保底使用占位图，避免界面空白
      product.images = ['https://via.placeholder.com/750x750/eeeeee/888888?text=No+Image']
    }
    // 确保points字段存在
    if (!product.points) {
      // 如果数据库中没有points字段，根据价格计算默认积分
      product.points = Math.floor((product.price || 0) * 5)
    }
    return product
  },

  // 初始化商品状态（规格、价格、积分、自动打开弹窗）
  initProductState(product, autoOpen) {
    // 根据商品类型选择默认规格
    let defaultSpec = '500g/份'
    if (product.specs && product.specs.length > 0) {
      defaultSpec = product.specs[0]
    } else if (product.category === 'gift' || product.isGiftBox) {
      defaultSpec = '1盒'
    }
    const defaultPrice = this.calculatePriceBySpec(product, defaultSpec)
    const defaultPoints = this.calculatePointsBySpec(product, defaultSpec)
    this.setData({
      product,
      selectedSpec: defaultSpec,
      currentPrice: defaultPrice,
      currentPoints: defaultPoints,
      loading: false
    }, () => {
      if (autoOpen) this.setData({ showBuyPopup: true })
    })
  },
  
  // 获取mock商品数据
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
        tags: ['热销', '有机', '新鲜'],
        details: {
          info: '红松茸是一种珍贵的野生食用菌，生长在海拔2000米以上的高山松林中。富含多种氨基酸、维生素和微量元素，被誉为"菌中之王"。',
          nutrition: '每100g含：蛋白质20g、脂肪3g、碳水化合物40g、膳食纤维15g',
          storage: '请存放在阴凉干燥处，开封后请冷藏保存，并在3天内食用完毕。',
          cooking: '推荐做法：炖汤、炒菜、煲粥。烹饪前用清水浸泡30分钟，可更好地释放营养。'
        }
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
        tags: ['新品', '水培', '有机'],
        details: {
          info: '水培樱桃番茄采用无土栽培技术，在严格控制的环境中生长，不使用农药，安全健康。口感清甜多汁，营养价值高。',
          nutrition: '每100g含：维生素C 25mg、番茄红素 3mg、膳食纤维 1.5g',
          storage: '常温保存3-5天，冷藏可保存7-10天。',
          cooking: '可直接食用，也可做沙拉、炒菜、煲汤。'
        }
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
        tags: ['新鲜', '当季'],
        details: {
          info: '淮山富含多糖与膳食纤维，适合煲汤或清炒，口感粉糯。',
          nutrition: '每100g含：蛋白质 2g、碳水化合物 20g、膳食纤维 3g',
          storage: '阴凉干燥处保存，切开后请冷藏并尽快食用。',
          cooking: '推荐做法：淮山枸杞排骨汤、清炒淮山、淮山粥。'
        }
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
        tags: ['天然', '无添加'],
        details: {
          info: '土蜂蜜含有多种维生素与矿物质，适合作为日常滋补饮品。',
          nutrition: '每100g含：能量 1270kJ、碳水化合物 82g',
          storage: '密封置于阴凉干燥处，低温易结晶，不影响食用。',
          cooking: '可用温水冲服，或搭配柠檬、牛奶、烘焙食用。'
        }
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
        tags: ['热销', '有机'],
        details: {
          info: '采用传统栽培技术，在天然环境中生长的有机香菇，不使用化学肥料和农药。',
          nutrition: '每100g含：蛋白质 18g、膳食纤维 12g、多种维生素和矿物质',
          storage: '干香菇请存放在阴凉干燥处，可保存6个月。',
          cooking: '烹饪前用温水浸泡1小时，适合炖汤、炒菜、火锅。'
        }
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
        tags: ['热销', '有机', '新鲜'],
        details: {
          info: '红松茸是一种珍贵的野生食用菌，生长在海拔2000米以上的高山松林中。',
          nutrition: '每100g含：蛋白质20g、脂肪3g、碳水化合物40g、膳食纤维15g',
          storage: '请存放在阴凉干燥处，开封后请冷藏保存，并在3天内食用完毕。',
          cooking: '推荐做法：炖汤、炒菜、煲粥。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/xg3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 130,
        tags: ['新鲜', '有机'],
        details: {
          info: '在林下天然环境中生长的香菇，不使用化学肥料和农药。',
          nutrition: '每100g含：蛋白质 18g、膳食纤维 12g',
          storage: '干香菇请存放在阴凉干燥处，可保存6个月。',
          cooking: '烹饪前用温水浸泡1小时，适合炖汤、炒菜。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/mr3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 165,
        tags: ['野生', '新鲜'],
        details: {
          info: '野生黑木耳富含胶质和膳食纤维，有助于消化和排毒。',
          nutrition: '每100g含：蛋白质 10g、膳食纤维 30g',
          storage: '干木耳请存放在阴凉干燥处。',
          cooking: '用温水泡发后，适合凉拌、炒菜、炖汤。'
        }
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
        tags: ['新品', '水培', '有机'],
        details: {
          info: '水培樱桃番茄采用无土栽培技术，在严格控制的环境中生长，不使用农药。',
          nutrition: '每100g含：维生素C 25mg、番茄红素 3mg、膳食纤维 1.5g',
          storage: '常温保存3-5天，冷藏可保存7-10天。',
          cooking: '可直接食用，也可做沙拉、炒菜、煲汤。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/qlxg3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 180,
        tags: ['新鲜', '当季'],
        details: {
          info: '麒麟西瓜是优质品种，果肉鲜红，甜度高，是夏季消暑佳品。',
          nutrition: '每100g含：维生素C 6mg、糖分 8g',
          storage: '常温保存3-5天，切开后请冷藏保存。',
          cooking: '直接食用或制作果汁、果盘。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1lz.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/2lz.jpeg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/3lz.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 145,
        tags: ['新鲜', '当季'],
        details: {
          info: '新鲜荔枝，果肉饱满，甜度高，是夏季时令水果。',
          nutrition: '每100g含：维生素C 41mg、糖分 16g',
          storage: '冷藏保存2-3天，尽快食用以保持新鲜。',
          cooking: '直接食用。'
        }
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
        tags: ['新鲜', '当季'],
        details: {
          info: '淮山富含多糖与膳食纤维，适合煲汤或清炒，口感粉糯。',
          nutrition: '每100g含：蛋白质 2g、碳水化合物 20g、膳食纤维 3g',
          storage: '阴凉干燥处保存，切开后请冷藏并尽快食用。',
          cooking: '推荐做法：淮山枸杞排骨汤、清炒淮山、淮山粥。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/js3.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 115,
        tags: ['特产', '新鲜'],
        details: {
          info: '南溪特产姜薯，口感粉糯，营养丰富，是当地特色农产品。',
          nutrition: '每100g含：蛋白质 2g、碳水化合物 22g',
          storage: '阴凉干燥处保存。',
          cooking: '可煲汤、清炒、煮粥。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/1jl.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/2jl.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/3jl.png'
        ],
        specs: ['500g/份', '1000g/份'],
        points: 80,
        tags: ['有机', '新鲜'],
        details: {
          info: '有机种植的芥蓝，不使用化学肥料和农药，安全健康。',
          nutrition: '每100g含：维生素C 76mg、膳食纤维 2g',
          storage: '冷藏保存3-5天。',
          cooking: '可清炒、白灼、做汤。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/dlh1.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/dlh2.jpg',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/dlh3.avif'
        ],
        specs: ['1盒', '2盒'],
        points: 640,
        tags: ['热销', '礼盒'],
        isGiftBox: true,
        giftItems: [
          { name: '红松茸', quantity: '500g' },
          { name: '樱桃番茄', quantity: '500g' },
          { name: '淮山', quantity: '500g' },
          { name: '土蜂蜜', quantity: '500g' }
        ],
        details: {
          info: '精选南溪特色农产品组合，包含多种优质农产，包装精美，是送礼佳品。',
          nutrition: '包含多种优质农产品，营养丰富。',
          storage: '请存放在阴凉干燥处。',
          cooking: '礼盒内包含多种农产品，可根据需要进行烹饪。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/hsrlh1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/hsrlh2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/hsrlh3.png'
        ],
        specs: ['1盒', '2盒'],
        points: 440,
        tags: ['新品', '礼盒'],
        isGiftBox: true,
        giftItems: [
          { name: '红松茸', quantity: '1000g' }
        ],
        details: {
          info: '精选登峰村红松茸，包装精美，是送礼佳品。',
          nutrition: '每100g含：蛋白质20g、脂肪3g、碳水化合物40g',
          storage: '请存放在阴凉干燥处。',
          cooking: '推荐做法：炖汤、炒菜、煲粥。'
        }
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
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/ttc1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/ttc2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/products/ttc3.png'
        ],
        specs: ['1盒', '2盒'],
        points: 790,
        tags: ['热销', '礼盒'],
        isGiftBox: true,
        giftItems: [
          { name: '红松茸', quantity: '500g' },
          { name: '土蜂蜜', quantity: '500g' },
          { name: '淮山', quantity: '500g' }
        ],
        details: {
          info: '南溪特色土特产组合，包含多种当地优质农产品，包装精美。',
          nutrition: '包含多种优质农产品，营养丰富。',
          storage: '请存放在阴凉干燥处。',
          cooking: '礼盒内包含多种农产品，可根据需要进行烹饪。'
        }
      }
    }
    
    return mockProducts[productId] || null
  },

  // 检查是否已收藏
  checkFavorite() {
    const favorites = wx.getStorageSync('favorites') || []
    const isFavorite = favorites.some(item => String(item.itemId || item._id || item.id || '') === String(this.data.productId || ''))
    this.setData({ isFavorite })
  },

  // 图片轮播改变
  onSwiperChange(e) {
    this.setData({
      currentImageIndex: e.detail.current
    })
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.url
    const urls = this.data.product.images
    
    wx.previewImage({
      current: current,
      urls: urls
    })
  },

  // 数量改变
  onQuantityChange(e) {
    this.setData({
      quantity: e.detail
    })
  },

  // 收藏/取消收藏
  toggleFavorite() {
    const { product, isFavorite } = this.data
    wx.showLoading({ title: isFavorite ? '取消中...' : '收藏中...' })

    const functionName = isFavorite ? 'removeFavorite' : 'addFavorite'
    const data = isFavorite ? {
      itemId: product._id,
      itemType: 'product'
    } : {
      itemId: product._id,
      itemType: 'product',
      itemName: product.name,
      itemImage: product.images ? product.images[0] : '',
      itemPrice: product.price || 0
    }

    wx.cloud.callFunction({
      name: functionName,
      data: data
    }).then(res => {
      wx.hideLoading()
      if (res.result && res.result.success) {
        wx.showToast({
          title: isFavorite ? '已取消收藏' : '收藏成功',
          icon: 'success'
        })
        this.setData({ isFavorite: !isFavorite })
      } else {
        wx.showToast({ title: res.result?.message || '操作失败', icon: 'none' })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('收藏操作失败:', err)
      wx.showToast({ title: '操作失败，请重试', icon: 'none' })
    })
  },

  // 联系客服
  contactService() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567'
    })
  },

  // 显示购买弹窗
  showBuyPopupHandler(e) {
    const type = e.currentTarget.dataset.type
    const { product } = this.data
    
    // 根据商品类型选择默认规格
    // 礼盒类商品使用"1盒"，普通商品使用"500g/份"
    let defaultSpec = '500g/份'
    if (product.specs && product.specs.length > 0) {
      // 如果有规格列表，使用第一个规格
      defaultSpec = product.specs[0]
    } else if (product.category === 'gift' || product.isGiftBox) {
      // 礼盒类商品默认使用"1盒"
      defaultSpec = '1盒'
    }
    
    // 重置为默认规格并计算价格和积分
    const defaultPrice = this.calculatePriceBySpec(product, defaultSpec)
    const defaultPoints = this.calculatePointsBySpec(product, defaultSpec)
    
    this.setData({
      showBuyPopup: true,
      buyType: type,
      quantity: 1, // 重置数量
      selectedSpec: defaultSpec, // 重置规格
      currentPrice: defaultPrice, // 重置价格
      currentPoints: defaultPoints, // 重置积分
      paymentMethod: 'normal' // 重置支付方式
    })
  },

  // 关闭购买弹窗
  closeBuyPopup() {
    this.setData({
      showBuyPopup: false
    })
  },

  // 选择规格
  selectSpec(e) {
    const spec = e.currentTarget.dataset.spec
    const { product } = this.data
    if (!product) return
    
    // 根据规格计算价格和积分
    const newPrice = this.calculatePriceBySpec(product, spec)
    const newPoints = this.calculatePointsBySpec(product, spec)
    
    this.setData({
      selectedSpec: spec,
      currentPrice: newPrice,
      currentPoints: newPoints
    })
  },

  // 根据规格计算价格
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

  // 根据规格计算积分
  calculatePointsBySpec(product, spec) {
    if (!product || !spec) return product?.points || 0
    
    // 获取基础积分（500g/份或1盒的积分）
    const basePoints = product.points || 0
    
    // 根据规格计算积分（与价格比例保持一致）
    // 礼盒类商品（规格为"盒"）
    if (spec.includes('盒')) {
      const boxCount = parseInt(spec) || 1
      return Math.round(basePoints * boxCount)
    }
    // 普通商品规格
    // 500g/份 -> 基础积分
    // 1000g/份 -> 基础积分 * 1.8
    // 2000g/份 -> 基础积分 * 3.5
    else if (spec.includes('500')) {
      return Math.round(basePoints)
    } else if (spec.includes('1000')) {
      return Math.round(basePoints * 1.8)
    } else if (spec.includes('2000')) {
      return Math.round(basePoints * 3.5)
    }
    
    // 默认返回基础积分
    return Math.round(basePoints)
  },

  // 选择支付方式
  selectPayment(e) {
    const method = e.currentTarget.dataset.method
    this.setData({
      paymentMethod: method
    })
  },

  // 确认购买
  confirmBuy() {
    const { product, quantity, buyType, paymentMethod, selectedSpec, currentPrice } = this.data
    
    if (!product) return
    
    // 检查库存
    if (product.stock < quantity) {
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      })
      return
    }
    
    // 关闭弹窗
    this.setData({ showBuyPopup: false })
    
    // 如果是加入购物车
    if (buyType === 'cart') {
      // 构建包含规格信息的商品对象
      const cartProduct = {
        ...product,
        price: currentPrice || product.price, // 使用根据规格计算的价格
        spec: selectedSpec // 保存选中的规格
      }
      app.addToCart(cartProduct, quantity)
      
      // 显示加入购物车成功弹窗
      const popup = this.selectComponent('#addToCartPopup')
      popup.show({
        image: XI_XIAOYOU_IMAGES.happy,
        title: '已加入购物车',
        subtitle: '继续购物或查看购物车',
        buttons: [
          {
            text: '继续购物',
            type: 'secondary',
            autoClose: true
          },
          {
            text: '查看购物车',
            type: 'primary',
            autoClose: true,
            callback: () => {
              wx.navigateTo({ url: '/pages/cart/cart' })
            }
          }
        ]
      })
      return
    }
    
    // 如果是积分兑换
    if (paymentMethod === 'points') {
      // 存储商品数据到临时存储，供积分兑换页面使用
      const tempProduct = {
        ...product,
        price: currentPrice || product.price,
        spec: selectedSpec
      }
      wx.setStorageSync('tempProduct', tempProduct)
      
      const pid = String(product._id || product.id || '')
      wx.navigateTo({
        url: `/pages/points-exchange/points-exchange?productId=${pid}&quantity=${quantity}&spec=${selectedSpec}`
      })
      return
    }
    
    // 普通购买，显示订单创建成功弹窗
    const buyPopup = this.selectComponent('#buySuccessPopup')
    buyPopup.show({
      image: XI_XIAOYOU_IMAGES.expecting,
      title: '订单已创建',
      subtitle: '跳转支付中...',
      autoCloseDuration: 1000
    })
    
    // 1秒后跳转订单确认页
    setTimeout(() => {
      const pid = String(product._id || product.id || '')
      wx.navigateTo({
        url: `/pages/order-confirm/order-confirm?productId=${pid}&quantity=${quantity}&type=buy&spec=${selectedSpec}`
      })
    }, 1000)
  },

  // 分享
  onShareAppMessage() {
    const { product } = this.data
    return {
      title: product.name,
      path: `/pages/product-detail/product-detail?id=${product._id}`,
      imageUrl: product.images[0]
    }
  },

  // 加入购物车弹窗关闭回调
  onAddToCartPopupClose() {
    // 弹窗关闭时的处理（如需要）
  },

  // 立即购买弹窗关闭回调
  onBuySuccessPopupClose() {
    // 弹窗关闭时的处理（如需要）
  }
})

