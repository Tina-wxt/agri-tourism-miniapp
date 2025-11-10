// pages/customer-service/customer-service.js
Page({
  data: {
    messages: [],
    inputValue: '',
    scrollIntoView: '',
    loading: false,
    serviceStatus: 'online', // online, offline, busy
    serviceName: '客服小南',
    quickReplies: [
      '订单查询',
      '退款问题',
      '物流查询',
      '优惠券使用',
      '账户问题'
    ],
    canSend: false
  },

  onLoad() {
    this.initChat()
  },

  // 初始化聊天
  initChat() {
    // 添加欢迎消息
    const welcomeMessage = {
      id: Date.now(),
      type: 'service',
      content: '您好！我是客服小南，有什么可以帮助您的吗？',
      time: this.formatTime(new Date()),
      avatar: '' // 可以后续添加头像
    }
    
    this.setData({
      messages: [welcomeMessage]
    })
  },

  // 输入框内容变化
  onInputChange(e) {
    const value = e.detail.value || e.detail || ''
    this.setData({
      inputValue: value,
      canSend: value.trim().length > 0 && !this.data.loading
    })
  },

  // 发送消息
  sendMessage() {
    const content = this.data.inputValue.trim()
    if (!content || this.data.loading) {
      return
    }
    
    console.log('发送消息:', content)

    // 添加用户消息
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: content,
      time: this.formatTime(new Date()),
      avatar: ''
    }

    const messages = [...this.data.messages, userMessage]
    this.setData({
      messages: messages,
      inputValue: '',
      loading: true,
      canSend: false
    })

    // 滚动到底部
    this.scrollToBottom()

    // 模拟客服回复（实际应该调用后端接口）
    setTimeout(() => {
      this.receiveServiceReply(content)
    }, 1000)
  },

  // 接收客服回复
  receiveServiceReply(userMessage) {
    // 这里应该调用实际的客服接口
    // 现在使用模拟回复
    let reply = this.generateReply(userMessage)
    
    const serviceMessage = {
      id: Date.now() + 1,
      type: 'service',
      content: reply,
      time: this.formatTime(new Date()),
      avatar: '/images/service-avatar.png'
    }

    const messages = [...this.data.messages, serviceMessage]
    this.setData({
      messages: messages,
      loading: false,
      canSend: this.data.inputValue.trim().length > 0
    })

    this.scrollToBottom()
  },

  // 生成回复（模拟）
  generateReply(userMessage) {
    const lowerMessage = userMessage.toLowerCase()
    
    if (lowerMessage.includes('订单') || lowerMessage.includes('查询')) {
      return '您可以在"我的订单"页面查看所有订单信息。如果需要查询特定订单，请提供订单号，我会帮您查询。'
    } else if (lowerMessage.includes('退款') || lowerMessage.includes('退货')) {
      return '您可以在"售后服务"页面申请退款或退货。请选择对应的订单，填写申请原因和问题描述，我们会在1-3个工作日内处理。'
    } else if (lowerMessage.includes('物流') || lowerMessage.includes('配送')) {
      return '您可以在订单详情页面查看物流信息。如果物流信息异常，请提供订单号，我会帮您查询。'
    } else if (lowerMessage.includes('优惠券') || lowerMessage.includes('券')) {
      return '您可以在"我的优惠券"页面查看和使用优惠券。在结算页面选择可用的优惠券即可自动抵扣。'
    } else if (lowerMessage.includes('账户') || lowerMessage.includes('登录')) {
      return '您可以在"我的"页面修改个人信息。如果遇到登录问题，请尝试重新登录或联系技术支持。'
    } else {
      return '感谢您的咨询！如果您的问题比较复杂，建议您：\n1. 查看帮助中心的相关问题\n2. 拨打客服电话：400-123-4567\n3. 提供更多详细信息，我会尽力帮助您。'
    }
  },

  // 快速回复
  onQuickReply(e) {
    const content = e.currentTarget.dataset.content
    this.setData({
      inputValue: content
    })
    // 自动发送
    setTimeout(() => {
      this.sendMessage()
    }, 100)
  },


  // 滚动到底部
  scrollToBottom() {
    setTimeout(() => {
      const messages = this.data.messages
      if (messages.length > 0) {
        const lastId = messages[messages.length - 1].id
        this.setData({
          scrollIntoView: `message-${lastId}`
        })
      }
    }, 100)
  },

  // 格式化时间
  formatTime(date) {
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${hour}:${minute}`
  },

  // 拨打电话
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
  }
})

