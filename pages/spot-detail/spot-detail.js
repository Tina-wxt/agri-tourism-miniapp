// pages/spot-detail/spot-detail.js
// 景点详情页 - 完整版本
// 功能：景点详情、预约购票、用户评价、收藏、地图导航

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 景点ID
    spotId: '',
    
    // 景点详情
    spot: null,
    
    // 加载状态
    loading: true,
    
    // 当前图片索引
    currentImageIndex: 0,
    
    // 收藏状态
    isFavorite: false,
    
    // 预约状态
    hasBooked: false,
    bookedOrderId: '', // 已购票的订单ID
    
    // 打卡状态
    hasCheckedIn: false,
    
    // 预约弹窗
    showBookingModal: false,
    bookingDate: '',
    bookingTime: '',
    visitorCount: 1,
    visitorName: '',
    visitorPhone: '',
    minDate: new Date().getTime(),
    maxDate: new Date().getTime() + 30 * 24 * 60 * 60 * 1000,
    
    // 日期选择器
    showDatePopup: false,
    currentDate: new Date().getTime(),
    
    // 时间选择器
    showTimePopup: false,
    timeColumns: [
      { values: ['上午9点', '上午10点', '上午11点', '下午1点', '下午2点', '下午3点', '下午4点', '下午5点'] }
    ],
    
    // 评价相关
    reviews: [],
    reviewStats: {
      averageScore: 0,
      totalCount: 0
    },
    showReviewModal: false,
    userReview: {
      rating: 5,
      content: '',
      images: []
    },
    
    // 回复相关
    showReplyPopup: false,
    replyToId: '',
    replyToUserName: '',
    replyContent: '',
    
    // 360全景浏览
    showPanorama: false,
    panoramaImages: [],
    panoramaHotspots: [], // 全景热点标注
    currentPanoramaIndex: 0
  },

  onLoad(options) {
    const { id } = options
    if (id) {
      this.setData({ spotId: id })
      this.loadSpotDetail(id)
      this.loadReviews(id)
      this.checkFavoriteStatus(id)
      this.checkBookingStatus(id)
      this.checkCheckinStatus(id)
    }
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 刷新预约和打卡状态
    const { spotId } = this.data
    if (spotId) {
      this.checkBookingStatus(spotId)
      this.checkCheckinStatus(spotId)
    }
  },

  // 加载景点详情
  loadSpotDetail(id) {
    wx.showLoading({ title: '加载中...' })
    
    // 调用云数据库查询景点（使用 id 字段而不是 _id）
    const db = wx.cloud.database()
    db.collection('spots')
      .where({ id: String(id) })  // 使用 id 字段查询
      .get()
      .then(res => {
        wx.hideLoading()
        
        if (res.data && res.data.length > 0) {
          const spot = res.data[0]
          
          // 如果是南溪水乡（id=1），使用指定的图片
          if (String(id) === '1') {
            spot.images = [
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz2.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz3.jpg'
            ]
          }
          // 如果是南岩古寺（id=2），使用指定的图片
          if (String(id) === '2') {
            spot.images = [
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz2.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz3.png'
            ]
          }
          // 如果是杨石魂故居（id=3），使用指定的图片
          if (String(id) === '3') {
            spot.images = [
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw2.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw3.png'
            ]
          }
          // 如果是洪山洞风景区（id=4），使用指定的图片
          if (String(id) === '4') {
            spot.images = [
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd2.png',
              'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd3.png'
            ]
          }
          
          this.setData({
            spot: spot,
            loading: false,
            bookingDate: this.formatDate(new Date()),
            panoramaImages: spot.panoramaImages || [],
            panoramaHotspots: spot.panoramaHotspots || []
          })
        } else {
          this.setData({ 
            loading: false,
            spot: null
          })
          wx.showToast({
            title: '景点不存在',
            icon: 'none',
            duration: 2000
          })
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载景点详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({
          title: '加载失败，请重试',
          icon: 'none',
          duration: 2000
        })
      })
  },

  // 加载评价
  loadReviews(spotId) {
    // 调用云数据库查询评价
    const db = wx.cloud.database()
    
    db.collection('spot_reviews')
      .where({ spotId: spotId })
      .orderBy('createTime', 'desc')
      .limit(50)
      .get()
      .then(res => {
        let reviews = res.data || []
        
        // 兼容字段格式
        reviews = reviews.map(review => ({
          ...review,
          id: review.id || review._id,
          isLiked: false, // 默认未点赞
          replies: review.replies || []
        }))
        
        // 计算平均分
        const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 5), 0)
        const averageScore = reviews.length > 0 ? (totalRating / reviews.length).toFixed(1) : 0

        this.setData({
          reviews,
          reviewStats: {
            averageScore: parseFloat(averageScore),
            totalCount: reviews.length
          }
        })
      })
      .catch(err => {
        console.error('加载评价失败:', err)
        this.setData({
          reviews: [],
          reviewStats: {
            averageScore: 0,
            totalCount: 0
          }
        })
      })
  },

  // 检查收藏状态
  checkFavoriteStatus(spotId) {
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: {
        itemType: 'spot'
      }
    }).then(res => {
      if (res.result && res.result.success) {
        const isFavorite = res.result.data.some(item => item.itemId === spotId)
        this.setData({ isFavorite })
      }
    }).catch(err => {
      console.error('检查收藏状态失败:', err)
      // 降级到本地存储
      const favorites = wx.getStorageSync('favorites') || []
      const isFavorite = favorites.some(item => item.id === spotId && item.type === 'spot')
      this.setData({ isFavorite })
    })
  },

  // 检查预约状态
  checkBookingStatus(spotId) {
    // 从云数据库查询该景点的已支付订单
    const db = wx.cloud.database()
    db.collection('orders')
      .where({
        _openid: '{openid}',
        orderType: 'spot',
        targetId: String(spotId),
        status: db.command.in(['paid', 'completed'])
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          this.setData({ 
            hasBooked: true,
            bookedOrderId: res.data[0]._id
          })
        } else {
          this.setData({ 
            hasBooked: false,
            bookedOrderId: ''
          })
        }
      })
      .catch(err => {
        console.error('查询订单失败:', err)
      })
  },

  // 检查打卡状态
  checkCheckinStatus(spotId) {
    const checkinList = wx.getStorageSync('checkinList') || []
    const hasCheckedIn = checkinList.some(item => item.pointId === spotId)
    this.setData({ hasCheckedIn })
  },

  // 切换收藏
  toggleFavorite() {
    const { spot, isFavorite } = this.data
    
    wx.showLoading({ title: isFavorite ? '取消中...' : '收藏中...' })

    if (isFavorite) {
      // 取消收藏
      wx.cloud.callFunction({
        name: 'removeFavorite',
        data: {
          itemId: spot.id || spot._id,
          itemType: 'spot'
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '已取消收藏',
            icon: 'success'
          })
          this.setData({ isFavorite: false })
        } else {
          wx.showToast({
            title: res.result?.message || '操作失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('取消收藏失败:', err)
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        })
      })
    } else {
      // 添加收藏
      wx.cloud.callFunction({
        name: 'addFavorite',
        data: {
          itemId: spot.id || spot._id,
          itemType: 'spot',
          itemName: spot.name,
          itemImage: spot.images ? spot.images[0] : '',
          itemPrice: spot.price || 0
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '收藏成功',
            icon: 'success'
          })
          this.setData({ isFavorite: true })
        } else {
          wx.showToast({
            title: res.result?.message || '操作失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('添加收藏失败:', err)
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        })
      })
    }
  },

  // 图片轮播变化
  onSwiperChange(e) {
    this.setData({
      currentImageIndex: e.detail.current
    })
  },

  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset
    wx.previewImage({
      current: url,
      urls: this.data.spot.images
    })
  },

  // 打开地图导航
  openNavigation() {
    const { spot } = this.data
    
    if (!spot.lat || !spot.lng) {
      wx.showToast({
        title: '暂无位置信息',
        icon: 'none'
      })
      return
    }
    
    wx.openLocation({
      latitude: spot.lat,
      longitude: spot.lng,
      name: spot.name,
      address: spot.address,
      scale: 15
    })
  },

  // 拨打电话
  callPhone() {
    const { spot } = this.data
    wx.makePhoneCall({
      phoneNumber: spot.phone
    })
  },

  // 查看已购票订单
  viewTicketOrder() {
    const { bookedOrderId } = this.data
    
    if (!bookedOrderId) {
      wx.showToast({
        title: '订单信息加载中',
        icon: 'none'
      })
      return
    }
    
    // 跳转到订单详情页，显示电子票
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${bookedOrderId}`
    })
  },
  
  // 打开预约弹窗
  openBookingModal() {
    const { hasBooked, spot } = this.data
    
    // 如果已购票，直接跳转到订单详情
    if (hasBooked) {
      this.viewTicketOrder()
      return
    }
    
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再预约',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }

    this.setData({ 
      showBookingModal: true,
      visitorName: userInfo.nickName || ''
    })
  },

  // 关闭预约弹窗
  closeBookingModal() {
    this.setData({ showBookingModal: false })
  },

  // 日期选择
  // 显示日期选择器
  showDatePicker() {
    this.setData({
      showDatePopup: true
    })
  },

  // 关闭日期选择器
  closeDatePicker() {
    this.setData({
      showDatePopup: false
    })
  },

  // 日期确认
  onDateConfirm(e) {
    this.setData({
      bookingDate: this.formatDate(new Date(e.detail)),
      showDatePopup: false
    })
  },

  // 显示时间选择器
  showTimePicker() {
    this.setData({
      showTimePopup: true
    })
  },

  // 关闭时间选择器
  closeTimePicker() {
    this.setData({
      showTimePopup: false
    })
  },

  // 时间确认
  onTimeConfirm(e) {
    this.setData({
      bookingTime: e.detail.value,
      showTimePopup: false
    })
  },

  // 游客数量变化
  onCountChange(e) {
    this.setData({
      visitorCount: e.detail
    })
  },

  // 姓名输入
  onNameInput(e) {
    this.setData({
      visitorName: e.detail
    })
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({
      visitorPhone: e.detail
    })
  },

  // 确认预约
  confirmBooking() {
    const { spot, bookingDate, bookingTime, visitorCount, visitorName, visitorPhone } = this.data

    // 表单验证
    if (!visitorName) {
      wx.showToast({
        title: '请输入姓名',
        icon: 'none'
      })
      return
    }

    if (!visitorPhone || !/^1[3-9]\d{9}$/.test(visitorPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      })
      return
    }

    if (!bookingTime) {
      wx.showToast({
        title: '请选择游览时间',
        icon: 'none'
      })
      return
    }

    // 创建预约订单
    const totalAmount = spot.price * visitorCount
    
    this.closeBookingModal()
    wx.showLoading({ title: '创建订单...' })

    // 创建订单数据
    const db = wx.cloud.database()
    const orderData = {
      orderType: 'spot',
      targetId: spot.id || spot._id,
      targetName: spot.name,
      products: [{
        _id: spot.id || spot._id,
        name: spot.name,
        image: spot.images ? spot.images[0] : '',
        price: spot.price,
        quantity: visitorCount
      }],
      bookingDate: bookingDate,
      bookingTime: bookingTime,
      visitorName: visitorName,
      visitorPhone: visitorPhone,
      visitorCount: visitorCount,
      goodsAmount: totalAmount,
      deliveryFee: 0,
      totalAmount: totalAmount,
      status: 'pending',
      createTime: new Date()
    }

    // 保存订单到云数据库
    db.collection('orders').add({
      data: orderData
    }).then(res => {
      wx.hideLoading()
      const orderId = res._id
      
      // 保存订单ID
      this.setData({ 
        bookedOrderId: orderId,
        hasBooked: true
      })

      // 如果需要支付，跳转到支付页面
      if (totalAmount > 0) {
        wx.showModal({
          title: '确认预订',
          content: `总金额：¥${totalAmount}\n是否前往支付？`,
          success: (modalRes) => {
            if (modalRes.confirm) {
              wx.navigateTo({
                url: `/pages/payment/payment?orderId=${orderId}&amount=${totalAmount}`
              })
            } else {
              wx.showToast({
                title: '订单已创建，可稍后支付',
                icon: 'none',
                duration: 2000
              })
              setTimeout(() => {
                wx.navigateTo({
                  url: `/pages/order-detail/order-detail?id=${orderId}`
                })
              }, 2000)
            }
          }
        })
      } else {
        // 免费预约，不需要支付
        wx.showToast({
          title: '预约成功',
          icon: 'success'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('创建订单失败:', err)
      wx.showToast({
        title: '创建订单失败，请重试',
        icon: 'none'
      })
    })
  },

  // 景点打卡
  handleCheckin() {
    const { spot, hasCheckedIn } = this.data
    
    if (hasCheckedIn) {
      wx.showToast({
        title: '您已打卡过了',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '打卡中...' })
    
    // 调用云函数打卡
    wx.cloud.callFunction({
      name: 'checkin',
      data: {
        pointId: spot.id || spot._id,
        pointName: spot.name,
        pointType: 'spot',
        location: spot.address,
        image: spot.images[0],
        lat: spot.lat,
        lng: spot.lng
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        // 更新状态
        this.setData({ hasCheckedIn: true })

        wx.showToast({
          title: res.result.message || '打卡成功，获得10积分',
          icon: 'success',
          duration: 2000
        })
        
        // 震动反馈
        wx.vibrateShort()
      } else {
        wx.showToast({
          title: res.result?.message || '打卡失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('打卡失败:', err)
      wx.showToast({
        title: '打卡失败，请重试',
        icon: 'none'
      })
    })
  },

  // 打开评价弹窗
  openReviewModal() {
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再评价',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }

    this.setData({ showReviewModal: true })
  },

  // 关闭评价弹窗
  closeReviewModal() {
    this.setData({ showReviewModal: false })
  },

  // 评分变化
  onRatingChange(e) {
    this.setData({
      'userReview.rating': e.detail
    })
  },

  // 评价内容输入
  onReviewInput(e) {
    this.setData({
      'userReview.content': e.detail.value
    })
  },

  // 选择评价图片
  chooseReviewImages() {
    wx.chooseImage({
      count: 9 - this.data.userReview.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const images = [...this.data.userReview.images, ...res.tempFilePaths]
        this.setData({
          'userReview.images': images
        })
      }
    })
  },

  // 删除评价图片
  deleteReviewImage(e) {
    const { index } = e.currentTarget.dataset
    const images = this.data.userReview.images.filter((_, i) => i !== index)
    this.setData({
      'userReview.images': images
    })
  },

  // 提交评价
  submitReview() {
    const { userReview, spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')

    // 验证评价内容（去除空格后检查）
    const content = (userReview.content || '').trim()
    if (!content) {
      wx.showToast({
        title: '请输入评价内容',
        icon: 'none'
      })
      return
    }

    // 创建评价
    const review = {
      id: 'review-' + Date.now(),
      spotId,
      userId: 'user-' + Date.now(),
      userName: userInfo.nickName,
      avatar: userInfo.avatarUrl || '/images/panda.png',
      rating: userReview.rating,
      content: userReview.content,
      images: userReview.images,
      date: this.formatDate(new Date()),
      likes: 0,
      isLiked: false,
      replies: []
    }

    // 添加到评价列表
    // 调用云函数创建评价
    wx.showLoading({ title: '发布中...' })
    wx.cloud.callFunction({
      name: 'createReview',
      data: {
        spotId: spotId,
        spotName: this.data.spot.name,
        rating: userReview.rating,
        content: content, // 使用trim后的内容
        images: userReview.images || []
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        wx.showToast({
          title: '发表成功',
          icon: 'success'
        })
        
        // 重新加载评价列表
        this.loadReviews(spotId)
        
        // 重置评价表单
        this.setData({
          userReview: {
            rating: 5,
            content: '',
            images: []
          }
        })
        
        this.closeReviewModal()
      } else {
        wx.showToast({
          title: res.result?.message || '发布失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('发布评价失败:', err)
      wx.showToast({
        title: '发布失败，请重试',
        icon: 'none'
      })
    })
  },

  // 滚动到讨论区域
  scrollToDiscussion() {
    wx.pageScrollTo({
      selector: '#discussion-section',
      duration: 300
    })
  },

  // 显示回复输入框
  showReplyInput(e) {
    const { id, username } = e.currentTarget.dataset
    
    // 检查登录状态
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo || !userInfo.nickName) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再回复',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/user/user'
            })
          }
        }
      })
      return
    }
    
    this.setData({
      showReplyPopup: true,
      replyToId: id,
      replyToUserName: username,
      replyContent: ''
    })
  },

  // 回复输入
  onReplyInput(e) {
    this.setData({
      replyContent: e.detail.value
    })
  },

  // 关闭回复弹窗
  closeReplyPopup() {
    this.setData({
      showReplyPopup: false,
      replyToId: '',
      replyToUserName: '',
      replyContent: ''
    })
  },

  // 提交回复
  submitReply() {
    const { replyToId, replyContent, spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')
    
    if (!replyContent.trim()) {
      wx.showToast({
        title: '请输入回复内容',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '发送中...' })

    // 创建回复对象
    const reply = {
      userName: userInfo.nickName || '匿名用户',
      content: replyContent.trim(),
      time: new Date().toISOString()
    }

    // 更新本地数据
    const reviews = this.data.reviews.map(review => {
      if (review.id === replyToId) {
        const replies = review.replies || []
        replies.push(reply)
        return { ...review, replies }
      }
      return review
    })

    // 保存到本地存储
    let allReviews = wx.getStorageSync('spotReviews') || {}
    if (!allReviews[spotId]) {
      allReviews[spotId] = []
    }
    allReviews[spotId] = reviews
    wx.setStorageSync('spotReviews', allReviews)

    this.setData({ reviews })
    this.closeReplyPopup()

    wx.hideLoading()
    wx.showToast({
      title: '回复成功',
      icon: 'success'
    })
  },

  // 点赞评价
  likeReview(e) {
    const { id } = e.currentTarget.dataset
    const { spotId } = this.data
    const userInfo = wx.getStorageSync('userInfo')
    
    if (!userInfo || !userInfo.nickName) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    // 获取用户点赞记录
    let likedReviews = wx.getStorageSync('likedReviews') || {}
    const userLikedKey = `${userInfo.nickName}_${spotId}`
    let userLiked = likedReviews[userLikedKey] || []

    const reviews = this.data.reviews.map(review => {
      if (review.id === id) {
        const isLiked = userLiked.includes(id)
        
        if (isLiked) {
          // 取消点赞
          userLiked = userLiked.filter(rid => rid !== id)
          return {
            ...review,
            likes: Math.max(0, (review.likes || 0) - 1),
            isLiked: false
          }
        } else {
          // 点赞
          userLiked.push(id)
          return {
            ...review,
            likes: (review.likes || 0) + 1,
            isLiked: true
          }
        }
      }
      return review
    })

    // 保存用户点赞记录
    likedReviews[userLikedKey] = userLiked
    wx.setStorageSync('likedReviews', likedReviews)

    // 保存评价数据
    let allReviews = wx.getStorageSync('spotReviews') || {}
    allReviews[spotId] = reviews
    wx.setStorageSync('spotReviews', allReviews)

    this.setData({ reviews })

    wx.vibrateShort()
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 打开360全景浏览
  openPanorama() {
    if (this.data.panoramaImages.length === 0) {
      wx.showToast({
        title: '暂无全景图',
        icon: 'none'
      })
      return
    }
    
    this.setData({
      showPanorama: true,
      currentPanoramaIndex: 0
    })
  },

  // 关闭全景浏览
  closePanorama() {
    this.setData({
      showPanorama: false
    })
  },

  // 全景图切换
  onPanoramaChange(e) {
    this.setData({
      currentPanoramaIndex: e.detail.current
    })
  },

  // 切换回复展开/折叠
  toggleReplies(e) {
    const { id } = e.currentTarget.dataset
    const reviews = this.data.reviews.map(review => {
      if (review.id === id) {
        return {
          ...review,
          showAllReplies: !review.showAllReplies
        }
      }
      return review
    })
    this.setData({ reviews })
  },

  // 分享给好友（优化版，带积分奖励）
  onShareAppMessage() {
    const { spot } = this.data
    
    return {
      title: `${spot.name} - 南溪水乡文旅`,
      path: `/pages/spot-detail/spot-detail?id=${spot.id}`,
      imageUrl: spot.images[0],
      success: () => {
        // 分享成功奖励积分
        const userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          userInfo.points = (userInfo.points || 0) + 5
          wx.setStorageSync('userInfo', userInfo)
          
          wx.showToast({
            title: '分享成功 +5积分',
            icon: 'success'
          })
        }
      }
    }
  },

  // 分享到朋友圈（优化版，带积分奖励）
  onShareTimeline() {
    const { spot } = this.data
    
    // 分享成功奖励积分
    setTimeout(() => {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo) {
        userInfo.points = (userInfo.points || 0) + 5
        wx.setStorageSync('userInfo', userInfo)
        
        wx.showToast({
          title: '分享成功 +5积分',
          icon: 'success'
        })
      }
    }, 500)
    
    return {
      title: `${spot.name} - 南溪水乡文旅`,
      query: `id=${spot.id}`,
      imageUrl: spot.images[0]
    }
  },

  // 返回上一页
  navigateBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }
    })
  }
})
