// pages/my-owned/my-owned.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    ownedItems: [],
    totalValue: 0,
    categoryCount: {
      bag: 0,
      food: 0
    }
  },

  onLoad() {
    this.loadOwnedItems()
    // 显示AI悬浮按钮
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  onShow() {
    this.loadOwnedItems()
  },

  // 加载拥有的物品
  loadOwnedItems() {
    wx.showLoading({ title: '加载中...' })
    
    // 从云数据库获取已付款和已完成的商品订单（只要付款就算拥有）
    const db = wx.cloud.database()
    const _ = db.command
    
    // 查询所有已付款的订单（包括没有orderType字段的旧订单，兼容处理）
    // 先查询所有已付款订单，然后在代码中过滤出商品订单
    db.collection('orders')
      .where({
        status: _.in(['paid', 'shipped', 'completed'])
      })
      .orderBy('payTime', 'desc')
      .get()
      .then(res => {
        wx.hideLoading()
        
        // 将订单中的商品转换为拥有的物品
        const ownedItems = []
        const processedItemIds = new Set() // 用于去重
        
        // 过滤出商品订单（排除酒店订单）
        const productOrders = res.data.filter(order => {
          // 排除酒店订单，如果orderType不存在或为空，则认为是商品订单（兼容旧数据）
          return !order.orderType || order.orderType !== 'hotel'
        })
        
        productOrders.forEach(order => {
          if (!order.products || order.products.length === 0) return
          
          // 获取收货人信息
          const recipient = order.address?.name || order.visitorName || order.contactName || '匿名'
          const phone = order.address?.phone || order.visitorPhone || order.contactPhone || ''
          const maskedPhone = phone ? phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''
          
          // 格式化订单时间（优先使用支付时间，因为付款就算拥有）
          const orderTime = this.formatDate(order.payTime || order.completeTime || order.createTime)
          const purchaseDate = orderTime
          
          // 遍历订单中的每个商品
          order.products.forEach((product, productIndex) => {
            // 获取商品数量（如果quantity存在且大于0，否则默认为1）
            const quantity = (product.quantity && product.quantity > 0) ? product.quantity : 1
            
            // 为每个商品创建多个卡片（根据quantity）
            for (let i = 0; i < quantity; i++) {
              // 为每个商品实例创建唯一的ID（订单ID + 商品索引 + 实例索引）
              const itemId = `${order._id}_${productIndex}_${i}`
              
              // 如果已经处理过这个商品实例，跳过
              if (processedItemIds.has(itemId)) continue
              processedItemIds.add(itemId)
              
              // 确定商品分类
              let category = 'food' // 默认为食品
              if (product.category) {
                category = product.category
              } else if (product.name && (product.name.includes('包') || product.name.includes('袋'))) {
                category = 'bag'
              }
              
              // 创建拥有的物品对象
              const ownedItem = {
                id: itemId,
                productId: product._id || product.id || '',
                name: product.name || '商品',
                image: product.image || product.img || '',
                spec: product.spec || product.specification || '',
                price: product.price || 0,
                quantity: 1, // 每个卡片代表1个商品
                purchaseDate: purchaseDate,
                orderTime: orderTime,
                category: category,
                recipient: recipient,
                phone: maskedPhone,
                orderId: order._id,
                orderNo: order.orderNo || order._id
              }
              
              ownedItems.push(ownedItem)
            }
          })
        })
        
        // 保存到本地存储（用于离线访问）
        wx.setStorageSync('ownedItems', ownedItems)
        
        // 计算总价值和分类统计
        // 总价值 = 所有商品的价格总和
        const totalValue = ownedItems.reduce((sum, item) => sum + (item.price || 0), 0)
        const categoryCount = {
          bag: ownedItems.filter(item => item.category === 'bag').length,
          food: ownedItems.filter(item => item.category === 'food').length
        }

        this.setData({
          ownedItems,
          totalValue: totalValue.toFixed(0),
          categoryCount
        })
        
        console.log('加载拥有的物品完成，共', ownedItems.length, '件')
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载拥有的物品失败:', err)
        
        // 降级：从本地存储读取
        const ownedItems = wx.getStorageSync('ownedItems') || []
        const totalValue = ownedItems.reduce((sum, item) => sum + (item.price || 0), 0)
        const categoryCount = {
          bag: ownedItems.filter(item => item.category === 'bag').length,
          food: ownedItems.filter(item => item.category === 'food').length
        }

        this.setData({
          ownedItems,
          totalValue: totalValue.toFixed(0),
          categoryCount
        })
        
        if (ownedItems.length === 0) {
          wx.showToast({
            title: '暂无拥有的物品',
            icon: 'none'
          })
        }
      })
  },

  // 格式化日期
  formatDate(date) {
    if (!date) return ''
    
    const d = date instanceof Date ? date : new Date(date)
    if (isNaN(d.getTime())) return ''
    
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    
    return `${year}.${month}.${day}`
  },

  // 查看物品详情
  viewItemDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/owned-item-detail/owned-item-detail?id=${id}`
    })
  }
})

