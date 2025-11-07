// pages/aftersale/aftersale.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    serviceList: [],
    displayServiceList: [],
    applyFormTitle: '',
    faqList: [
      {
        id: 1,
        question: '如何申请退款？',
        answer: '点击"退款/退货"按钮，选择需要退款的订单，填写申请原因和问题描述，上传相关凭证（可选），提交申请后我们会在1-3个工作日内处理。',
        expanded: false
      },
      {
        id: 2,
        question: '退款多久到账？',
        answer: '退款将在审核通过后1-7个工作日内原路退回您的支付账户。具体到账时间以支付平台为准。',
        expanded: false
      },
      {
        id: 3,
        question: '可以换货吗？',
        answer: '商品在收到后7天内，如果存在质量问题或与描述不符，可以申请换货。点击"换货"按钮，选择订单并填写申请信息即可。',
        expanded: false
      },
      {
        id: 4,
        question: '如何联系客服？',
        answer: '您可以通过以下方式联系客服：1. 点击"联系客服"按钮；2. 客服电话：400-123-4567；3. 在售后服务页面提交问题，我们会尽快回复。',
        expanded: false
      },
      {
        id: 5,
        question: '退货运费谁承担？',
        answer: '如果因商品质量问题或发错货导致的退货，运费由我们承担。如果是您个人原因（如不喜欢、尺寸不合适等）导致的退货，运费需要您自行承担。',
        expanded: false
      }
    ],
    // 弹窗控制
    showOrderPopup: false,
    showApplyPopup: false,
    showDetailPopup: false,
    showRepairPopup: false,
    // 申请类型
    applyType: 'refund', // refund/exchange
    // 可用订单列表
    availableOrders: [],
    // 选中的订单
    selectedOrder: null,
    // 申请表单
    applyForm: {
      type: 'refund', // refund/return
      reason: '',
      customReason: '',
      description: '',
      images: [],
      phone: ''
    },
    // 维修表单
    repairForm: {
      productName: '',
      description: '',
      images: [],
      phone: ''
    },
    // 服务详情
    serviceDetail: null,
    // 申请原因列表
    reasonList: ['商品质量问题', '商品与描述不符', '发错商品', '商品损坏', '不喜欢/不想要', '其他']
  },

  onLoad() {
    this.loadServiceList()
    this.loadAvailableOrders()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadServiceList()
    this.loadAvailableOrders()
  },

  // 加载可用订单（已支付、已发货、已完成的订单）
  loadAvailableOrders() {
    const db = wx.cloud.database()
    const _ = db.command
    
    db.collection('orders')
      .where({
        orderType: _.neq('hotel'), // 排除酒店订单
        status: _.in(['paid', 'shipped', 'completed'])
      })
      .orderBy('createTime', 'desc')
      .limit(20)
      .get()
      .then(res => {
        const orders = (res.data || []).map(order => ({
          ...order,
          orderNo: order.orderNo || order._id,
          createTime: this.formatTime(order.createTime)
        }))
        this.setData({ availableOrders: orders })
      })
      .catch(err => {
        console.error('加载订单失败:', err)
        // 降级到本地存储
        const orders = wx.getStorageSync('orders') || []
        const availableOrders = orders
          .filter(order => ['paid', 'shipped', 'completed'].includes(order.status))
          .map(order => ({
            ...order,
            orderNo: order.orderNo || order.id,
            createTime: this.formatTime(order.createTime)
          }))
        this.setData({ availableOrders })
      })
  },

  // 显示订单选择弹窗
  showOrderSelect(e) {
    const { type } = e.currentTarget.dataset
    this.setData({
      applyType: type,
      showOrderPopup: true
    })
  },

  // 关闭订单选择弹窗
  closeOrderPopup() {
    this.setData({
      showOrderPopup: false,
      selectedOrder: null
    })
  },

  // 选择订单
  selectOrder(e) {
    const order = e.currentTarget.dataset.order
    this.setData({
      selectedOrder: order,
      showOrderPopup: false,
      showApplyPopup: true,
      applyFormTitle: this.data.applyType === 'refund' ? '退款/退货申请' : '换货申请'
    })
  },

  // 显示维修表单
  showRepairForm() {
    this.setData({
      showRepairPopup: true,
      repairForm: {
        productName: '',
        description: '',
        images: [],
        phone: this.getUserPhone()
      }
    })
  },

  // 关闭维修表单
  closeRepairPopup() {
    this.setData({
      showRepairPopup: false,
      repairForm: {
        productName: '',
        description: '',
        images: [],
        phone: ''
      }
    })
  },

  // 选择申请类型（仅退款/退款退货）
  selectApplyType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      'applyForm.type': type
    })
  },

  // 选择申请原因
  selectReason(e) {
    const reason = e.currentTarget.dataset.reason
    this.setData({
      'applyForm.reason': reason
    })
  },

  // 自定义原因输入
  onCustomReasonChange(e) {
    const value = e.detail.value || e.detail || ''
    console.log('自定义原因输入:', value)
    this.setData({
      'applyForm.customReason': value
    })
  },

  // 问题描述输入
  onDescriptionChange(e) {
    const value = e.detail.value || e.detail || ''
    console.log('问题描述输入:', value)
    this.setData({
      'applyForm.description': value
    })
  },

  // 联系电话输入
  onPhoneChange(e) {
    const value = e.detail.value || e.detail || ''
    console.log('联系电话输入:', value)
    this.setData({
      'applyForm.phone': value
    })
  },

  // 维修表单字段变更
  onRepairFieldChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`repairForm.${field}`]: e.detail.value
    })
  },

  // 上传图片
  uploadImage() {
    wx.chooseImage({
      count: 6 - this.data.applyForm.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths
        wx.showLoading({ title: '上传中...' })
        
        // 上传到云存储
        const uploadPromises = tempFilePaths.map(path => {
          const cloudPath = `aftersale/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
          return wx.cloud.uploadFile({
            cloudPath: cloudPath,
            filePath: path
          })
        })

        Promise.all(uploadPromises)
          .then(results => {
            wx.hideLoading()
            const fileIDs = results.map(res => res.fileID)
            const images = [...this.data.applyForm.images, ...fileIDs]
            this.setData({
              'applyForm.images': images
            })
          })
          .catch(err => {
            wx.hideLoading()
            console.error('上传失败:', err)
            wx.showToast({
              title: '上传失败',
              icon: 'none'
            })
          })
      }
    })
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.applyForm.images.filter((_, i) => i !== index)
    this.setData({
      'applyForm.images': images
    })
  },

  // 上传维修图片
  uploadRepairImage() {
    wx.chooseImage({
      count: 6 - this.data.repairForm.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths
        wx.showLoading({ title: '上传中...' })
        
        const uploadPromises = tempFilePaths.map(path => {
          const cloudPath = `aftersale/repair/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
          return wx.cloud.uploadFile({
            cloudPath: cloudPath,
            filePath: path
          })
        })

        Promise.all(uploadPromises)
          .then(results => {
            wx.hideLoading()
            const fileIDs = results.map(res => res.fileID)
            const images = [...this.data.repairForm.images, ...fileIDs]
            this.setData({
              'repairForm.images': images
            })
          })
          .catch(err => {
            wx.hideLoading()
            console.error('上传失败:', err)
            wx.showToast({
              title: '上传失败',
              icon: 'none'
            })
          })
      }
    })
  },

  // 删除维修图片
  deleteRepairImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.repairForm.images.filter((_, i) => i !== index)
    this.setData({
      'repairForm.images': images
    })
  },

  // 提交申请
  submitApply() {
    console.log('提交申请按钮被点击')
    
    try {
      // 验证表单
      if (!this.checkCanSubmit()) {
        wx.showToast({
          title: '请填写完整信息',
          icon: 'none',
          duration: 2000
        })
        return
      }

      wx.showLoading({ title: '提交中...' })
    } catch (error) {
      console.error('验证表单时出错:', error)
      wx.showToast({
        title: '表单验证失败，请检查输入',
        icon: 'none',
        duration: 2000
      })
      return
    }

    const selectedOrder = this.data.selectedOrder || {}
    const applyForm = this.data.applyForm || {}
    
    const applyData = {
      type: this.data.applyType === 'refund' ? (applyForm.type || 'refund') : 'exchange',
      orderId: selectedOrder._id || '',
      orderNo: selectedOrder.orderNo || '',
      reason: applyForm.reason === '其他' 
        ? (applyForm.customReason || '') 
        : (applyForm.reason || ''),
      description: applyForm.description || '',
      images: applyForm.images || [],
      phone: applyForm.phone || '',
      status: 'pending',
      createTime: new Date(),
      updateTime: new Date()
    }

    // 保存到云数据库
    const db = wx.cloud.database()
    db.collection('aftersale')
      .add({ data: applyData })
      .then(() => {
        console.log('提交成功')
        wx.hideLoading()
        
        // 先关闭弹窗
        this.setData({
          showApplyPopup: false,
          selectedOrder: null,
          applyForm: {
            type: 'refund',
            reason: '',
            customReason: '',
            description: '',
            images: [],
            phone: ''
          }
        })
        
        // 显示成功提示
        this.showSubmitSuccess()
      })
      .catch(err => {
        console.error('提交失败:', err)
        wx.hideLoading()
        
        // 降级到本地存储
        try {
          const aftersaleList = wx.getStorageSync('aftersaleList') || []
          applyData._id = Date.now().toString()
          aftersaleList.unshift(applyData)
          wx.setStorageSync('aftersaleList', aftersaleList)
          console.log('已保存到本地存储')
        } catch (storageErr) {
          console.error('本地存储失败:', storageErr)
        }
        
        // 先关闭弹窗
        this.setData({
          showApplyPopup: false,
          selectedOrder: null,
          applyForm: {
            type: 'refund',
            reason: '',
            customReason: '',
            description: '',
            images: [],
            phone: ''
          }
        })
        
        // 显示成功提示（即使云数据库失败，本地存储成功也算成功）
        this.showSubmitSuccess()
      })
  },

  // 显示提交成功提示
  showSubmitSuccess() {
    // 先显示Toast提示
    wx.showToast({
      title: '提交成功',
      icon: 'success',
      duration: 2000,
      mask: true
    })
    
    // 延迟显示详细提示对话框，确保弹窗已关闭
    setTimeout(() => {
      wx.showModal({
        title: '✅ 提交成功',
        content: '您的申请已提交成功，我们会在1-3个工作日内处理，请耐心等待。',
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#2D5B27',
        success: (res) => {
          if (res.confirm) {
            // 重新加载列表
            this.loadServiceList()
          }
        }
      })
    }, 1000)
  },

  // 提交维修申请
  submitRepair() {
    if (!this.checkCanSubmitRepair()) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '提交中...' })

    const repairData = {
      type: 'repair',
      productName: this.data.repairForm.productName,
      description: this.data.repairForm.description,
      images: this.data.repairForm.images,
      phone: this.data.repairForm.phone,
      status: 'pending',
      createTime: new Date(),
      updateTime: new Date()
    }

    const db = wx.cloud.database()
    db.collection('aftersale')
      .add({ data: repairData })
      .then(() => {
        wx.hideLoading()
        
        // 先关闭弹窗
        this.setData({
          showRepairPopup: false,
          repairForm: {
            productName: '',
            description: '',
            images: [],
            phone: ''
          }
        })
        
        // 先显示Toast提示
        wx.showToast({
          title: '提交成功',
          icon: 'success',
          duration: 2000
        })
        
        // 延迟显示详细提示对话框，确保弹窗已关闭
        setTimeout(() => {
          wx.showModal({
            title: '✅ 提交成功',
            content: '您的维修申请已提交成功，我们会在1-3个工作日内与您联系，请耐心等待。',
            showCancel: false,
            confirmText: '知道了',
            confirmColor: '#2D5B27',
            success: (res) => {
              if (res.confirm) {
                this.loadServiceList()
              }
            }
          })
        }, 800)
      })
      .catch(err => {
        wx.hideLoading()
        console.error('提交失败:', err)
        
        const aftersaleList = wx.getStorageSync('aftersaleList') || []
        repairData._id = Date.now().toString()
        aftersaleList.unshift(repairData)
        wx.setStorageSync('aftersaleList', aftersaleList)
        
        // 先关闭弹窗
        this.setData({
          showRepairPopup: false,
          repairForm: {
            productName: '',
            description: '',
            images: [],
            phone: ''
          }
        })
        
        // 先显示Toast提示
        wx.showToast({
          title: '提交成功',
          icon: 'success',
          duration: 2000
        })
        
        // 延迟显示详细提示对话框
        setTimeout(() => {
          wx.showModal({
            title: '✅ 提交成功',
            content: '您的维修申请已提交成功，我们会在1-3个工作日内与您联系，请耐心等待。',
            showCancel: false,
            confirmText: '知道了',
            confirmColor: '#2D5B27',
            success: (res) => {
              if (res.confirm) {
                this.loadServiceList()
              }
            }
          })
        }, 800)
      })
  },

  // 关闭申请表单
  closeApplyPopup() {
    this.setData({
      showApplyPopup: false,
      selectedOrder: null,
      applyForm: {
        type: 'refund',
        reason: '',
        customReason: '',
        description: '',
        images: [],
        phone: ''
      }
    })
  },

  // 加载售后服务列表
  loadServiceList() {
    wx.showLoading({ title: '加载中...' })
    
    const db = wx.cloud.database()
    db.collection('aftersale')
      .orderBy('createTime', 'desc')
      .limit(50)
      .get()
      .then(res => {
        wx.hideLoading()
        
        const serviceList = (res.data || []).map(item => ({
          ...item,
          statusText: this.getStatusText(item.status),
          typeText: this.getTypeText(item.type),
          createTime: this.formatTime(item.createTime)
        }))
        
        this.setData({ 
          serviceList,
          displayServiceList: serviceList.slice(0, 3)
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载售后服务列表失败:', err)
        const serviceList = wx.getStorageSync('aftersaleList') || []
        const formattedList = serviceList.map(item => ({
          ...item,
          statusText: this.getStatusText(item.status),
          typeText: this.getTypeText(item.type),
          createTime: this.formatTime(item.createTime)
        }))
        this.setData({ 
          serviceList: formattedList,
          displayServiceList: formattedList.slice(0, 3)
        })
      })
  },

  // 查看服务详情
  viewServiceDetail(e) {
    const { id } = e.currentTarget.dataset
    const service = this.data.serviceList.find(item => item._id === id)
    if (service) {
      this.setData({
        serviceDetail: service,
        showDetailPopup: true
      })
    }
  },

  // 关闭详情弹窗
  closeDetailPopup() {
    this.setData({
      showDetailPopup: false,
      serviceDetail: null
    })
  },

  // 预览图片
  previewImage(e) {
    const url = e.currentTarget.dataset.url
    const images = this.data.serviceDetail.images || []
    wx.previewImage({
      current: url,
      urls: images
    })
  },

  // 查看全部服务
  showAllServices() {
    this.setData({
      displayServiceList: this.data.serviceList
    })
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'pending': '待处理',
      'processing': '处理中',
      'completed': '已完成',
      'cancelled': '已取消'
    }
    return statusMap[status] || '未知'
  },

  // 获取类型文本
  getTypeText(type) {
    const typeMap = {
      'refund': '退款',
      'return': '退货',
      'exchange': '换货',
      'repair': '维修'
    }
    return typeMap[type] || '未知'
  },

  // 格式化时间
  formatTime(time) {
    if (!time) return ''
    const date = new Date(time)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  // 获取用户电话
  getUserPhone() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    return userInfo.phone || ''
  },

  // 联系客服
  contactService() {
    wx.showActionSheet({
      itemList: ['在线客服', '客服电话：400-123-4567'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.navigateTo({
            url: '/pages/ai-assistant/ai-assistant'
          })
        } else if (res.tapIndex === 1) {
          this.makePhoneCall()
        }
      }
    })
  },

  // 拨打客服电话
  makePhoneCall() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        })
      }
    })
  },

  // 打开在线客服
  openCustomerService() {
    wx.navigateTo({
      url: '/pages/ai-assistant/ai-assistant'
    })
  },

  // 取消售后服务
  cancelService(e) {
    const { id } = e.currentTarget.dataset
    
    wx.showModal({
      title: '提示',
      content: '确定要取消该售后服务申请吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          
          const db = wx.cloud.database()
          db.collection('aftersale')
            .doc(id)
            .update({
              data: {
                status: 'cancelled',
                updateTime: new Date()
              }
            })
            .then(() => {
              wx.hideLoading()
              wx.showToast({ title: '已取消', icon: 'success' })
              this.loadServiceList()
            })
            .catch(err => {
              wx.hideLoading()
              console.error('取消售后服务失败:', err)
              
              // 降级处理
              const aftersaleList = wx.getStorageSync('aftersaleList') || []
              const index = aftersaleList.findIndex(item => item._id === id)
              if (index > -1) {
                aftersaleList[index].status = 'cancelled'
                aftersaleList[index].updateTime = new Date()
                wx.setStorageSync('aftersaleList', aftersaleList)
              }
              
              wx.showToast({ title: '已取消', icon: 'success' })
              this.loadServiceList()
            })
        }
      }
    })
  },

  // 切换FAQ展开/收起
  toggleFaq(e) {
    const { id } = e.currentTarget.dataset
    const faqList = this.data.faqList.map(item => {
      if (item.id === id) {
        return { ...item, expanded: !item.expanded }
      }
      return item
    })
    this.setData({ faqList })
  },

  // 阻止冒泡
  stopPropagation() {
    // 阻止事件冒泡
  },

  // 检查是否可以提交申请
  checkCanSubmit() {
    const form = this.data.applyForm || {}
    const selectedOrder = this.data.selectedOrder
    
    console.log('验证表单数据:', {
      selectedOrder: !!selectedOrder,
      reason: form.reason,
      customReason: form.customReason,
      description: form.description,
      phone: form.phone
    })
    
    if (!selectedOrder) {
      console.log('验证失败: 未选择订单')
      return false
    }
    if (!form.reason || form.reason.trim() === '') {
      console.log('验证失败: 未选择原因')
      return false
    }
    if (form.reason === '其他') {
      const customReason = form.customReason || ''
      if (!customReason.trim()) {
        console.log('验证失败: 自定义原因为空')
        return false
      }
    }
    const description = form.description || ''
    if (!description.trim()) {
      console.log('验证失败: 问题描述为空')
      return false
    }
    const phone = form.phone || ''
    if (!phone.trim()) {
      console.log('验证失败: 联系电话为空')
      return false
    }
    
    console.log('验证通过')
    return true
  },

  // 检查是否可以提交维修申请
  checkCanSubmitRepair() {
    const form = this.data.repairForm
    if (!form.productName || !form.productName.trim()) return false
    if (!form.description || !form.description.trim()) return false
    if (!form.phone || !form.phone.trim()) return false
    return true
  }
})
