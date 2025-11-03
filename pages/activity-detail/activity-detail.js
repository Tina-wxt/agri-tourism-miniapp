// pages/activity-detail/activity-detail.js
// 页面名称：活动详情（activity-detail）
// 页面定位：展示活动完整信息并提供报名功能

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 活动ID
    activityId: '',
    
    // 活动详情数据
    activity: null,
    
    // 是否已报名
    hasEnrolled: false,
    enrolledOrderId: '', // 已报名的订单ID
    
    // 是否已收藏
    isFavorite: false,
    
    // 报名人数选择
    enrollCount: 1,
    
    // 报名弹窗
    showEnrollModal: false,
    
    // 联系电话
    contactPhone: ''
  },
  
  onLoad(options) {
    const { id, quickEnroll } = options;
    this.setData({ activityId: id });
    this.loadActivityDetail(id);
    this.checkEnrollStatus(id);
    
    // 如果是快速报名，加载完成后自动打开报名弹窗
    if (quickEnroll === '1') {
      setTimeout(() => {
        this.openEnrollModal();
      }, 500);
    }
  },
  
  onShow() {
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
  },
  
  // 加载活动详情
  loadActivityDetail(id) {
    // 模拟接口请求
    setTimeout(() => {
      const mockActivity = {
        id: id,
        name: '客家糍粑制作体验',
        coverImg: 'https://via.placeholder.com/750x400/8B4513/FFFFFF?text=糍粑制作',
        images: [
          'https://via.placeholder.com/750x400/8B4513/FFFFFF?text=糍粑制作1',
          'https://via.placeholder.com/750x400/CD853F/FFFFFF?text=糍粑制作2',
          'https://via.placeholder.com/750x400/DEB887/FFFFFF?text=糍粑制作3'
        ],
        time: '2025-05-10 09:00-16:00',
        place: '新溪村文化活动中心',
        price: 68,
        tags: ['亲子', '手工', '传统'],
        participants: 23,
        maxParticipants: 30,
        status: 'enrolling',
        organizer: '新溪村委会',
        contactPhone: '0663-2831234',
        description: '体验传统客家美食糍粑的制作过程，了解客家饮食文化。活动包含糍粑制作教学、品尝、互动游戏等环节，适合家庭亲子参与。',
        schedule: [
          { time: '09:00-09:30', content: '签到集合' },
          { time: '09:30-11:00', content: '糍粑制作教学与体验' },
          { time: '11:00-12:00', content: '品尝与互动游戏' },
          { time: '12:00-13:30', content: '午餐（客家特色）' },
          { time: '13:30-15:30', content: '客家文化参观' },
          { time: '15:30-16:00', content: '合影留念，活动结束' }
        ],
        included: [
          '糍粑制作材料及工具',
          '客家特色午餐',
          '活动保险',
          '纪念品一份'
        ],
        notes: [
          '请提前15分钟到达签到',
          '建议穿着舒适的衣服',
          '儿童需家长陪同',
          '如需取消请提前24小时联系'
        ]
      };
      
      this.setData({ activity: mockActivity });
      
      // 检查是否已报名
      this.checkEnrollStatus(id);
      
      // 检查是否已收藏
      this.checkFavoriteStatus(id);
    }, 300);
  },
  
  // 检查报名状态
  checkEnrollStatus(id) {
    const enrolledActivities = wx.getStorageSync('enrolledActivities') || [];
    const hasEnrolled = enrolledActivities.includes(id);
    this.setData({ hasEnrolled });
  },
  
  // 检查收藏状态
  checkFavoriteStatus(id) {
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: { itemType: 'activity' }
    }).then(res => {
      if (res.result && res.result.success) {
        const isFavorite = res.result.data.some(item => item.itemId === id)
        this.setData({ isFavorite })
      }
    }).catch(err => {
      console.error('检查收藏状态失败:', err)
    })
  },
  
  // 收藏/取消收藏
  toggleFavorite() {
    const { activity, activityId, isFavorite } = this.data
    wx.showLoading({ title: isFavorite ? '取消中...' : '收藏中...' })

    const functionName = isFavorite ? 'removeFavorite' : 'addFavorite'
    const data = isFavorite ? {
      itemId: activityId,
      itemType: 'activity'
    } : {
      itemId: activityId,
      itemType: 'activity',
      itemName: activity.name,
      itemImage: activity.coverImg || '',
      itemPrice: activity.price || 0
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
  
  // 图片预览
  previewImage(e) {
    const { current } = e.currentTarget.dataset;
    wx.previewImage({
      current: current,
      urls: this.data.activity.images
    });
  },
  
  // 拨打电话
  callPhone() {
    wx.makePhoneCall({
      phoneNumber: this.data.activity.contactPhone,
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        });
      }
    });
  },
  
  // 打开地图导航
  openNavigation() {
    const { activity } = this.data
    
    if (!activity.lat || !activity.lng) {
      wx.showToast({
        title: '暂无位置信息',
        icon: 'none'
      })
      return
    }
    
    wx.openLocation({
      latitude: activity.lat,
      longitude: activity.lng,
      name: activity.name,
      address: activity.place || activity.address || '',
      scale: 15
    })
  },
  
  // 分享活动
  // 分享成功回调
  onShareSuccess() {
    // 分享成功，奖励积分
    const userInfo = wx.getStorageSync('userInfo') || {}
    const sharePoints = 5 // 分享奖励5积分
    
    // 更新用户积分
    const db = wx.cloud.database()
    db.collection('users').where({
      _openid: '{openid}'
    }).update({
      data: {
        points: db.command.inc(sharePoints)
      }
    }).then(() => {
      wx.showToast({
        title: `分享成功，获得${sharePoints}积分`,
        icon: 'success'
      })
      
      // 更新本地用户信息
      userInfo.points = (userInfo.points || 0) + sharePoints
      wx.setStorageSync('userInfo', userInfo)
    }).catch(err => {
      console.error('更新积分失败:', err)
    })
  },
  // 检查报名状态
  checkEnrollStatus(activityId) {
    // 从云数据库查询该活动的已支付订单
    const db = wx.cloud.database()
    db.collection('orders')
      .where({
        _openid: '{openid}',
        orderType: 'activity',
        targetId: String(activityId),
        status: db.command.in(['paid', 'completed'])
      })
      .orderBy('createTime', 'desc')
      .limit(1)
      .get()
      .then(res => {
        if (res.data && res.data.length > 0) {
          this.setData({ 
            hasEnrolled: true,
            enrolledOrderId: res.data[0]._id
          })
        } else {
          this.setData({ 
            hasEnrolled: false,
            enrolledOrderId: ''
          })
        }
      })
      .catch(err => {
        console.error('查询报名状态失败:', err)
      })
  },
  
  // 查看已报名订单
  viewEnrollOrder() {
    const { enrolledOrderId } = this.data
    
    if (!enrolledOrderId) {
      wx.showToast({
        title: '订单信息加载中',
        icon: 'none'
      })
      return
    }
    
    // 跳转到订单详情页
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${enrolledOrderId}`
    })
  },
  
  // 打开报名弹窗
  openEnrollModal() {
    const { activity, hasEnrolled } = this.data;
    
    if (activity.status === 'full') {
      wx.showToast({
        title: '活动已满员',
        icon: 'none'
      });
      return;
    }
    
    if (activity.status === 'ended') {
      wx.showToast({
        title: '活动已结束',
        icon: 'none'
      });
      return;
    }
    
    if (hasEnrolled) {
      // 如果已报名，跳转到订单详情
      this.viewEnrollOrder();
      return;
    }
    
    this.setData({ showEnrollModal: true });
  },
  
  // 关闭报名弹窗
  closeEnrollModal() {
    this.setData({ showEnrollModal: false });
  },
  
  // 人数变化
  onCountChange(e) {
    this.setData({ enrollCount: e.detail });
  },
  
  // 电话输入
  onPhoneInput(e) {
    this.setData({ contactPhone: e.detail.value });
  },
  
  // 确认报名
  confirmEnroll() {
    const { enrollCount, contactPhone, activity } = this.data;
    
    if (!contactPhone) {
      wx.showToast({
        title: '请输入联系电话',
        icon: 'none'
      });
      return;
    }
    
    if (!/^1[3-9]\d{9}$/.test(contactPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }
    
    // 计算总价
    const totalPrice = activity.price * enrollCount;
    
    // 关闭弹窗
    this.closeEnrollModal();
    
    // 如果需要支付，先创建订单再跳转支付
    if (totalPrice > 0) {
      // 创建活动报名订单
      wx.showLoading({ title: '创建订单...' })
      
      const db = wx.cloud.database()
      const orderData = {
        orderType: 'activity',
        targetId: activity.id || activity._id,
        targetName: activity.name,
        products: [{
          _id: activity.id || activity._id,
          name: activity.name,
          image: activity.images ? activity.images[0] : '',
          price: activity.price,
          quantity: enrollCount
        }],
        bookingDate: activity.startDate || '',
        bookingTime: activity.startTime || '',
        visitorName: '游客',
        visitorPhone: contactPhone,
        visitorCount: enrollCount,
        goodsAmount: totalPrice,
        deliveryFee: 0,
        totalAmount: totalPrice,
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
          enrolledOrderId: orderId,
          hasEnrolled: true
        })
        
        // 跳转到支付页面
        wx.navigateTo({
          url: `/pages/payment/payment?orderId=${orderId}&amount=${totalPrice}`
        })
      }).catch(err => {
        wx.hideLoading()
        console.error('创建订单失败:', err)
        wx.showToast({
          title: '创建订单失败，请重试',
          icon: 'none'
        })
      })
    } else {
      // 免费活动，也要创建订单
      wx.showLoading({ title: '报名中...' })
      
      const db = wx.cloud.database()
      const orderData = {
        orderType: 'activity',
        targetId: activity.id || activity._id,
        targetName: activity.name,
        contactPhone: contactPhone,
        participantCount: enrollCount,
        totalAmount: 0,
        status: 'paid', // 免费活动直接标记为已支付
        createTime: new Date()
      }
      
      db.collection('orders').add({
        data: orderData
      }).then(res => {
        wx.hideLoading()
        
        // 保存订单ID并更新状态
        this.setData({
          enrolledOrderId: res._id,
          hasEnrolled: true
        })
        
        wx.showToast({
          title: '报名成功',
          icon: 'success'
        })
      }).catch(err => {
        wx.hideLoading()
        console.error('报名失败:', err)
        wx.showToast({
          title: '报名失败，请重试',
          icon: 'none'
        })
      })
    }
  },
  
  // 分享给好友
  onShareAppMessage(res) {
    const { activity, activityId } = this.data
    
    // 分享成功后奖励积分
    if (res.from === 'button') {
      // 延迟执行，确保分享操作完成
      setTimeout(() => {
        this.onShareSuccess()
      }, 1000)
    }
    
    return {
      title: `【南溪活动】${activity.name || '精彩活动'}`,
      path: `/pages/activity-detail/activity-detail?id=${activityId}`,
      imageUrl: activity.coverImg || activity.images?.[0] || '',
      success: () => {
        console.log('分享成功')
        this.onShareSuccess()
      }
    }
  },
  
  // 分享到朋友圈
  onShareTimeline() {
    const { activity, activityId } = this.data
    
    // 分享到朋友圈也奖励积分
    setTimeout(() => {
      this.onShareSuccess()
    }, 1000)
    
    return {
      title: `【南溪活动】${activity.name || '精彩活动'}`,
      query: `id=${activityId}`,
      imageUrl: activity.coverImg || activity.images?.[0] || ''
    }
  }
});

