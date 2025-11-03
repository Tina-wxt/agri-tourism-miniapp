// pages/hotel-detail/hotel-detail.js
// 页面名称：住宿详情（hotel-detail）
// 页面定位：展示住宿完整信息并提供预订功能

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 住宿ID
    hotelId: '',
    
    // 住宿详情数据
    hotel: null,
    
    // 入住/离店日期
    checkInDate: '',
    checkOutDate: '',
    
    // 选中的房型
    selectedRoom: null,
    
    // 计算后的总价
    totalPrice: 0,
    
    // 入住天数（计算属性）
    calculateDays: 0,
    
    // 房间数量
    roomCount: 1,
    
    // 预订状态
    hasBooked: false,
    bookedOrderId: '', // 已预订的订单ID
    
    // 预订弹窗
    showBookModal: false,
    
    // 联系人信息
    contactName: '',
    contactPhone: '',
    
    // 特殊要求
    specialRequest: '',
    
    // 收藏状态
    isFavorite: false,
    
    // 评价相关
    reviews: [],
    reviewStats: {
      averageScore: 0,
      totalCount: 0
    }
  },
  
  onLoad(options) {
    const { id, quickBook } = options;
    this.setData({ hotelId: id });
    this.loadHotelDetail(id);
    this.checkFavoriteStatus(id);
    this.loadReviews(id);
    
    // 设置默认入住日期为明天
    this.setDefaultDates();
    
    // 如果是快速预订，加载完成后自动打开预订弹窗
    if (quickBook === '1') {
      setTimeout(() => {
        // 快速预订时自动选择第一个房型
        const hotel = this.data.hotel;
        if (hotel && hotel.roomTypes && hotel.roomTypes.length > 0) {
          const firstRoom = hotel.roomTypes[0];
          if (firstRoom.available > 0) {
            this.setData({ selectedRoom: firstRoom }, () => {
              this.calculateTotalPrice();
              this.openBookModal();
            });
          }
        }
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
  
  // 设置默认日期
  setDefaultDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);
    
    this.setData({
      checkInDate: this.formatDate(tomorrow),
      checkOutDate: this.formatDate(dayAfter)
    });
  },
  
  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  
  // 加载住宿详情
  loadHotelDetail(id) {
    // 模拟接口请求
    setTimeout(() => {
      // 基础数据：不同住宿ID对应不同详情
      const baseDataMap = {
        // 酒店
        h1: {
          type: 'hotel',
          name: '南溪水乡度假酒店',
          coverImg: 'https://via.placeholder.com/750x400/2D5B27/FFFFFF?text=度假酒店',
          images: [
            'https://via.placeholder.com/750x400/2D5B27/FFFFFF?text=酒店外观',
            'https://via.placeholder.com/750x400/4A7C47/FFFFFF?text=大堂',
            'https://via.placeholder.com/750x400/90EE90/FFFFFF?text=客房',
            'https://via.placeholder.com/750x400/8FBC8F/FFFFFF?text=餐厅'
          ],
          address: '南溪镇文化路88号',
          distance: '1.2km',
          rating: 4.8,
          reviews: 256,
          phone: '0663-2831288',
          tags: ['早餐', '停车', '空调', 'WiFi', '24小时热水'],
          features: ['江景房', '健身房', '餐厅', '会议室'],
          description: '南溪水乡度假酒店坐落于风景秀丽的南溪河畔，环境优雅，设施完善。酒店拥有各类客房120间，配备现代化设施，提供舒适的住宿体验。'
        },
        h2: {
          type: 'hotel',
          name: '锦江之星（南溪店）',
          coverImg: 'https://via.placeholder.com/750x400/FF9800/FFFFFF?text=锦江之星',
          images: [
            'https://via.placeholder.com/750x400/FF9800/FFFFFF?text=酒店外观',
            'https://via.placeholder.com/750x400/FFA726/FFFFFF?text=前台',
            'https://via.placeholder.com/750x400/FFB74D/FFFFFF?text=标准客房',
            'https://via.placeholder.com/750x400/FFE0B2/FFFFFF?text=早餐区'
          ],
          address: '南溪镇中山路66号',
          distance: '0.8km',
          rating: 4.5,
          reviews: 432,
          phone: '0663-2888666',
          tags: ['早餐', '停车', 'WiFi'],
          features: ['连锁品牌', '交通便利'],
          description: '锦江之星（南溪店）位于市中心商圈，交通便捷，客房简洁舒适，适合商务与短住客人。'
        },
        // 民宿
        g1: {
          type: 'guesthouse',
          name: '登峰村生态民宿',
          coverImg: 'https://via.placeholder.com/750x400/90EE90/FFFFFF?text=生态民宿',
          images: [
            'https://via.placeholder.com/750x400/90EE90/FFFFFF?text=民宿外观',
            'https://via.placeholder.com/750x400/8B4513/FFFFFF?text=庭院',
            'https://via.placeholder.com/750x400/FFD700/FFFFFF?text=客房',
            'https://via.placeholder.com/750x400/2D5B27/FFFFFF?text=餐厅'
          ],
          address: '登峰村生态旅游区',
          distance: '3.5km',
          rating: 4.9,
          reviews: 128,
          phone: '0663-2877001',
          tags: ['田园风光', '有机早餐', '免费停车', 'WiFi'],
          features: ['独栋小院', '农耕体验'],
          description: '登峰村生态民宿采用传统建筑与自然景观融合设计，提供宁静的田园度假体验。'
        },
        g2: {
          type: 'guesthouse',
          name: '新溪古韵民宿',
          coverImg: 'https://via.placeholder.com/750x400/8B4513/FFFFFF?text=古韵民宿',
          images: [
            'https://via.placeholder.com/750x400/795548/FFFFFF?text=古宅外观',
            'https://via.placeholder.com/750x400/6D4C41/FFFFFF?text=天井庭院',
            'https://via.placeholder.com/750x400/A1887F/FFFFFF?text=古风客房',
            'https://via.placeholder.com/750x400/D7CCC8/FFFFFF?text=茶室'
          ],
          address: '新溪村古街12号',
          distance: '2.8km',
          rating: 4.7,
          reviews: 89,
          phone: '0663-2877002',
          tags: ['传统建筑', '文化体验', 'WiFi'],
          features: ['客家特色', '手工茶艺'],
          description: '新溪古韵民宿保留传统格局与木结构，提供充满人文气息的入住环境。'
        },
        // 农家乐
        f1: {
          type: 'farmhouse',
          name: '大陇村农家乐',
          coverImg: 'https://via.placeholder.com/750x400/FFD700/333333?text=大陇村农家乐',
          images: [
            'https://via.placeholder.com/750x400/FFD700/333333?text=农家乐外观',
            'https://via.placeholder.com/750x400/FFEE58/333333?text=农家餐厅',
            'https://via.placeholder.com/750x400/FFF59D/333333?text=客房',
            'https://via.placeholder.com/750x400/FFE082/333333?text=采摘体验'
          ],
          address: '大陇村淮山种植基地',
          distance: '4.2km',
          rating: 4.6,
          reviews: 167,
          phone: '0663-2877003',
          tags: ['农家餐', '采摘', '垂钓'],
          features: ['包吃包住', '亲子活动'],
          description: '大陇村农家乐贴近自然与田园生活，提供地道农家菜与采摘垂钓体验，适合亲子与团体出游。'
        },
        // 兼容推荐位ID
        r1: { type: 'hotel', name: '南溪水乡度假酒店' },
        r2: { type: 'guesthouse', name: '登峰村生态民宿' }
      };

      const base = baseDataMap[id] || baseDataMap['h1'];
      const isHotel = base.type === 'hotel';
      const isGuesthouse = base.type === 'guesthouse';

      // 酒店房型数据
      const hotelRoomTypes = [
        {
          id: 'hotel-room-1',
          name: '雅致大床房',
          bedType: '1张1.8米双人床',
          area: '32',
          description: '32平方米，带河景阳台',
          features: ['配备免费MiniBar'],
          price: 398,
          image: 'https://via.placeholder.com/400x300/2D5B27/FFFFFF?text=雅致大床房',
          available: 5
        },
        {
          id: 'hotel-room-2',
          name: '豪华双床房',
          bedType: '2张1.2米单人床',
          area: '35',
          description: '35平方米，临河视野',
          features: ['智能客房控制系统'],
          price: 428,
          image: 'https://via.placeholder.com/400x300/4A7C47/FFFFFF?text=豪华双床房',
          available: 3
        },
        {
          id: 'hotel-room-3',
          name: '家庭套房',
          bedType: '1张1.8米大床+1张1.2米小床',
          area: '58',
          description: '58平方米独立空间',
          features: ['配备浴缸', '儿童玩具'],
          price: 598,
          image: 'https://via.placeholder.com/400x300/90EE90/FFFFFF?text=家庭套房',
          available: 2
        },
        {
          id: 'hotel-room-4',
          name: '行政套房',
          bedType: '1张2.0米双人床',
          area: '72',
          description: '72平方米奢华空间',
          features: ['独立办公区', '专属礼遇'],
          price: 888,
          image: 'https://via.placeholder.com/400x300/8FBC8F/FFFFFF?text=行政套房',
          available: 1
        }
      ];
      
      // 民宿房型数据
      const guesthouseRoomTypes = [
        {
          id: 'guesthouse-room-1',
          name: '观景大床房',
          bedType: '1张1.8米双人床',
          area: '28',
          description: '28平方米，带落地窗和露台',
          features: ['直面山景', '自然通风'],
          price: 288,
          image: 'https://via.placeholder.com/400x300/90EE90/FFFFFF?text=观景大床房',
          available: 4
        },
        {
          id: 'guesthouse-room-2',
          name: '田园双人间',
          bedType: '2张1.2米单人床',
          area: '30',
          description: '30平方米，带独立小院',
          features: ['配备茶具', '田园视野'],
          price: 328,
          image: 'https://via.placeholder.com/400x300/8B4513/FFFFFF?text=田园双人间',
          available: 3
        },
        {
          id: 'guesthouse-room-3',
          name: '亲子loft房',
          bedType: '1张大床+2张小床',
          area: '45',
          description: '45平方米复式空间',
          features: ['阁楼儿童区', '家庭投影仪'],
          price: 488,
          image: 'https://via.placeholder.com/400x300/FFD700/FFFFFF?text=亲子loft房',
          available: 2
        },
        {
          id: 'guesthouse-room-4',
          name: '整栋小院',
          bedType: '3间卧室的独立院落',
          area: '120',
          description: '120平方米私密空间',
          features: ['配备厨房', '烧烤区', '私密花园'],
          price: 1288,
          image: 'https://via.placeholder.com/400x300/2D5B27/FFFFFF?text=整栋小院',
          available: 1
        }
      ];
      
      // 根据类型设置房型和基本信息（仅对 g1/g2 强制使用指定民宿房型，其它不改）
      let roomTypes;
      if (id === 'g1' || id === 'g2') {
        roomTypes = guesthouseRoomTypes;
      } else if (isHotel) {
        roomTypes = hotelRoomTypes;
      } else {
        // 其它类型保持现状（如农家乐沿用民宿样式）
        roomTypes = guesthouseRoomTypes;
      }
      const minPrice = Math.min(...roomTypes.map(r => r.price));
      const maxPrice = Math.max(...roomTypes.map(r => r.price));

      const mockHotel = {
        id: id,
        type: base.type,
        name: base.name,
        coverImg: base.coverImg || (isHotel ? 'https://via.placeholder.com/750x400/2D5B27/FFFFFF?text=度假酒店' : 'https://via.placeholder.com/750x400/90EE90/FFFFFF?text=生态民宿'),
        images: base.images || [],
        address: base.address || (isHotel ? '南溪镇文化路88号' : '登峰村生态旅游区'),
        distance: base.distance || (isHotel ? '1.2km' : '3.5km'),
        latitude: 23.1475,
        longitude: 111.5631,
        price: minPrice,
        originalPrice: maxPrice,
        rating: base.rating || (isHotel ? 4.8 : 4.9),
        reviews: base.reviews || (isHotel ? 256 : 128),
        phone: base.phone || (isHotel ? '0663-2831288' : '0663-2831289'),
        tags: base.tags || (isHotel ? ['早餐', '停车', '空调', 'WiFi', '24小时热水'] : ['田园风光', '有机早餐', '免费停车', 'WiFi']),
        features: base.features || (isHotel ? ['江景房', '健身房', '餐厅', '会议室'] : ['独栋小院', '农耕体验']),
        description: base.description || (isHotel ? '南溪水乡度假酒店坐落于风景秀丽的南溪河畔，环境优雅，设施完善。' : '登峰村生态民宿位于美丽的登峰村生态旅游区内。'),
        roomTypes: roomTypes,
        facilities: isHotel ? [
          { icon: 'hotel-o', name: '24小时前台', available: true },
          { icon: 'weapp-nav', name: '免费停车', available: true },
          { icon: 'bag-o', name: '行李寄存', available: true },
          { icon: 'certificate', name: '叫醒服务', available: true },
          { icon: 'wechat', name: '免费WiFi', available: true },
          { icon: 'flower-o', name: '餐厅', available: true },
          { icon: 'friends-o', name: '健身房', available: true },
          { icon: 'orders-o', name: '会议室', available: true }
        ] : [
          { icon: 'hotel-o', name: '特色早餐', available: true },
          { icon: 'weapp-nav', name: '免费停车', available: true },
          { icon: 'bag-o', name: '行李寄存', available: true },
          { icon: 'wechat', name: '免费WiFi', available: true },
          { icon: 'flower-o', name: '农家餐厅', available: true },
          { icon: 'friends-o', name: '农耕体验', available: true },
          { icon: 'location-o', name: '庭院茶座', available: true },
          { icon: 'photo-o', name: '观景露台', available: true }
        ],
        policies: [
          { title: '入住时间', content: '14:00后' },
          { title: '离店时间', content: '12:00前' },
          { title: '押金', content: '入住时需支付押金¥200' },
          { title: '儿童政策', content: '1.2米以下儿童免费，1.2-1.5米加收半价' },
          { title: '宠物政策', content: isHotel ? '不接待宠物' : '可携带小型宠物' },
          { title: '取消政策', content: '入住前1天18:00前可免费取消' }
        ]
      };
      
      this.setData({ hotel: mockHotel }, () => {
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: mockHotel.name
        });
        // 计算初始总价
        if (this.data.checkInDate && this.data.checkOutDate) {
          this.calculateTotalPrice();
        }
      });
    }, 300);
  },
  
  // 图片预览
  previewImage(e) {
    const { current } = e.currentTarget.dataset;
    wx.previewImage({
      current: current,
      urls: this.data.hotel.images
    });
  },
  
  // 拨打电话
  callPhone() {
    wx.makePhoneCall({
      phoneNumber: this.data.hotel.phone,
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        });
      }
    });
  },
  
  // 查看地图
  viewMap() {
    wx.showToast({
      title: '地图功能开发中',
      icon: 'none'
    });
  },
  
  // 选择房型
  selectRoom(e) {
    const room = e.currentTarget.dataset.room;
    
    // 检查是否还有可预订房间
    if (room.available <= 0) {
      wx.showToast({
        title: '该房型已售罄',
        icon: 'none'
      });
      return;
    }
    
    this.setData({ selectedRoom: room }, () => {
      this.calculateTotalPrice();
      
      // 如果还没有选择房型，选择后自动打开预订弹窗
      if (!this.data.showBookModal) {
        setTimeout(() => {
          this.openBookModal();
        }, 300);
      }
    });
  },
  
  // 打开预订弹窗
  openBookModal() {
    // 如果没有选择房型，提示先选择房型
    if (!this.data.selectedRoom) {
      wx.showToast({
        title: '请先选择房型',
        icon: 'none'
      });
      return;
    }
    this.setData({ showBookModal: true });
  },
  
  // 关闭预订弹窗
  closeBookModal() {
    this.setData({ showBookModal: false });
  },
  
  // 计算总价
  calculateTotalPrice() {
    const { selectedRoom, roomCount, checkInDate, checkOutDate } = this.data;
    if (!selectedRoom || !checkInDate || !checkOutDate) {
      this.setData({ totalPrice: 0, calculateDays: 0 });
      return;
    }
    const days = this.calculateDays(checkInDate, checkOutDate);
    const total = selectedRoom.price * roomCount * days;
    this.setData({ totalPrice: total, calculateDays: days });
  },
  
  // 入住日期选择
  onCheckInChange(e) {
    const checkInDate = e.detail.value;
    const { checkOutDate } = this.data;
    
    // 确保离店日期在入住日期之后
    if (checkInDate >= checkOutDate) {
      const newCheckOut = new Date(checkInDate);
      newCheckOut.setDate(newCheckOut.getDate() + 1);
      this.setData({
        checkInDate,
        checkOutDate: this.formatDate(newCheckOut)
      }, () => {
        this.calculateTotalPrice();
      });
    } else {
      this.setData({ checkInDate }, () => {
        this.calculateTotalPrice();
      });
    }
  },
  
  // 离店日期选择
  onCheckOutChange(e) {
    this.setData({ checkOutDate: e.detail.value }, () => {
      this.calculateTotalPrice();
    });
  },
  
  // 房间数量变化
  onRoomCountChange(e) {
    this.setData({ roomCount: e.detail }, () => {
      this.calculateTotalPrice();
    });
  },
  
  // 联系人姓名输入
  onNameInput(e) {
    this.setData({ contactName: e.detail.value });
  },
  
  // 联系电话输入
  onPhoneInput(e) {
    this.setData({ contactPhone: e.detail.value });
  },
  
  // 特殊要求输入
  onRequestInput(e) {
    this.setData({ specialRequest: e.detail.value });
  },
  
  // 确认预订
  confirmBook() {
    const { contactName, contactPhone, checkInDate, checkOutDate, roomCount, hotel, selectedRoom } = this.data;
    
    // 检查是否选择了房型
    if (!selectedRoom) {
      wx.showToast({
        title: '请先选择房型',
        icon: 'none'
      });
      return;
    }
    
    if (!contactName) {
      wx.showToast({
        title: '请输入联系人姓名',
        icon: 'none'
      });
      return;
    }
    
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
    
    // 计算入住天数
    const days = this.calculateDays(checkInDate, checkOutDate);
    
    // 计算总价（使用选中房型的价格）
    const totalPrice = selectedRoom.price * roomCount * days;
    
    // 关闭弹窗
    this.closeBookModal();
    
    // 创建酒店预订订单
    wx.showLoading({ title: '创建订单...' })
    
    const db = wx.cloud.database()
    const orderData = {
      orderType: 'hotel',
      targetId: hotel.id || hotel._id,
      targetName: hotel.name,
      products: [{
        _id: hotel.id || hotel._id,
        name: `${hotel.name} - ${selectedRoom.name}`,
        image: selectedRoom.image || (hotel.images ? hotel.images[0] : ''),
        price: selectedRoom.price,
        quantity: roomCount
      }],
      roomCount: roomCount,
      days: days,
      bookingDate: checkInDate,
      checkoutDate: checkOutDate,
      roomType: selectedRoom.name,
      visitorName: contactName,
      visitorPhone: contactPhone,
      visitorCount: roomCount,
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
  },
  
  // 计算入住天数
  calculateDays(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = end - start;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  },
  
  // 地图导航
  openLocation() {
    const { hotel } = this.data
    if (hotel && hotel.latitude && hotel.longitude) {
      wx.openLocation({
        latitude: parseFloat(hotel.latitude),
        longitude: parseFloat(hotel.longitude),
        name: hotel.name,
        address: hotel.address,
        scale: 15,
        fail: () => {
          wx.showToast({
            title: '打开地图失败',
            icon: 'none'
          })
        }
      })
    } else {
      wx.showToast({
        title: '暂无地理位置信息',
        icon: 'none'
      })
    }
  },
  
  // 检查收藏状态
  checkFavoriteStatus(hotelId) {
    wx.cloud.callFunction({
      name: 'getFavorites',
      data: { itemType: 'hotel' }
    }).then(res => {
      if (res.result && res.result.success) {
        const isFavorite = res.result.data.some(item => item.itemId === hotelId)
        this.setData({ isFavorite })
      }
    }).catch(err => {
      console.error('检查收藏状态失败:', err)
    })
  },
  
  // 切换收藏
  toggleFavorite() {
    const { hotel, isFavorite } = this.data
    wx.showLoading({ title: isFavorite ? '取消中...' : '收藏中...' })

    const functionName = isFavorite ? 'removeFavorite' : 'addFavorite'
    const data = isFavorite ? {
      itemId: hotel.id || hotel._id,
      itemType: 'hotel'
    } : {
      itemId: hotel.id || hotel._id,
      itemType: 'hotel',
      itemName: hotel.name,
      itemImage: hotel.coverImg || '',
      itemPrice: hotel.price || 0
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
  
  // 加载评价
  loadReviews(hotelId) {
    // 模拟评价数据
    const mockReviews = [
      {
        id: 'review-1',
        userId: 'user-1',
        userName: '商务旅客',
        avatar: '/images/panda.png',
        rating: 5,
        content: '酒店环境很好，房间干净整洁，服务人员态度热情。早餐品种丰富，停车方便。推荐！',
        date: '2024-01-20',
        likes: 45
      },
      {
        id: 'review-2',
        userId: 'user-2',
        userName: '家庭出游',
        avatar: '/images/panda.png',
        rating: 4,
        content: '总体不错，位置离景点很近，适合亲子游。房间隔音效果一般，希望改进。',
        date: '2024-01-18',
        likes: 32
      }
    ]

    this.setData({
      reviews: mockReviews,
      reviewStats: {
        averageScore: 4.8,
        totalCount: mockReviews.length
      }
    })
  },
  
  // 打开地图导航
  openNavigation() {
    const { hotel } = this.data
    
    if (!hotel.lat || !hotel.lng) {
      wx.showToast({
        title: '暂无位置信息',
        icon: 'none'
      })
      return
    }
    
    wx.openLocation({
      latitude: hotel.lat,
      longitude: hotel.lng,
      name: hotel.name,
      address: hotel.address || '',
      scale: 15
    })
  },
  
  // 分享给好友
  // 分享给好友
  onShareAppMessage(res) {
    const { hotel } = this.data
    
    // 分享成功后奖励积分
    if (res.from === 'button') {
      setTimeout(() => {
        this.onShareSuccess()
      }, 1000)
    }
    
    return {
      title: `【南溪住宿】${hotel.name}`,
      path: `/pages/hotel-detail/hotel-detail?id=${hotel.id}`,
      imageUrl: hotel.coverImg || hotel.images?.[0] || '',
      success: () => {
        console.log('分享成功')
        this.onShareSuccess()
      }
    }
  },
  
  // 分享到朋友圈
  onShareTimeline() {
    const { hotel } = this.data
    
    // 分享到朋友圈也奖励积分
    setTimeout(() => {
      this.onShareSuccess()
    }, 1000)
    
    return {
      title: `【南溪住宿】${hotel.name}`,
      query: `id=${hotel.id}`,
      imageUrl: hotel.coverImg || hotel.images?.[0] || ''
    }
  },
  
  // 分享成功回调
  onShareSuccess() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const sharePoints = 5
    
    // 更新用户积分到云数据库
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
  }
});

