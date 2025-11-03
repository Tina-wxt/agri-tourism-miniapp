// pages/product-detail/product-detail.js
import { productApi } from '../../utils/api'

const app = getApp()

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
    
    // 支付方式：normal-普通支付，points-积分兑换
    paymentMethod: 'normal'
  },

  onLoad(options) {
    const productId = options.id
    if (productId) {
      this.setData({ productId })
      this.loadProductDetail(productId)
    }
  },

  onShow() {
    // 检查是否已收藏
    this.checkFavorite()
  },

  // 加载商品详情
  loadProductDetail(productId) {
    this.setData({ loading: true })
    
    // 使用本地mock数据
    setTimeout(() => {
      const mockProduct = this.getMockProduct(productId)
      if (mockProduct) {
        this.setData({
          product: mockProduct,
          loading: false
        })
      } else {
        this.setData({ loading: false })
        wx.showModal({
          title: '提示',
          content: '商品不存在',
          showCancel: false,
          success: () => {
            wx.navigateBack()
          }
        })
      }
    }, 500)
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
          'https://via.placeholder.com/750x750/D2691E/FFFFFF?text=红松茸1',
          'https://via.placeholder.com/750x750/CD853F/FFFFFF?text=红松茸2',
          'https://via.placeholder.com/750x750/F4A460/FFFFFF?text=红松茸3'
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
          'https://via.placeholder.com/750x750/FF6347/FFFFFF?text=樱桃番茄1',
          'https://via.placeholder.com/750x750/FF7F50/FFFFFF?text=樱桃番茄2',
          'https://via.placeholder.com/750x750/FFA07A/FFFFFF?text=樱桃番茄3'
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
      }
    }
    
    return mockProducts[productId] || mockProducts['1']
  },

  // 检查是否已收藏
  checkFavorite() {
    const favorites = wx.getStorageSync('favorites') || []
    const isFavorite = favorites.some(item => item._id === this.data.productId)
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
    this.setData({
      showBuyPopup: true,
      buyType: type,
      quantity: 1, // 重置数量
      selectedSpec: '500g/份', // 重置规格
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
    this.setData({
      selectedSpec: spec
    })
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
    const { product, quantity, buyType, paymentMethod, selectedSpec } = this.data
    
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
      app.addToCart(product, quantity)
      return
    }
    
    // 如果是积分兑换
    if (paymentMethod === 'points') {
      wx.navigateTo({
        url: `/pages/points-exchange/points-exchange?productId=${product._id}&quantity=${quantity}&spec=${selectedSpec}`
      })
      return
    }
    
    // 普通购买，跳转订单确认页
    wx.navigateTo({
      url: `/pages/order-confirm/order-confirm?productId=${product._id}&quantity=${quantity}&type=buy&spec=${selectedSpec}`
    })
  },

  // 分享
  onShareAppMessage() {
    const { product } = this.data
    return {
      title: product.name,
      path: `/pages/product-detail/product-detail?id=${product._id}`,
      imageUrl: product.images[0]
    }
  }
})

