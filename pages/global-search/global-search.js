// pages/global-search/global-search.js
const appData = require('../../utils/appData')

Page({
  data: {
    searchValue: '',
    activeTab: 0,
    tabs: ['全部', '农产品', '景点', '美食', '非遗', '知识库'],
    
    // 搜索结果
    searchResults: {
      products: [],     // 农产品
      scenic: [],       // 景点
      foods: [],        // 美食
      heritage: [],     // 非遗
      knowledge: []     // 知识库
    },
    
    // 显示的结果（根据tab筛选）
    displayResults: [],
    
    // 热门搜索
    hotSearches: [
      '南溪古镇',
      '龙舟竞渡',
      '土蜂蜜',
      '英歌舞',
      '南溪水乡',
      '红松茸',
      '淮山',
      '柑橘'
    ],
    
    // 推荐农产品
    recommendProducts: [],
    
    // 历史搜索
    searchHistory: [],
    
    // 搜索状态
    isSearching: false,
    hasSearched: false
  },

  onLoad() {
    this.loadSearchHistory()
    this.loadRecommendProducts()
  },

  // 加载推荐农产品
  loadRecommendProducts() {
    // 从 appData 中获取前 4 个农产品作为推荐
    const recommendProducts = appData.products.slice(0, 4).map(item => ({
      ...item,
      type: 'product',
      typeLabel: '农产品'
    }))
    this.setData({ recommendProducts })
  },

  // 加载搜索历史
  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('globalSearchHistory') || []
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('加载搜索历史失败', error)
    }
  },

  // 保存搜索历史
  saveSearchHistory(keyword) {
    if (!keyword || keyword.trim() === '') return
    
    try {
      let history = wx.getStorageSync('globalSearchHistory') || []
      history = history.filter(item => item !== keyword)
      history.unshift(keyword)
      if (history.length > 10) {
        history = history.slice(0, 10)
      }
      wx.setStorageSync('globalSearchHistory', history)
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('保存搜索历史失败', error)
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchValue: e.detail })
  },

  // 执行搜索
  onSearch() {
    const keyword = this.data.searchValue.trim()
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      })
      return
    }
    
    this.performSearch(keyword)
  },

  // 清空搜索
  onClear() {
    this.setData({
      searchValue: '',
      hasSearched: false,
      displayResults: []
    })
  },

  // 执行搜索（模拟数据）
  performSearch(keyword) {
    this.setData({ isSearching: true })
    this.saveSearchHistory(keyword)
    
    // 模拟搜索延迟
    setTimeout(() => {
      // 模拟搜索结果
      const results = {
        products: this.mockSearchProducts(keyword),
        scenic: this.mockSearchScenic(keyword),
        foods: this.mockSearchFoods(keyword),
        heritage: this.mockSearchHeritage(keyword),
        knowledge: this.mockSearchKnowledge(keyword)
      }
      
      this.setData({
        searchResults: results,
        isSearching: false,
        hasSearched: true
      })
      
      this.updateDisplayResults()
      
      // 转换云存储图片为临时URL
      this.convertCloudImages()
    }, 500)
  },

  // 转换云存储图片为临时URL
  convertCloudImages() {
    const { searchResults } = this.data
    
    // 收集所有云存储路径
    const cloudPaths = []
    
    // 收集所有结果中的云存储图片
    const allResults = [
      ...searchResults.products,
      ...searchResults.scenic,
      ...searchResults.foods,
      ...searchResults.heritage,
      ...searchResults.knowledge
    ]
    
    allResults.forEach(item => {
      if (item.img && item.img.startsWith('cloud://')) {
        cloudPaths.push(item.img)
      }
    })
    
    if (cloudPaths.length === 0) {
      return
    }
    
    // 获取临时文件URL
    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const urlMap = {}
        if (res.fileList && Array.isArray(res.fileList)) {
          res.fileList.forEach(file => {
            if (file.status === 0 && file.tempFileURL) {
              urlMap[file.fileID] = file.tempFileURL
            }
          })
        }
        
        // 更新所有结果中的图片URL
        const updatedResults = {
          products: searchResults.products.map(item => ({
            ...item,
            img: item.img && item.img.startsWith('cloud://') && urlMap[item.img] ? urlMap[item.img] : item.img
          })),
          scenic: searchResults.scenic.map(item => ({
            ...item,
            img: item.img && item.img.startsWith('cloud://') && urlMap[item.img] ? urlMap[item.img] : item.img
          })),
          foods: searchResults.foods.map(item => ({
            ...item,
            img: item.img && item.img.startsWith('cloud://') && urlMap[item.img] ? urlMap[item.img] : item.img
          })),
          heritage: searchResults.heritage.map(item => ({
            ...item,
            img: item.img && item.img.startsWith('cloud://') && urlMap[item.img] ? urlMap[item.img] : item.img
          })),
          knowledge: searchResults.knowledge.map(item => ({
            ...item,
            img: item.img && item.img.startsWith('cloud://') && urlMap[item.img] ? urlMap[item.img] : item.img
          }))
        }
        
        this.setData({
          searchResults: updatedResults
        })
        
        this.updateDisplayResults()
      },
      fail: (err) => {
        console.error('转换云存储路径失败:', err)
      }
    })
  },

  // 切换Tab
  onTabChange(e) {
    this.setData({ activeTab: e.detail.index })
    this.updateDisplayResults()
  },

  // 更新显示结果
  updateDisplayResults() {
    const { activeTab, searchResults } = this.data
    let displayResults = []
    
    switch (activeTab) {
      case 0: // 全部
        displayResults = [
          ...searchResults.products.map(item => ({ ...item, type: 'product', typeLabel: '农产品' })),
          ...searchResults.scenic.map(item => ({ ...item, type: 'scenic', typeLabel: '景点' })),
          ...searchResults.foods.map(item => ({ ...item, type: 'food', typeLabel: '美食' })),
          ...searchResults.heritage.map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' })),
          ...searchResults.knowledge.map(item => ({ ...item, type: 'knowledge', typeLabel: '知识库' }))
        ]
        break
      case 1: // 农产品
        displayResults = searchResults.products.map(item => ({ ...item, type: 'product', typeLabel: '农产品' }))
        break
      case 2: // 景点
        displayResults = searchResults.scenic.map(item => ({ ...item, type: 'scenic', typeLabel: '景点' }))
        break
      case 3: // 美食
        displayResults = searchResults.foods.map(item => ({ ...item, type: 'food', typeLabel: '美食' }))
        break
      case 4: // 非遗
        displayResults = searchResults.heritage.map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' }))
        break
      case 5: // 知识库
        displayResults = searchResults.knowledge.map(item => ({ ...item, type: 'knowledge', typeLabel: '知识库' }))
        break
    }
    
    this.setData({ displayResults })
  },

  // 搜索农产品（使用真实数据）
  mockSearchProducts(keyword) {
    return appData.products.filter(item => 
      item.name.toLowerCase().includes(keyword.toLowerCase()) ||
      item.description.includes(keyword)
    )
  },

  // 搜索景点（使用真实数据）
  mockSearchScenic(keyword) {
    return appData.scenic.filter(item => 
      item.name.toLowerCase().includes(keyword.toLowerCase()) || 
      item.description.includes(keyword)
    )
  },

  // 搜索美食（使用真实数据）
  mockSearchFoods(keyword) {
    return appData.foods.filter(item => 
      item.name.toLowerCase().includes(keyword.toLowerCase()) ||
      item.description.includes(keyword)
    )
  },

  // 搜索非遗（使用真实数据）
  mockSearchHeritage(keyword) {
    return appData.heritage.filter(item => 
      item.name.toLowerCase().includes(keyword.toLowerCase()) || 
      item.description.includes(keyword)
    )
  },

  // 搜索知识库
  mockSearchKnowledge(keyword) {
    const knowledgeList = this.getCultureKnowledgeList()
    return knowledgeList.filter(item => 
      item.name.toLowerCase().includes(keyword.toLowerCase()) || 
      item.desc.toLowerCase().includes(keyword.toLowerCase())
    )
  },

  // 获取文化知识库列表
  getCultureKnowledgeList() {
    const customList = [
      {
        id: 'custom1',
        type: 'knowledge',
        name: '龙舟竞渡',
        desc: '南溪赛龙舟有近300年历史，主要分布在南溪、北溪、下尾张、新溪4个村...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
        readCount: 2100,
        likeCount: 180,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom1&category=custom'
      },
      {
        id: 'custom2',
        type: 'knowledge',
        name: '英歌舞',
        desc: '普宁英歌是国家级非物质文化遗产，源于水浒故事，有300余年历史...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png',
        readCount: 2300,
        likeCount: 195,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom2&category=custom'
      },
      {
        id: 'custom3',
        type: 'knowledge',
        name: '锣鼓文化',
        desc: '锣鼓文化响彻海内外，是南溪地方特色表达，常与英歌舞、龙舟竞渡等活动配合...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化1 .png',
        readCount: 1890,
        likeCount: 156,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom3&category=custom'
      },
      {
        id: 'custom4',
        type: 'knowledge',
        name: '武术文化',
        desc: '普宁市南溪镇张钊权家族四代习武，行医练习李家教拳术，传承南拳文化...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术1.png',
        readCount: 1650,
        likeCount: 142,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom4&category=custom'
      },
      {
        id: 'custom5',
        type: 'knowledge',
        name: '孝德文化',
        desc: '节孝坊位于南溪镇下尾王村，为清康熙45年颁旨建造，记载并传承着感人的孝德故事...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/孝德文化.png',
        readCount: 1780,
        likeCount: 158,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom5&category=custom'
      },
      {
        id: 'custom6',
        type: 'knowledge',
        name: '祠堂文化',
        desc: '新溪村祠宇建筑是村最大的特色文化之一，张氏家庙是粤东最大的"四厅抱印五子登科"祠堂...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂1.png',
        readCount: 1920,
        likeCount: 168,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom6&category=custom'
      },
      {
        id: 'ht4',
        type: 'knowledge',
        name: '张氏家庙',
        desc: '粤东地区最大 "四厅抱印五子登科" 祠堂，有潮汕特色古寨建筑...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png',
        readCount: 1568,
        likeCount: 125,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht4&category=heritage'
      },
      {
        id: 'ht5',
        type: 'knowledge',
        name: '德安里',
        desc: '位于广东省普宁市洪阳镇，是国内现存规模最大、保存最完好的府第式巨型建筑群之一...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里1.png',
        readCount: 1423,
        likeCount: 118,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht5&category=heritage'
      },
      {
        id: 'ht6',
        type: 'knowledge',
        name: '城隍庙遗址',
        desc: '洪阳的城隍庙是一座保存完好、仍在使用的省级文物保护单位，是洪阳古镇的文化地标之一...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/城隍庙遗址1.png',
        readCount: 1389,
        likeCount: 112,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht6&category=heritage'
      },
      {
        id: 'ht7',
        type: 'knowledge',
        name: '南岩古寺',
        desc: '座落于南溪镇登峰村飞凤岭，历史悠久，有 "东方玉佛国" 美誉...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺.jpg',
        readCount: 1654,
        likeCount: 135,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht7&category=heritage'
      },
      {
        id: 'ht8',
        type: 'knowledge',
        name: '陈氏宗祠',
        desc: '陈氏宗祠，堂号"思源堂"，"思源"二字源自成语"饮水思源"...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠1.jpg',
        readCount: 1321,
        likeCount: 98,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht8&category=heritage'
      },
      {
        id: 'ht9',
        type: 'knowledge',
        name: '南溪水乡',
        desc: '有 "普宁乌镇""岭南水乡" 美誉，内河 80 多公里，41 个村庄沿溪河分布...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡1.png',
        readCount: 1890,
        likeCount: 156,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht9&category=heritage'
      },
      {
        id: 'cb1',
        type: 'knowledge',
        name: '杨石魂',
        desc: '潮汕革命的旗帜，中国共产党早期革命家，参与建立"潮汕七日红"革命政权...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png',
        readCount: 1456,
        likeCount: 112,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=cb1&category=celebrity'
      },
      {
        id: 'cb0',
        type: 'knowledge',
        name: '张文江',
        desc: '广东省佛山市南海区南溪村著名的民间龙舟漆画师，金鑑龙舟技艺的传承者...',
        img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png',
        readCount: 1234,
        likeCount: 98,
        link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=cb0&category=celebrity'
      }
    ]
    return customList
  },

  // 点击热门搜索
  clickHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

  // 点击历史搜索
  clickHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

  // 清空历史
  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('globalSearchHistory', [])
          this.setData({ searchHistory: [] })
        }
      }
    })
  },

  // 跳转详情
  goToDetail(e) {
    const { type, id, link } = e.currentTarget.dataset
    let url = ''
    
    switch (type) {
      case 'product':
        url = `/pages/product-detail/product-detail?id=${id}`
        break
      case 'scenic':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'food':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'heritage':
        url = `/pages/heritage/heritage?id=${id}`
        break
      case 'knowledge':
        url = link  // 使用知识库项目的 link 字段
        break
    }
    
    if (url) {
      wx.navigateTo({ url })
    }
  }
})

