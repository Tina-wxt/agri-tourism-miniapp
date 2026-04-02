// pages/user/user.js
const { userApi, orderApi } = require('../../utils/api')

const app = getApp()

Page({
  data: {
    showAIFloat: false, // AI悬浮按钮
    cartCount: 0, // 购物车数量
    userInfo: null,
    hasUserInfo: false,
    points: 1000, // 默认积分
    couponClaimed: false, // 优惠券是否已领取
    orderCounts: {
      pending: 0,
      paid: 0,
      shipped: 0,
      completed: 0
    },
    stats: {
      likes: 0,
      followers: 0,
      following: 0,
      activities: 0
    },
    interactiveCounts: {
      want: 0, // 购物车数量
      have: 0, // 拥有的物品数量
      footprint: 0, // 打卡足迹数量
      brands: 0 // 收藏数量
    },
    menuList: [
      {
        title: '本地便民服务',
        items: [
          { icon: 'guide-o', name: '交通指南', url: '/pages/traffic/traffic' },
          { icon: 'friends-o', name: '天气预报', url: '/pages/weather/weather' },
          { icon: 'phone-o', name: '景区电话', phone: '0663-2831234' },
          { icon: 'chat-o', name: '百事通', url: '/pages/ai-assistant/ai-assistant' }
        ]
      },
      {
        title: '我的服务',
        items: [
          { icon: 'location-o', name: '收货地址', url: '/pages/address-list/address-list' },
          { icon: 'service-o', name: '售后服务', url: '/pages/aftersale/aftersale' },
          { icon: 'question-o', name: '帮助中心', url: '/pages/help/help' }
        ]
      },
      {
        title: '快捷服务',
        items: [
          { icon: 'qr', name: '二维码生成', url: '/pages/qrcode-generator/qrcode-generator' },
          { icon: 'passed', name: '门票验证', url: '/pages/ticket-verify/ticket-verify', staffOnly: true }
        ]
      }
    ],
    couponCount: 2, // 优惠券数量
    myPostsCount: 0, // 我发布的笔记数量
    isAdminMode: false, // 管理员模式状态
    showEditModal: false, // 编辑资料弹窗显示状态
    editForm: { // 编辑表单数据
      nickName: '',
      signature: ''
    }
  },

  onLoad() {
    this.getUserInfo()
    this.loadOrderCounts()
    this.updateAllCounts() // 更新所有数量
  },
  
  onShow() {
    this.getUserInfo()
    this.loadOrderCounts()
    this.updateAllCounts() // 更新所有数量
    this.checkCouponStatus() // 检查优惠券领取状态
    // 设置自定义tabBar选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 4
      })
    }
    // 显示AI悬浮按钮
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 检查优惠券领取状态
  checkCouponStatus() {
    const userCoupons = wx.getStorageSync('userCoupons') || [];
    const couponClaimed = userCoupons.some(c => c.id === 'c_pro');
    this.setData({ couponClaimed });
  },

  // 获取用户信息
  getUserInfo() {
    wx.showLoading({ title: '加载中...' })
    
    // 先从云数据库获取
    const db = wx.cloud.database()
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .get()
      .then(res => {
        wx.hideLoading()
        
        if (res.data && res.data.length > 0) {
          const userInfo = res.data[0]
          
          // 保存到本地和全局
          wx.setStorageSync('userInfo', userInfo)
          const app = getApp()
          app.globalData.userInfo = userInfo
          
          this.setData({
            userInfo: userInfo,
            points: userInfo.points || 0,
            isLogin: true,
            hasUserInfo: true
          })
        } else {
          // 用户不存在，创建新用户
          this.createNewUser()
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('获取用户信息失败:', err)
        
        // 降级：使用本地存储
        const localUserInfo = wx.getStorageSync('userInfo')
        if (localUserInfo && localUserInfo.nickName) {
          // 确保localUserInfo有signature字段
          if (!localUserInfo.signature) {
            localUserInfo.signature = '今天真开心开心';
          }
          this.setData({
            userInfo: localUserInfo,
            points: localUserInfo.points || 0,
            isLogin: true,
            hasUserInfo: true
          })
        } else {
          this.setData({
            isLogin: false,
            hasUserInfo: false
          })
        }
      })
  },

  // 创建新用户
  createNewUser() {
    const db = wx.cloud.database()
    const newUser = {
      nickName: '微信用户',
      avatarUrl: '/images/default-avatar.png',
      signature: '今天真开心开心',
      points: 0,
      level: 1,
      createTime: new Date(),
      updateTime: new Date()
    }
    
    db.collection('userProfiles').add({
      data: newUser
    }).then(res => {
      newUser._id = res._id
      wx.setStorageSync('userInfo', newUser)
      
      this.setData({
        userInfo: newUser,
        points: 0,
        isLogin: true,
        hasUserInfo: true
      })
    }).catch(err => {
      console.error('创建用户失败:', err)
    })
  },

  // 选择头像
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    
    wx.showLoading({ title: '上传中...' })
    
    // 上传到云存储
    const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
    
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: avatarUrl
    }).then(res => {
      // 更新用户头像
      this.updateUserAvatar(res.fileID)
    }).catch(err => {
      wx.hideLoading()
      console.error('上传头像失败:', err)
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
    })
  },

  // 更新用户头像
  updateUserAvatar(avatarUrl) {
    const db = wx.cloud.database()
    const userInfo = this.data.userInfo
    
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .update({
        data: {
          avatarUrl: avatarUrl,
          updateTime: new Date()
        }
      })
      .then(res => {
        wx.hideLoading()
        
        userInfo.avatarUrl = avatarUrl
        wx.setStorageSync('userInfo', userInfo)
        
        this.setData({ userInfo })
        
        wx.showToast({
          title: '头像更新成功',
          icon: 'success'
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('更新头像失败:', err)
      })
  },

  // 昵称修改
  onNicknameChange(e) {
    const nickName = e.detail.value
    
    if (!nickName || nickName === this.data.userInfo.nickName) {
      return
    }
    
    wx.showLoading({ title: '保存中...' })
    
    const db = wx.cloud.database()
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .update({
        data: {
          nickName: nickName,
          updateTime: new Date()
        }
      })
      .then(res => {
        wx.hideLoading()
        
        const userInfo = this.data.userInfo
        userInfo.nickName = nickName
        wx.setStorageSync('userInfo', userInfo)
        
        this.setData({ userInfo })
        
        wx.showToast({
          title: '昵称更新成功',
          icon: 'success'
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('更新昵称失败:', err)
      })
  },

  // 快速登录
  quickLogin() {
    // 调用云函数初始化用户
    wx.showLoading({ title: '登录中...' })
    
    wx.cloud.callFunction({
      name: 'initUser',
      data: {}
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        this.getUserInfo()
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('登录失败:', err)
      
      // 降级处理
      this.createNewUser()
    })
  },

  // 加载订单统计
  loadOrderCounts() {
    const db = wx.cloud.database()
    const _ = db.command
    
    // 统计各状态订单数量
    db.collection('orders')
      .where({
        status: _.in(['pending', 'paid', 'shipped', 'completed'])
      })
      .get()
      .then(res => {
        const orders = res.data
        const counts = {
          pending: 0,
          paid: 0,
          shipped: 0,
          completed: 0
        }
        
        orders.forEach(order => {
          if (counts.hasOwnProperty(order.status)) {
            counts[order.status]++
          }
        })
        
        this.setData({ orderCounts: counts })
      })
      .catch(err => {
        console.error('加载订单统计失败:', err)
      })
  },

  // 登录（旧方法，保留兼容）
  login() {
    this.quickLogin()
  },

  // 更新购物车数量
  updateCartCount() {
    const cart = wx.getStorageSync('cart') || []
    const counts = {
      pending: 0,
      paid: 0,
      shipped: 0,
      completed: 0
    }
    
    orders.forEach(order => {
      if (counts[order.status] !== undefined) {
        counts[order.status]++
      }
    })

    this.setData({
      orderCounts: counts
    })
  },

  // 跳转订单列表
  goToOrders(e) {
    const tab = e.currentTarget.dataset.tab || 0
    wx.navigateTo({
      url: `/pages/order-list/order-list?tab=${tab}`
    })
  },

  // 更新所有数量
  updateAllCounts() {
    this.updateCartCount() // 更新购物车数量
    this.updateOwnedCount() // 更新"我有"数量
    this.updateCheckinCount() // 更新打卡足迹数量
    this.updateFavoritesCount() // 更新收藏数量
    this.updateCouponCount() // 更新优惠券数量
    this.updatePointsCount() // 更新积分数量
    this.updateAppointmentsCount() // 更新我的预约数量
    this.updateStats() // 更新统计数据
    this.updateMyPostsCount() // 更新我发布的笔记数量
    this.checkAdminMode() // 检查管理员模式状态
  },

  // 更新购物车数量
  updateCartCount() {
    const cart = wx.getStorageSync('cart') || []
    const count = cart.reduce((total, item) => total + (item.quantity || 1), 0)
    this.setData({
      cartCount: count,
      'interactiveCounts.want': count
    })
  },

  // 更新"我有"数量（已付款购买的南溪特产总数）
  updateOwnedCount() {
    // 从云数据库获取已付款和已完成的商品订单
    const db = wx.cloud.database()
    const _ = db.command
    
    // 查询所有已付款订单，然后在代码中过滤出商品订单
    db.collection('orders')
      .where({
        status: _.in(['paid', 'shipped', 'completed'])
      })
      .get()
      .then(res => {
        // 过滤出商品订单（排除酒店订单）
        const productOrders = res.data.filter(order => {
          // 排除酒店订单，如果orderType不存在或为空，则认为是商品订单（兼容旧数据）
          return !order.orderType || order.orderType !== 'hotel'
        })
        
        // 计算所有订单中的商品总数量（考虑quantity）
        let totalCount = 0
        productOrders.forEach(order => {
          if (order.products && order.products.length > 0) {
            order.products.forEach(product => {
              // 累加每个商品的数量
              totalCount += (product.quantity && product.quantity > 0) ? product.quantity : 1
            })
          }
        })
        
        this.setData({
          'interactiveCounts.have': totalCount
        })
      })
      .catch(err => {
        console.error('获取拥有的物品数量失败:', err)
        // 降级：从本地存储获取
        const ownedItems = wx.getStorageSync('ownedItems') || []
        this.setData({
          'interactiveCounts.have': ownedItems.length
        })
      })
  },

  // 更新打卡足迹数量
  updateCheckinCount() {
    // 优先从云数据库获取
    const db = wx.cloud.database()
    db.collection('checkins')
      .count()
      .then(res => {
        this.setData({
          'interactiveCounts.footprint': res.total || 0
        })
      })
      .catch(err => {
        console.error('获取打卡记录数量失败:', err)
        // 降级：从本地存储获取
        const checkinList = wx.getStorageSync('checkinList') || []
        this.setData({
          'interactiveCounts.footprint': checkinList.length
        })
      })
  },

  // 更新收藏数量
  updateFavoritesCount() {
    // 从云数据库获取收藏数量
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: {}
    })
    .then(res => {
      if (res.result && res.result.success) {
        const favorites = res.result.data || []
        const count = favorites.length
        this.setData({
          'interactiveCounts.brands': count,
          'stats.following': count // 同时更新统计数据
        })
      }
    })
    .catch(err => {
      console.error('获取收藏数量失败:', err)
      // 降级：从本地存储获取
      const favorites = wx.getStorageSync('favorites') || []
      const count = favorites.length
      this.setData({
        'interactiveCounts.brands': count,
        'stats.following': count // 同时更新统计数据
      })
    })
  },

  // 更新我的预约数量
  updateAppointmentsCount() {
    // 从云数据库获取活动报名和酒店预订订单数量
    const db = wx.cloud.database()
    const _ = db.command
    
    db.collection('orders')
      .where({
        orderType: _.in(['activity', 'hotel'])
      })
      .count()
      .then(res => {
        const count = res.total || 0
        this.setData({
          'stats.likes': count // 更新统计数据
        })
      })
      .catch(err => {
        console.error('获取预约数量失败:', err)
        // 降级：从本地存储获取
        const activities = wx.getStorageSync('myActivities') || []
        const hotels = wx.getStorageSync('myHotels') || []
        const count = activities.length + hotels.length
        this.setData({
          'stats.likes': count
        })
      })
  },

  // 更新优惠券数量
  updateCouponCount() {
    // 从本地存储获取优惠券数量
    const coupons = wx.getStorageSync('userCoupons') || []
    // 统计所有已领取且可使用的优惠券（状态为 'available'）
    // 领取的优惠券就是可使用的，所以统计所有状态为 'available' 的优惠券
    const availableCoupons = coupons.filter(coupon => {
      // 统计可使用状态的优惠券
      if (coupon.status === 'available') {
        // 检查是否过期
        if (coupon.expireDate) {
          const expireDate = new Date(coupon.expireDate)
          const now = new Date()
          // 如果未过期，则计入可使用数量
          return expireDate >= now
        }
        return true
      }
      return false
    })
    const count = availableCoupons.length
    
    this.setData({
      couponCount: count,
      'stats.followers': count // 同时更新统计数据
    })
  },

  // 更新积分数量
  updatePointsCount() {
    // 从用户信息中获取积分
    const userInfo = this.data.userInfo
    let points = 0
    if (userInfo && userInfo.points !== undefined) {
      points = userInfo.points
    } else {
      // 从本地存储获取
      const localUserInfo = wx.getStorageSync('userInfo') || {}
      points = localUserInfo.points || 0
    }
    
    this.setData({
      points: points,
      'stats.activities': points // 同时更新统计数据
    })
  },

  // 更新统计数据（用于显示在统计行）
  updateStats() {
    // 这个方法现在主要用于更新收藏数量到统计数据
    // 优惠券和积分已经在各自的更新方法中更新了
    this.setData({
      'stats.following': this.data.interactiveCounts.brands || 0 // 收藏数量
    })
  },

  // 更新我发布的笔记数量
  updateMyPostsCount() {
    // 从云数据库获取我发布的笔记数量
    const db = wx.cloud.database()
    db.collection('posts')
      .where({
        authorId: wx.cloud.getOpenId || '{auto}'
      })
      .count()
      .then(res => {
        this.setData({
          myPostsCount: res.total || 0
        })
      })
      .catch(err => {
        console.error('获取我发布的笔记数量失败:', err)
        // 降级：从本地存储获取
        const myPosts = wx.getStorageSync('myPosts') || []
        this.setData({
          myPostsCount: myPosts.length
        })
      })
  },

  // 检查管理员模式状态
  checkAdminMode() {
    const isAdminMode = wx.getStorageSync('isAdminMode') || false
    this.setData({ isAdminMode })
  },

  // 菜单项点击
  onMenuItemClick(e) {
    const item = e.currentTarget.dataset.item
    
    // 处理扫码action
    if (item.action === 'scan') {
      this.openScan()
      return
    }
    
    if (item.phone) {
      // 拨打电话
      wx.makePhoneCall({
        phoneNumber: item.phone,
        fail: () => {
          wx.showToast({
            title: '拨号失败',
            icon: 'none'
          })
        }
      })
    } else if (item.url) {
      // 判断是否需要登录
      const needLoginPages = [
        '/pages/cart/cart',
        '/pages/my-activities/my-activities',
        '/pages/coupon/coupon', 
        '/pages/address-list/address-list',
        '/pages/points-exchange/points-exchange',
        '/pages/points-history/points-history',
        '/pages/favorites/favorites',
        '/pages/aftersale/aftersale'
      ]
      
      if (needLoginPages.includes(item.url) && !this.data.isLogin) {
        wx.showModal({
          title: '提示',
          content: '该功能需要登录后使用',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              this.login()
            }
          }
        })
        return
      }
      
      // 跳转页面
      wx.navigateTo({
        url: item.url,
        fail: () => {
          wx.showToast({
            title: '功能开发中',
            icon: 'none'
          })
        }
      })
    } else {
      wx.showToast({
        title: '功能开发中',
        icon: 'none'
      })
    }
  },

  // 扫码功能
  openScan() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res.result)
        this.handleScanResult(res.result)
      },
      fail: (err) => {
        console.error('扫码失败:', err)
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        })
      }
    })
  },

  // 处理扫码结果
  handleScanResult(code) {
    console.log('处理二维码:', code)
    
    // 解析二维码类型
    if (code.startsWith('SPOT_')) {
      // 景点二维码
      const spotId = code.split('_')[1]
      wx.navigateTo({ 
        url: `/pages/spot-detail/spot-detail?id=${spotId}` 
      })
    } else if (code.startsWith('CHECKIN_')) {
      // 打卡二维码 - 跳转到打卡进度页面并触发打卡
      wx.navigateTo({ 
        url: `/pages/checkin-progress/checkin-progress?qrcode=${code}` 
      })
    } else if (code.startsWith('ACTIVITY_')) {
      // 活动签到
      const activityId = code.split('_')[1]
      wx.navigateTo({ 
        url: `/pages/activity-detail/activity-detail?id=${activityId}&signin=true` 
      })
    } else if (code.startsWith('PRODUCT_')) {
      // 农产品溯源
      const productCode = code.split('_')[1]
      wx.navigateTo({ 
        url: `/pages/traceability/traceability?code=${productCode}` 
      })
    } else {
      // 未识别的二维码
      wx.showModal({
        title: '提示',
        content: '无法识别的二维码类型',
        showCancel: false
      })
    }
  },

  // 礼盒点击
  onGiftClick() {
    // 跳转到种植游戏页面
    wx.navigateTo({
      url: '/pages/planting-game/planting-game',
      fail: (err) => {
        console.error('跳转种植游戏页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到设置
  goToSettings() {
    wx.navigateTo({
      url: '/pages/setting/setting'
    })
  },

  // 跳转到我的预约
  goToLikes() {
    wx.navigateTo({
      url: '/pages/my-activities/my-activities',
      fail: (err) => {
        console.error('跳转我的预约页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到优惠券
  goToFollowers() {
    wx.navigateTo({
      url: '/pages/coupon/coupon',
      fail: (err) => {
        console.error('跳转优惠券页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到收藏
  goToFollowing() {
    wx.navigateTo({
      url: '/pages/favorites/favorites',
      fail: (err) => {
        console.error('跳转收藏页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到积分明细
  goToActivities() {
    wx.navigateTo({
      url: '/pages/points-history/points-history',
      fail: (err) => {
        console.error('跳转积分明细页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到数据
  goToData() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  // 跳转到收益
  goToRevenue() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  // 跳转到活动标签
  goToActivitiesTab() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  // 跳转到免单
  goToFreeOrder() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  // 领取优惠券
  claimCoupon() {
    const couponData = {
      id: 'c_pro',
      name: '随心省Pro',
      amount: 125,
      condition: 0,
      desc: '125元通用券',
      source: '会员专享',
      icon: '🎁'
    };

    // 检查是否已领取
    let userCoupons = wx.getStorageSync('userCoupons') || [];
    const alreadyReceived = userCoupons.some(c => c.id === couponData.id);

    if (alreadyReceived) {
      wx.showToast({
        title: '您已领取过该优惠券',
        icon: 'none'
      });
      return;
    }

    // 保存到用户优惠券
    const newCoupon = {
      ...couponData,
      couponId: 'UC' + Date.now(),
      receiveTime: new Date().toISOString(),
      expireDate: this.getExpireDate(30), // 30天有效期
      status: 'available'
    };

    userCoupons.push(newCoupon);
    wx.setStorageSync('userCoupons', userCoupons);

    // 更新按钮状态
    this.setData({ couponClaimed: true });

    wx.showToast({
      title: '领取成功！',
      icon: 'success',
      duration: 2000
    });

    // 1秒后跳转到优惠券页面
    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/coupon/coupon',
        fail: (err) => {
          console.error('跳转优惠券页面失败:', err);
        }
      });
    }, 1000);
  },

  // 跳转到优惠券使用
  goToShop() {
    wx.navigateTo({
      url: '/pages/coupon/coupon',
      fail: (err) => {
        console.error('跳转优惠券页面失败:', err);
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        });
      }
    });
  },

  // 获取过期日期
  getExpireDate(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  },

  // 跳转到购物车
  goToWant() {
    wx.navigateTo({
      url: '/pages/cart/cart',
      fail: (err) => {
        console.error('跳转购物车失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到我有
  goToHave() {
    wx.navigateTo({
      url: '/pages/my-owned/my-owned',
      fail: (err) => {
        console.error('跳转我拥有的页面失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到打卡足迹
  goToFootprint() {
    wx.navigateTo({
      url: '/pages/checkin-progress/checkin-progress',
      fail: (err) => {
        console.error('跳转打卡进度失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到我的收藏
  goToFollowedBrands() {
    wx.navigateTo({
      url: '/pages/favorites/favorites',
      fail: (err) => {
        console.error('跳转我的收藏失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到我发布的笔记列表
  goToMyPosts() {
    wx.navigateTo({
      url: '/pages/forum/forum?mineOnly=1',
      fail: (err) => {
        console.error('跳转我发布的笔记失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到管理员模式
  goToAdmin() {
    wx.navigateTo({
      url: '/pages/admin/home/home',
      fail: (err) => {
        console.error('跳转管理员模式失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 处理优惠券点击
  handleCouponClick() {
    if (this.data.couponClaimed) {
      this.goToShop();
    } else {
      this.claimCoupon();
    }
  },

  // 打开编辑资料弹窗
  editProfile() {
    const userInfo = this.data.userInfo || {};
    
    // 初始化编辑表单数据
    this.setData({
      editForm: {
        nickName: userInfo.nickName || '',
        signature: userInfo.signature || ''
      },
      showEditModal: true
    });
  },
  
  // 关闭编辑资料弹窗
  closeEditModal() {
    this.setData({ showEditModal: false });
  },
  
  // 昵称输入
  onNickNameInput(e) {
    this.setData({
      'editForm.nickName': e.detail.value
    });
  },
  
  // 个性签名输入
  onSignatureInput(e) {
    this.setData({
      'editForm.signature': e.detail.value
    });
  },
  
  // 保存个人资料
  saveProfile() {
    const { nickName, signature } = this.data.editForm;
    const userInfo = this.data.userInfo || {};
    
    // 验证输入
    if (!nickName.trim()) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({ title: '保存中...' });
    
    // 更新用户信息
    const updatedUserInfo = {
      ...userInfo,
      nickName: nickName.trim(),
      signature: signature.trim(),
      updateTime: new Date()
    };
    
    // 保存到数据库
    const db = wx.cloud.database();
    db.collection('userProfiles')
      .where({ _openid: wx.cloud.getOpenId || '{auto}' })
      .update({
        data: {
          nickName: nickName.trim(),
          signature: signature.trim(),
          updateTime: new Date()
        }
      })
      .then(res => {
        wx.hideLoading();
        
        // 保存到本地存储
        wx.setStorageSync('userInfo', updatedUserInfo);
        
        // 更新页面数据
        this.setData({ 
          userInfo: updatedUserInfo,
          showEditModal: false 
        });
        
        wx.showToast({
          title: '资料更新成功',
          icon: 'success'
        });
      })
      .catch(err => {
        wx.hideLoading();
        console.error('更新资料失败:', err);
        wx.showToast({
          title: '更新失败',
          icon: 'none'
        });
      });
  }
})

