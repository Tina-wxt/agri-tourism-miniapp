// pages/help/help.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    searchValue: '',
    selectedCategory: null,
    selectedCategoryName: '',
    showSearchHistory: false,
    searchHistory: [],
    hasSearchValue: false,
    categories: [
      { id: 1, name: '订单相关', icon: 'orders-o', color: '#ff6b6b' },
      { id: 2, name: '支付问题', icon: 'paid', color: '#4CAF50' },
      { id: 3, name: '配送物流', icon: 'logistics', color: '#2196F3' },
      { id: 4, name: '售后服务', icon: 'service-o', color: '#ff9800' },
      { id: 5, name: '账户问题', icon: 'user-o', color: '#9C27B0' },
      { id: 6, name: '优惠活动', icon: 'gift-o', color: '#E91E63' },
      { id: 7, name: '积分兑换', icon: 'gold-coin-o', color: '#FFC107' },
      { id: 8, name: '其他问题', icon: 'question-o', color: '#607D8B' }
    ],
    allQuestions: [
      // 订单相关
      {
        id: 1,
        categoryId: 1,
        question: '如何查看订单状态？',
        answer: '您可以在"我的订单"页面查看所有订单。订单状态包括：待支付、待发货、配送中、已完成等。点击订单可查看详细信息，包括商品信息、物流信息等。',
        helpful: null
      },
      {
        id: 2,
        categoryId: 1,
        question: '订单可以取消吗？',
        answer: '订单在未支付状态下可以随时取消。已支付的订单，在商家未发货前可以申请取消，系统会在1-3个工作日内退款。已发货的订单无法取消，但可以申请退货退款。',
        helpful: null
      },
      {
        id: 3,
        categoryId: 1,
        question: '如何修改订单信息？',
        answer: '订单提交后，在未支付状态下可以修改收货地址。已支付的订单无法修改，如需修改请联系客服处理。',
        helpful: null
      },
      {
        id: 4,
        categoryId: 1,
        question: '订单多久会自动取消？',
        answer: '未支付的订单会在24小时后自动取消。建议您及时完成支付，以免订单被取消。',
        helpful: null
      },
      // 支付问题
      {
        id: 5,
        categoryId: 2,
        question: '支持哪些支付方式？',
        answer: '我们支持微信支付、支付宝支付等多种支付方式。您可以根据自己的需求选择合适的支付方式。',
        helpful: null
      },
      {
        id: 6,
        categoryId: 2,
        question: '支付失败怎么办？',
        answer: '如果支付失败，请检查：1. 账户余额是否充足；2. 网络连接是否正常；3. 银行卡是否正常。如问题仍未解决，请联系客服或尝试其他支付方式。',
        helpful: null
      },
      {
        id: 7,
        categoryId: 2,
        question: '退款多久到账？',
        answer: '退款将在审核通过后1-7个工作日内原路退回您的支付账户。具体到账时间以支付平台为准，一般微信支付和支付宝会在1-3个工作日内到账。',
        helpful: null
      },
      // 配送物流
      {
        id: 8,
        categoryId: 3,
        question: '配送范围包括哪些地区？',
        answer: '我们支持全国大部分地区的配送服务。具体配送范围以您下单时选择的地址为准。偏远地区可能需要额外配送时间。',
        helpful: null
      },
      {
        id: 9,
        categoryId: 3,
        question: '订单什么时候发货？',
        answer: '一般情况下，订单会在支付成功后的1-3个工作日内发货。节假日可能会有所延迟，我们会通过短信或站内消息通知您发货信息。',
        helpful: null
      },
      {
        id: 10,
        categoryId: 3,
        question: '如何查询物流信息？',
        answer: '您可以在订单详情页面查看物流信息。点击"查看物流"按钮，即可查看详细的物流跟踪信息，包括配送状态、预计送达时间等。',
        helpful: null
      },
      {
        id: 11,
        categoryId: 3,
        question: '可以修改收货地址吗？',
        answer: '订单在未发货前可以修改收货地址。已发货的订单无法修改地址，如需修改请联系客服处理。',
        helpful: null
      },
      // 售后服务
      {
        id: 12,
        categoryId: 4,
        question: '如何申请退款/退货？',
        answer: '点击"退款/退货"按钮，选择需要退款的订单，填写申请原因和问题描述，上传相关凭证（可选），提交申请后我们会在1-3个工作日内处理。',
        helpful: null
      },
      {
        id: 13,
        categoryId: 4,
        question: '退货运费谁承担？',
        answer: '如果因商品质量问题或发错货导致的退货，运费由我们承担。如果是您个人原因（如不喜欢、尺寸不合适等）导致的退货，运费需要您自行承担。',
        helpful: null
      },
      {
        id: 14,
        categoryId: 4,
        question: '可以换货吗？',
        answer: '商品在收到后7天内，如果存在质量问题或与描述不符，可以申请换货。点击"换货"按钮，选择订单并填写申请信息即可。',
        helpful: null
      },
      {
        id: 15,
        categoryId: 4,
        question: '商品有质量问题怎么办？',
        answer: '如发现商品有质量问题，请在收到商品后7天内申请退货或换货。请拍照上传问题凭证，我们会尽快为您处理。',
        helpful: null
      },
      // 账户问题
      {
        id: 16,
        categoryId: 5,
        question: '如何修改个人信息？',
        answer: '您可以在"我的"页面点击头像或昵称进行修改。支持修改头像、昵称、签名等个人信息。',
        helpful: null
      },
      {
        id: 17,
        categoryId: 5,
        question: '如何绑定手机号？',
        answer: '在"我的"页面点击"设置"，选择"账户安全"，即可绑定或修改手机号码。',
        helpful: null
      },
      {
        id: 18,
        categoryId: 5,
        question: '忘记密码怎么办？',
        answer: '如果您忘记了密码，可以通过手机号验证码重置密码。在登录页面点击"忘记密码"，按照提示操作即可。',
        helpful: null
      },
      // 优惠活动
      {
        id: 19,
        categoryId: 6,
        question: '如何领取优惠券？',
        answer: '您可以在"我的优惠券"页面查看可领取的优惠券，点击"立即领取"即可。部分优惠券需要在活动页面领取。',
        helpful: null
      },
      {
        id: 20,
        categoryId: 6,
        question: '优惠券如何使用？',
        answer: '在结算页面，选择可用的优惠券即可自动抵扣。优惠券有使用条件和有效期限制，请仔细查看。',
        helpful: null
      },
      {
        id: 21,
        categoryId: 6,
        question: '优惠券可以叠加使用吗？',
        answer: '一般情况下，每笔订单只能使用一张优惠券。具体使用规则以优惠券说明为准。',
        helpful: null
      },
      // 积分兑换
      {
        id: 22,
        categoryId: 7,
        question: '如何获得积分？',
        answer: '您可以通过以下方式获得积分：1. 购买商品；2. 完成签到任务；3. 参与活动；4. 评价商品等。具体积分规则可在积分页面查看。',
        helpful: null
      },
      {
        id: 23,
        categoryId: 7,
        question: '积分可以做什么？',
        answer: '积分可以在积分商城兑换商品、优惠券等。不同商品需要不同的积分数量，您可以在积分商城查看详情。',
        helpful: null
      },
      {
        id: 24,
        categoryId: 7,
        question: '积分会过期吗？',
        answer: '积分有效期为1年，过期未使用的积分将自动清零。建议您及时使用积分，避免浪费。',
        helpful: null
      },
      // 其他问题
      {
        id: 25,
        categoryId: 8,
        question: '如何联系客服？',
        answer: '您可以通过以下方式联系客服：1. 点击"联系客服"按钮；2. 客服电话：400-123-4567；3. 在帮助中心提交问题，我们会尽快回复。',
        helpful: null
      },
      {
        id: 26,
        categoryId: 8,
        question: '客服工作时间？',
        answer: '我们的客服工作时间为：周一至周日 9:00-21:00。非工作时间您可以通过在线留言，我们会在工作时间尽快回复。',
        helpful: null
      },
      {
        id: 27,
        categoryId: 8,
        question: '如何反馈意见或建议？',
        answer: '您可以通过"联系客服"功能提交意见或建议，我们非常重视您的反馈，会认真处理每一条建议。',
        helpful: null
      }
    ],
    filteredQuestions: [],
    hotQuestions: [],
    expandedQuestions: {}
  },

  onLoad(options) {
    this.initData()
    // 加载搜索历史
    const history = this.getSearchHistory()
    this.setData({
      searchHistory: history
    })
  },

  onShow() {
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 初始化数据
  initData() {
    // 设置热门问题（根据实际使用频率，选择最常见的问题）
    const hotQuestionIds = [1, 5, 12, 16, 25] // 订单查看、支付方式、退款退货、修改信息、联系客服
    const hotQuestions = this.data.allQuestions
      .filter(q => hotQuestionIds.includes(q.id))
      .map(q => ({ ...q, expanded: false }))
    
    // 初始化所有问题，添加expanded属性
    const allQuestions = this.data.allQuestions.map(q => ({
      ...q,
      expanded: false
    }))
    
    this.setData({
      hotQuestions: hotQuestions,
      filteredQuestions: [],
      allQuestions: allQuestions,
      selectedCategoryName: ''
    })
  },

  // 搜索输入变化
  onSearchChange(e) {
    const value = e.detail.value || e.detail || ''
    const hasValue = value.trim().length > 0
    this.setData({
      searchValue: value,
      hasSearchValue: hasValue,
      showSearchHistory: false // 输入时隐藏搜索历史
    })
    
    if (!hasValue) {
      // 如果搜索为空，显示当前分类的所有问题
      this.filterByCategory(this.data.selectedCategory)
    } else {
      // 实时搜索
      this.performSearch(value)
    }
  },

  // 执行搜索
  onSearch(e) {
    const value = e.detail || this.data.searchValue || ''
    const hasValue = value.trim().length > 0
    this.setData({
      hasSearchValue: hasValue
    })
    
    if (hasValue) {
      this.performSearch(value)
      // 保存搜索历史
      this.saveSearchHistory(value)
    } else {
      // 清空搜索，显示所有问题
      this.filterByCategory(this.data.selectedCategory)
    }
  },

  // 保存搜索历史
  saveSearchHistory(keyword) {
    try {
      let history = wx.getStorageSync('helpSearchHistory') || []
      // 移除重复项
      history = history.filter(h => h !== keyword)
      // 添加到开头
      history.unshift(keyword)
      // 最多保存10条
      history = history.slice(0, 10)
      wx.setStorageSync('helpSearchHistory', history)
    } catch (err) {
      console.error('保存搜索历史失败:', err)
    }
  },

  // 获取搜索历史
  getSearchHistory() {
    try {
      return wx.getStorageSync('helpSearchHistory') || []
    } catch (err) {
      return []
    }
  },

  // 清除搜索历史
  clearSearchHistory() {
    try {
      wx.removeStorageSync('helpSearchHistory')
      wx.showToast({
        title: '已清除',
        icon: 'success'
      })
    } catch (err) {
      console.error('清除搜索历史失败:', err)
    }
  },

  // 搜索功能
  performSearch(keyword) {
    const keywordLower = keyword.toLowerCase()
    const filtered = this.data.allQuestions.filter(q => {
      return q.question.toLowerCase().includes(keywordLower) ||
             q.answer.toLowerCase().includes(keywordLower)
    })
    
    this.setData({
      filteredQuestions: filtered,
      selectedCategory: null,
      selectedCategoryName: keyword ? `搜索结果：${keyword}` : '全部问题'
    })
  },

  // 选择分类
  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id
    const category = this.data.categories.find(c => c.id === categoryId)
    
    // 如果点击的是已选中的分类，则清除筛选
    if (this.data.selectedCategory === categoryId) {
      this.resetCategory()
      return
    }
    
    this.setData({
      selectedCategory: categoryId,
      selectedCategoryName: category ? category.name : '全部问题',
      searchValue: '' // 清空搜索
    })
    
    this.filterByCategory(categoryId)
  },

  // 清除分类筛选
  resetCategory() {
    this.setData({
      selectedCategory: null,
      selectedCategoryName: '全部问题',
      searchValue: '',
      hasSearchValue: false
    })
    
    this.filterByCategory(null)
  },

  // 按分类筛选
  filterByCategory(categoryId) {
    let filtered = this.data.allQuestions
    
    if (categoryId) {
      filtered = this.data.allQuestions.filter(q => q.categoryId === categoryId)
    }
    
    this.setData({
      filteredQuestions: filtered
    })
  },

  // 切换问题展开/收起
  toggleQuestion(e) {
    const questionId = e.currentTarget.dataset.id
    
    // 如果是热门问题
    if (this.data.selectedCategory === null && !this.data.hasSearchValue) {
      const hotQuestions = this.data.hotQuestions.map(q => {
        if (q.id === questionId) {
          return { ...q, expanded: !q.expanded }
        }
        return q
      })
      this.setData({
        hotQuestions: hotQuestions
      })
    } else {
      // 分类问题或搜索结果
      const questions = this.data.filteredQuestions.map(q => {
        if (q.id === questionId) {
          return { ...q, expanded: !q.expanded }
        }
        return q
      })
      this.setData({
        filteredQuestions: questions
      })
    }
  },


  // 标记是否有帮助
  markHelpful(e) {
    const questionId = e.currentTarget.dataset.id
    const helpful = e.currentTarget.dataset.helpful === 'true'
    
    // 如果是热门问题
    if (this.data.selectedCategory === null && !this.data.hasSearchValue) {
      const hotQuestions = this.data.hotQuestions.map(q => {
        if (q.id === questionId) {
          return { ...q, helpful: helpful }
        }
        return q
      })
      this.setData({
        hotQuestions: hotQuestions
      })
    } else {
      // 分类问题或搜索结果
      const questions = this.data.filteredQuestions.map(q => {
        if (q.id === questionId) {
          return { ...q, helpful: helpful }
        }
        return q
      })
      this.setData({
        filteredQuestions: questions
      })
    }
    
    // 保存反馈到云数据库或本地存储
    try {
      const db = wx.cloud.database()
      db.collection('help_feedback').add({
        data: {
          questionId: questionId,
          helpful: helpful,
          createTime: new Date()
        }
      }).catch(err => {
        console.error('保存反馈失败:', err)
        // 降级到本地存储
        const feedbacks = wx.getStorageSync('helpFeedbacks') || []
        feedbacks.push({
          questionId: questionId,
          helpful: helpful,
          createTime: new Date()
        })
        wx.setStorageSync('helpFeedbacks', feedbacks)
      })
    } catch (err) {
      console.error('保存反馈失败:', err)
    }
    
    wx.showToast({
      title: helpful ? '感谢您的反馈' : '我们会改进的',
      icon: 'success',
      duration: 1500
    })
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 阻止事件冒泡
  },

  // 打开在线客服
  openCustomerService() {
    console.log('打开在线客服')
    wx.navigateTo({
      url: '/pages/customer-service/customer-service',
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({
          title: '跳转失败，请重试',
          icon: 'none'
        })
      }
    })
  },

  // 拨打电话
  makePhoneCall() {
    console.log('拨打电话')
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      success: () => {
        console.log('拨号成功')
      },
      fail: (err) => {
        console.error('拨号失败:', err)
        wx.showToast({
          title: '拨号失败，请检查网络',
          icon: 'none',
          duration: 2000
        })
      }
    })
  },

  // 显示/隐藏搜索历史
  toggleSearchHistory() {
    if (this.data.searchHistory.length > 0) {
      this.setData({
        showSearchHistory: true
      })
    }
  },

  // 隐藏搜索历史
  hideSearchHistory() {
    this.setData({
      showSearchHistory: false
    })
  },

  // 选择搜索历史
  selectSearchHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      searchValue: keyword,
      showSearchHistory: false
    })
    this.performSearch(keyword)
  },

})
