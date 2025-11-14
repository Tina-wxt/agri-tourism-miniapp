// pages/payment/payment.js
Page({
  data: {
    orderId: '',
    amount: 0,
    
    // 支付方式列表
    paymentMethods: [
      { 
        id: 'wechat', 
        name: '微信支付', 
        icon: 'wechat',
        desc: '推荐使用微信支付'
      },
      { 
        id: 'alipay', 
        name: '支付宝', 
        icon: 'alipay',
        desc: '支持支付宝支付'
      },
      { 
        id: 'points', 
        name: '积分支付', 
        icon: 'gold-coin-o',
        desc: '使用积分全额抵扣'
      },
      { 
        id: 'cod', 
        name: '货到付款', 
        icon: 'cash-back-record',
        desc: '送达后再付款'
      }
    ],
    
    // 选中的支付方式
    selectedMethod: 'wechat',
    
    // 支付中
    paying: false,
    
    // 倒计时（订单超时）
    countdown: 900, // 15分钟
    countdownText: '14:59'
  },

  timer: null,

  onLoad(options) {
    const orderId = options.orderId
    const amount = parseFloat(options.amount || 0)

    this.setData({
      orderId: orderId,
      amount: amount
    })

    // 开始倒计时
    this.startCountdown()
  },

  onUnload() {
    // 清除定时器
    if (this.timer) {
      clearInterval(this.timer)
    }
  },

  // 开始倒计时
  startCountdown() {
    this.timer = setInterval(() => {
      let { countdown } = this.data
      
      if (countdown <= 0) {
        clearInterval(this.timer)
        this.orderTimeout()
        return
      }

      countdown--
      const minutes = Math.floor(countdown / 60)
      const seconds = countdown % 60
      const countdownText = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`

      this.setData({
        countdown,
        countdownText
      })
    }, 1000)
  },

  // 订单超时
  orderTimeout() {
    wx.showModal({
      title: '订单已超时',
      content: '订单超过15分钟未支付，已自动取消',
      showCancel: false,
      success: () => {
        wx.redirectTo({
          url: '/pages/order-list/order-list'
        })
      }
    })
  },

  // 选择支付方式
  selectPaymentMethod(e) {
    const method = e.currentTarget.dataset.method
    this.setData({
      selectedMethod: method
    })
  },

  // 确认支付
  confirmPay() {
    const { orderId, selectedMethod, amount, paying } = this.data

    if (paying) return

    // 积分支付特殊处理
    if (selectedMethod === 'points') {
      this.payWithPoints()
      return
    }

    // 货到付款特殊处理
    if (selectedMethod === 'cod') {
      this.payWithCOD()
      return
    }

    // 模拟微信支付/支付宝支付
    this.mockPay()
  },

  // 模拟支付（微信/支付宝）
  mockPay() {
    const { orderId, selectedMethod, amount } = this.data

    this.setData({ paying: true })

    // 显示支付加载
    wx.showLoading({
      title: '支付中...',
      mask: true
    })

    // 调用云函数更新订单状态
    wx.cloud.callFunction({
      name: 'updateOrderStatus',
      data: {
        orderId: orderId,
        status: 'paid',
        paymentMethod: selectedMethod
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        // 计算赠送积分（订单金额的10%）
        const earnedPoints = Math.ceil(amount * 0.1 * 10)
        
        // 增加用户积分
        const app = getApp()
        app.addPoints(earnedPoints, `订单 ${orderId} 购物获得`, 'shopping')
        
        // 支付成功后，同步订单到"我拥有的"列表
        this.syncOrderToOwned(orderId)
        
        // 清除倒计时
        if (this.timer) {
          clearInterval(this.timer)
        }

        // 显示支付成功弹窗
        const popup = this.selectComponent('#paymentSuccessPopup')
        popup.show({
          image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_打卡成功庆祝.png',
          title: '支付成功',
          subtitle: `订单号：${orderId}，获得${earnedPoints}积分`,
          autoCloseDuration: 2000
        })

        // 2秒后跳转到订单详情
        setTimeout(() => {
          this.setData({ paying: false })
          wx.redirectTo({
            url: `/pages/order-detail/order-detail?id=${orderId}`
          })
        }, 2000)
      } else {
        this.setData({ paying: false })
        wx.showModal({
          title: '支付失败',
          content: res.result?.message || '支付失败，请重试',
          showCancel: false
        })
      }
    }).catch(err => {
      wx.hideLoading()
      this.setData({ paying: false })
      console.error('支付失败:', err)
      wx.showModal({
        title: '支付失败',
        content: '网络错误，请重试',
        showCancel: false
      })
    })
  },

  // 积分支付
  payWithPoints() {
    const { orderId, amount } = this.data
    const requiredPoints = Math.ceil(amount * 10)
    
    // 检查积分是否足够
    const userInfo = wx.getStorageSync('userInfo') || {}
    const currentPoints = userInfo.points || 0
    
    if (currentPoints < requiredPoints) {
      wx.showModal({
        title: '积分不足',
        content: `需要${requiredPoints}积分，当前${currentPoints}积分`,
        showCancel: false
      })
      return
    }

    wx.showModal({
      title: '积分支付',
      content: `需要消耗${requiredPoints}积分，确认支付？`,
      success: (res) => {
        if (res.confirm) {
          this.setData({ paying: true })
          
          wx.showLoading({
            title: '支付中...',
            mask: true
          })
          
          // 调用云函数进行积分支付
          wx.cloud.callFunction({
            name: 'payWithPoints',
            data: {
              orderId: orderId
            }
          }).then(res => {
            wx.hideLoading()
            this.setData({ paying: false })
            
            if (res.result && res.result.success) {
              // 更新本地用户积分
              userInfo.points = res.result.data.remainingPoints
              wx.setStorageSync('userInfo', userInfo)
              
              wx.showToast({
                title: '兑换成功！',
                icon: 'success',
                duration: 2000
              })

              if (this.timer) {
                clearInterval(this.timer)
              }

              setTimeout(() => {
                wx.redirectTo({
                  url: `/pages/order-detail/order-detail?orderId=${orderId}`
                })
              }, 2000)
            } else {
              wx.showModal({
                title: '支付失败',
                content: res.result?.message || '支付失败，请重试',
                showCancel: false
              })
            }
          }).catch(err => {
            wx.hideLoading()
            this.setData({ paying: false })
            console.error('积分支付失败:', err)
            wx.showModal({
              title: '支付失败',
              content: '网络错误，请重试',
              showCancel: false
            })
          })
        }
      }
    })
  },

  // 货到付款
  payWithCOD() {
    const { orderId, amount } = this.data

    wx.showModal({
      title: '货到付款',
      content: '您选择了货到付款，商品送达后请准备好现金',
      success: (res) => {
        if (res.confirm) {
          this.setData({ paying: true })
          
          wx.showLoading({
            title: '提交中...',
            mask: true
          })
          
          setTimeout(() => {
            // 更新本地订单状态
            let orders = wx.getStorageSync('orders') || []
            const orderIndex = orders.findIndex(o => o.id === orderId || o._id === orderId)
            
            if (orderIndex === -1) {
              wx.hideLoading()
              this.setData({ paying: false })
              wx.showModal({
                title: '提交失败',
                content: '订单不存在，请重试',
                showCancel: false
              })
              return
            }
            
            // 计算赠送积分（订单金额的10%，向上取整）
            const earnedPoints = Math.ceil(amount * 0.1 * 10)
            
            // 更新订单状态
            orders[orderIndex].status = 'paid'
            orders[orderIndex].paymentMethod = 'cod'
            orders[orderIndex].payTime = new Date().toISOString()
            wx.setStorageSync('orders', orders)
            
            // 更新用户积分到本地缓存
            const userInfo = wx.getStorageSync('userInfo') || {}
            userInfo.points = (userInfo.points || 0) + earnedPoints
            wx.setStorageSync('userInfo', userInfo)
            
            // 添加积分历史记录
            const pointsHistory = wx.getStorageSync('pointsHistory') || []
            pointsHistory.push({
              id: Date.now(),
              type: 'earn',
              amount: earnedPoints,
              description: `购物奖励（订单金额¥${amount.toFixed(2)}）`,
              createTime: new Date().toLocaleString()
            })
            wx.setStorageSync('pointsHistory', pointsHistory)
            
            wx.hideLoading()
            
            wx.showToast({
              title: '订单已提交',
              icon: 'success',
              duration: 2000
            })

            if (this.timer) {
              clearInterval(this.timer)
            }

            setTimeout(() => {
              wx.redirectTo({
                url: `/pages/order-detail/order-detail?orderId=${orderId}`
              })
            }, 2000)
          }, 1500)
        }
      }
    })
  },

  // 同步订单到"我拥有的"列表
  syncOrderToOwned(orderId) {
    // 获取订单详情
    const db = wx.cloud.database()
    db.collection('orders').doc(orderId).get()
      .then(res => {
        const order = res.data
        if (!order || order.orderType !== 'product' || !order.products || order.products.length === 0) {
          return
        }
        
        // 只同步已付款的订单
        if (order.status !== 'paid' && order.status !== 'shipped' && order.status !== 'completed') {
          return
        }

        // 获取收货人信息
        const recipient = order.address?.name || order.visitorName || order.contactName || '匿名'
        const phone = order.address?.phone || order.visitorPhone || order.contactPhone || ''
        const maskedPhone = phone ? phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''
        
        // 格式化订单时间（优先使用支付时间）
        const orderTime = this.formatDate(order.payTime || order.createTime)
        const purchaseDate = orderTime
        
        // 获取现有的拥有的物品列表
        let ownedItems = wx.getStorageSync('ownedItems') || []
        const existingIds = new Set(ownedItems.map(item => item.id))
        
        // 遍历订单中的每个商品
        order.products.forEach((product, productIndex) => {
          // 获取商品数量（如果quantity存在且大于0，否则默认为1）
          const quantity = (product.quantity && product.quantity > 0) ? product.quantity : 1
          
          // 为每个商品创建多个卡片（根据quantity）
          for (let i = 0; i < quantity; i++) {
            // 为每个商品实例创建唯一的ID（订单ID + 商品索引 + 实例索引）
            const itemId = `${order._id}_${productIndex}_${i}`
            
            // 如果已经存在，跳过
            if (existingIds.has(itemId)) continue
            existingIds.add(itemId)
            
            // 确定商品分类
            let category = 'food'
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
        
        // 保存到本地存储
        wx.setStorageSync('ownedItems', ownedItems)
      })
      .catch(err => {
        console.error('同步订单到拥有的物品失败:', err)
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

  // 支付成功弹窗关闭回调
  onPaymentPopupClose() {
    // 弹窗关闭时的处理（如需要）
  }
})

