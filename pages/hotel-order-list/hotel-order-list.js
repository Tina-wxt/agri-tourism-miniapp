// pages/hotel-order-list/hotel-order-list.js
// 页面名称：酒店订单列表
// 页面定位：展示用户的酒店订单，支持按状态筛选

const app = getApp()

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 标签栏
    tabs: [
      { type: 'all', name: '全部' },
      { type: 'pending', name: '待支付' },
      { type: 'paid', name: '待出行' }
    ],
    activeTab: 'all',
    
    // 订单列表
    orderList: [],
    allOrders: [], // 保存所有订单用于筛选
    isLoading: false
  },

  onLoad(options) {
    const tab = options.tab || 'all';
    this.setData({ activeTab: tab });
    this.loadOrders();
  },

  onShow() {
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
    // 重新加载订单，确保数据最新
    this.loadOrders();
  },

  // 标签切换
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeTab: type });
    this.filterOrders(type);
  },

  // 加载订单列表
  loadOrders() {
    this.setData({ isLoading: true });
    
    const db = wx.cloud.database();
    
    // 查询酒店订单（不限制状态，获取所有酒店订单）
    // 注意：云数据库查询需要索引，如果 orderType 字段没有索引，可能需要调整查询方式
    db.collection('orders')
      .where({
        orderType: 'hotel'
      })
      .orderBy('createTime', 'desc')
      .get()
      .then(res => {
        console.log('加载到的订单数量:', res.data.length);
        console.log('订单详情:', res.data.map(o => ({
          id: o._id,
          orderNo: o.orderNo,
          status: o.status,
          targetName: o.targetName
        })));
        const orders = res.data.map(order => {
          const firstProduct = (order.products && order.products[0]) || {};

          // 确保订单有 id 字段
          if (!order.id && order._id) {
            order.id = order._id;
          }
          // 如果没有订单号，使用 _id
          if (!order.orderNo && order._id) {
            order.orderNo = order._id;
          }

          // 酒店信息兜底（兼容旧数据/字段缺失）
          if (!order.targetName) {
            order.targetName = firstProduct.name || '酒店预订';
          }
          if (!order.roomType) {
            order.roomType = firstProduct.name || '标准房';
          }
          if (!order.roomTypeImage) {
            order.roomTypeImage = firstProduct.image || order.coverImg || '';
          }
          if (!order.totalAmount && order.totalAmount !== 0) {
            order.totalAmount = Number(order.goodsAmount || firstProduct.price || 0);
          }
          if (!order.checkInDate) {
            order.checkInDate = order.bookingDate || '';
          }
          if (!order.checkOutDate) {
            order.checkOutDate = order.checkoutDate || '';
          }

          // 计算用于展示的短订单号（与订单详情页保持一致）
          const fullOrderNo = order.orderNo || order._id || order.id || '';
          order.displayOrderNo = fullOrderNo && fullOrderNo.length > 10
            ? fullOrderNo.slice(-8)
            : fullOrderNo;
          // 格式化时间
          if (order.createTime) {
            order.createTime = this.formatTime(order.createTime);
          }
          // 设置状态文本
          order.statusText = this.getStatusText(order.status);
          return order;
        });
        
        this.setData({
          allOrders: orders,
          isLoading: false
        });
        
        // 根据当前标签筛选
        this.filterOrders(this.data.activeTab);
      })
      .catch(err => {
        console.error('加载订单失败:', err);
        wx.showToast({
          title: '加载订单失败',
          icon: 'none'
        });
        this.setData({ isLoading: false });
      });
  },

  // 筛选订单
  filterOrders(type) {
    const { allOrders } = this.data;
    let filtered = [];
    
    console.log('开始筛选，类型:', type, '总订单数:', allOrders.length);
    
    switch (type) {
      case 'pending':
        // 筛选待支付订单（status === 'pending'）
        filtered = allOrders.filter(order => {
          const status = order.status;
          const isPending = status === 'pending';
          console.log('订单', order._id, '状态:', status, '是否待支付:', isPending);
          return isPending;
        });
        console.log('待支付订单数量:', filtered.length);
        break;
      case 'paid':
        // 筛选待出行订单（status === 'paid'）
        filtered = allOrders.filter(order => {
          return order.status && order.status === 'paid';
        });
        console.log('待出行订单数量:', filtered.length);
        break;
      default:
        // 全部订单
        filtered = allOrders;
        console.log('全部订单数量:', filtered.length);
        break;
    }
    
    this.setData({ orderList: filtered });
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'pending': '待支付',
      'paid': '待出行',
      'completed': '已完成',
      'cancelled': '已取消'
    };
    return statusMap[status] || '未知';
  },

  // 格式化时间
  formatTime(time) {
    if (!time) return '-';
    
    // 如果是对象（可能是云数据库返回的 Date 对象）
    if (typeof time === 'object' && time !== null) {
      if (typeof time.getTime === 'function') {
        time = time.getTime();
      } else if (time.constructor && time.constructor.name === 'Date') {
        try {
          time = new Date(time).getTime();
        } catch (e) {
          return String(time);
        }
      } else {
        return String(time);
      }
    }
    
    // 如果是字符串，尝试解析
    if (typeof time === 'string') {
      if (/^\d{4}-\d{2}-\d{2}/.test(time)) {
        return time;
      }
      const date = new Date(time);
      if (isNaN(date.getTime())) {
        return time;
      }
      time = date.getTime();
    }
    
    // 如果是 Date 对象
    if (time instanceof Date) {
      time = time.getTime();
    }
    
    // 如果是时间戳（数字）
    if (typeof time === 'number') {
      const date = new Date(time);
      if (isNaN(date.getTime())) {
        return '-';
      }
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day} ${hours}:${minutes}`;
    }
    
    return String(time);
  },

  // 查看订单详情
  viewOrderDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${id}`
    });
  },

  // 取消订单
  cancelOrder(e) {
    const { id } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '提示',
      content: '确定要取消订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus(id, 'cancelled');
        }
      }
    });
  },

  // 去支付
  payOrder(e) {
    const { id } = e.currentTarget.dataset;
    const order = this.data.orderList.find(item => item._id === id);
    
    if (!order) {
      wx.showToast({
        title: '订单不存在',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${id}&amount=${order.totalAmount}`
    });
  },

  // 更新订单状态
  updateOrderStatus(orderId, status) {
    wx.cloud.callFunction({
      name: 'updateOrderStatus',
      data: {
        orderId: orderId,
        status: status
      }
    }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({
          title: status === 'cancelled' ? '已取消' : '操作成功',
          icon: 'success'
        });
        // 重新加载订单
        this.loadOrders();
      } else {
        wx.showToast({
          title: res.result.message || '操作失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      console.error('更新订单状态失败:', err);
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    });
  }
});


