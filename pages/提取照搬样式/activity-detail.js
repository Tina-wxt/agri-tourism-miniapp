// pages/activity-detail/activity-detail.js
// 页面名称：活动详情（activity-detail）
// 页面定位：展示活动完整信息并提供报名功能

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 活动ID
    activityId: '',
    
    // 活动详情数据（先给默认结构，避免首屏渲染空对象异常）
    activity: {
      id: '',
      name: '',
      images: [],
      coverImg: '',
      tags: [],
      schedule: [],
      included: [],
      notes: [],
      participants: 0,
      maxParticipants: 0,
      price: 0,
      status: 'enrolling'
    },
    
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
    if (!id) {
      wx.showToast({ title: '活动ID缺失', icon: 'none' })
      return
    }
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
  
  // 标准化活动数据，避免字段缺失导致渲染报错
  normalizeActivityData(raw = {}, id = '') {
    const cover = raw.coverImg || raw.image || raw.img || ''
    const images = Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images
      : (cover ? [cover] : [])

    return {
      ...raw,
      id: raw.id || raw._id || id || '',
      name: raw.name || '活动详情',
      coverImg: cover,
      images,
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      schedule: Array.isArray(raw.schedule) ? raw.schedule : [],
      included: Array.isArray(raw.included) ? raw.included : [],
      notes: Array.isArray(raw.notes) ? raw.notes : [],
      status: raw.status || 'enrolling',
      participants: Number(raw.participants || 0),
      maxParticipants: Number(raw.maxParticipants || 0),
      price: Number(raw.price || 0)
    }
  },

  // 加载活动详情
  loadActivityDetail(id) {
    wx.showLoading({ title: '加载中...' });

    // 优先从云数据库查询（兼容数字id与字符串_id）
    const db = wx.cloud?.database?.()
    if (db) {
      const numericId = Number(id)
      const query = Number.isFinite(numericId)
        ? db.collection('activities').where(db.command.or([{ id: numericId }, { id: String(id) }, { _id: String(id) }]))
        : db.collection('activities').where(db.command.or([{ id: String(id) }, { _id: String(id) }]))

      query.get()
        .then(res => {
          wx.hideLoading()

          if (res.data && res.data.length > 0) {
            const activity = this.normalizeActivityData(res.data[0], id)
            this.setData({ activity })
            this.checkFavoriteStatus(String(activity.id || id))
          } else {
            // 降级到本地数据
            this.loadActivityFromLocal(id)
          }
        })
        .catch(err => {
          console.error('查询活动失败:', err)
          // 降级到本地数据
          this.loadActivityFromLocal(id)
        })
    } else {
      // 降级到本地数据
      this.loadActivityFromLocal(id)
    }
  },
  
  // 从本地数据加载活动详情
  loadActivityFromLocal(id) {
    wx.showLoading({ title: '加载中...' })
    setTimeout(() => {
      const mockActivities = {
        '1': {
          id: '1',
          name: '中秋乌篷船巡游',
          coverImg: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/wp1.png',
          images: [
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/wp1.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/wp2.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/wp3.png'
          ],
          time: '2024年9月15日 19:00-21:00',
          place: '大港码头',
          lat: 23.1475,
          lng: 111.5631,
          price: 68,
          tags: ['传统', '文化', '节日'],
          participants: 45,
          maxParticipants: 60,
          status: 'enrolling',
          organizer: '南溪文旅局',
          contactPhone: '0663-2831234',
          description: '中秋佳节，乘坐传统乌篷船在南溪水乡巡游，欣赏两岸美景，体验岭南水乡文化。活动包含乌篷船巡游、赏月、品尝中秋美食等环节，感受传统节日的独特魅力。',
          schedule: [
            { time: '19:00-19:30', content: '大港码头集合签到' },
            { time: '19:30-20:30', content: '乌篷船巡游，欣赏水乡夜景' },
            { time: '20:30-21:00', content: '赏月、品尝中秋美食、互动游戏' },
            { time: '21:00', content: '活动结束，返回码头' }
          ],
          included: [
            '乌篷船巡游体验',
            '中秋特色美食',
            '活动保险',
            '纪念品一份'
          ],
          notes: [
            '请提前15分钟到达大港码头',
            '建议穿着舒适的鞋子',
            '儿童需家长陪同',
            '如遇恶劣天气，活动可能延期'
          ]
        },
        '2': {
          id: '2',
          name: '红松茸采摘节',
          coverImg: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/czj1.png',
          images: [
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/czj1.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/czj2.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/czj3.png'
          ],
          time: '2024年10月20日 09:00-16:00',
          place: '登峰村基地',
          lat: 23.1235,
          lng: 111.5412,
          price: 88,
          tags: ['采摘', '体验', '自然'],
          participants: 32,
          maxParticipants: 50,
          status: 'enrolling',
          organizer: '登峰村基地',
          contactPhone: '0663-2832345',
          description: '走进登峰村红松茸种植基地，亲手采摘新鲜红松茸，了解红松茸的种植技术和营养价值。活动包含基地参观、采摘体验、烹饪教学、品尝等环节，适合家庭亲子参与。',
          schedule: [
            { time: '09:00-09:30', content: '登峰村基地集合签到' },
            { time: '09:30-10:30', content: '基地参观，了解红松茸种植技术' },
            { time: '10:30-12:00', content: '红松茸采摘体验' },
            { time: '12:00-13:30', content: '午餐（农家特色）' },
            { time: '13:30-15:00', content: '红松茸烹饪教学与品尝' },
            { time: '15:00-16:00', content: '自由活动，购买农产品，活动结束' }
          ],
          included: [
            '红松茸采摘体验（可带走1斤）',
            '基地参观导览',
            '农家特色午餐',
            '红松茸烹饪教学',
            '活动保险'
          ],
          notes: [
            '请提前15分钟到达登峰村基地',
            '建议穿着运动鞋和长袖衣服',
            '儿童需家长陪同',
            '采摘的红松茸可现场购买带走'
          ]
        },
        '3': {
          id: '3',
          name: '潮剧表演',
          coverImg: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png',
          images: [
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj2.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj3.png'
          ],
          time: '每周六 19:30-21:30',
          place: '南溪文化广场',
          lat: 23.1455,
          lng: 111.5612,
          price: 0,
          tags: ['文化', '传统', '免费'],
          participants: 120,
          maxParticipants: 200,
          status: 'enrolling',
          organizer: '南溪文化馆',
          contactPhone: '0663-2833456',
          description: '每周六晚上在南溪文化广场举办的传统潮剧表演，展示岭南传统戏曲文化。免费观看，欢迎广大市民和游客前来欣赏。',
          schedule: [
            { time: '19:30-20:00', content: '暖场表演' },
            { time: '20:00-21:00', content: '潮剧经典剧目演出' },
            { time: '21:00-21:30', content: '互动环节，合影留念' }
          ],
          included: [
            '免费观看表演',
            '文化体验'
          ],
          notes: [
            '免费活动，无需报名',
            '建议提前到场，座位先到先得',
            '请保持现场秩序'
          ]
        },
        '4': {
          id: '4',
          name: '龙舟竞渡',
          coverImg: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png',
          images: [
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd2.png',
            'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd3.png'
          ],
          time: '端午节 14:00-17:00',
          place: '南溪水道',
          lat: 23.1420,
          lng: 111.5580,
          price: 0,
          tags: ['传统', '节日', '免费'],
          participants: 300,
          maxParticipants: 500,
          status: 'enrolling',
          organizer: '南溪镇政府',
          contactPhone: '0663-2834567',
          description: '端午节传统龙舟竞渡活动，在南溪水道举行。观看精彩的龙舟比赛，体验传统节日氛围，感受岭南水乡文化。',
          schedule: [
            { time: '14:00-14:30', content: '开幕式' },
            { time: '14:30-16:00', content: '龙舟竞渡比赛' },
            { time: '16:00-16:30', content: '颁奖仪式' },
            { time: '16:30-17:00', content: '互动体验，活动结束' }
          ],
          included: [
            '免费观看比赛',
            '文化体验'
          ],
          notes: [
            '免费活动，无需报名',
            '建议提前到场，选择最佳观看位置',
            '注意安全，不要靠近水边'
          ]
        }
      };
      
      const mockActivity = mockActivities[String(id)] || mockActivities['1'];
      const normalized = this.normalizeActivityData(mockActivity, id)

      wx.hideLoading();
      this.setData({ activity: normalized });
      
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
  
  // 报名按钮点击（避免WXML动态bindtap导致渲染异常）
  handleEnrollButtonTap() {
    const { hasEnrolled } = this.data
    if (hasEnrolled) {
      this.viewEnrollOrder()
      return
    }
    this.openEnrollModal()
  },

  // 打开报名弹窗
  openEnrollModal() {
    const { activity, hasEnrolled } = this.data;

    if (!activity) {
      wx.showToast({ title: '活动信息加载中', icon: 'none' });
      return;
    }
    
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

