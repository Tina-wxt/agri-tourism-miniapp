// pages/global-search/global-search.js
const appData = require('../../utils/appData')
const DataService = require('../../utils/dataService')

function safeLower(v) {
  return String(v || '').toLowerCase()
}

function includesKeyword(item, keyword) {
  const k = safeLower(keyword)
  const text = [
    item.name,
    item.title,
    item.desc,
    item.description,
    item.intro,
    item.category,
    item.town,
    item.place,
    item.address
  ].map(safeLower).join(' ')
  return text.includes(k)
}

Page({
  data: {
    searchValue: '',
    activeTab: 0,
    tabs: ['全部', '农产品', '景点', '美食', '非遗', '知识库'],
    searchResults: {
      products: [],
      scenic: [],
      foods: [],
      heritage: [],
      knowledge: []
    },
    displayResults: [],
    hotSearches: ['南溪古镇', '龙舟竞渡', '土蜂蜜', '英歌舞', '南溪水乡', '红松茸', '淮山', '柑橘'],
    recommendProducts: [],
    searchHistory: [],
    isSearching: false,
    hasSearched: false
  },

  onLoad(options) {
    this.loadSearchHistory()
    this.loadRecommendProducts()
    const keyword = String((options && options.keyword) || '').trim()
    if (keyword) {
      this.setData({ searchValue: keyword })
      this.performSearch(keyword)
    }
  },

  async loadRecommendProducts() {
    try {
      const res = await DataService.getProducts({ pageSize: 4 })
      const list = (res.data || []).slice(0, 4).map(item => ({
        ...item,
        id: item.id || item._id,
        img: item.img || item.image || item.cover || '',
        type: 'product',
        typeLabel: '农产品'
      }))
      this.setData({ recommendProducts: list })
      this.convertRecommendCloudImages()
    } catch (e) {
      const recommendProducts = (appData.products || []).slice(0, 4).map(item => ({
        ...item,
        type: 'product',
        typeLabel: '农产品'
      }))
      this.setData({ recommendProducts })
    }
  },

  convertRecommendCloudImages() {
    const cloudPaths = (this.data.recommendProducts || []).map(x => x.img).filter(p => p && p.indexOf('cloud://') === 0)
    if (!cloudPaths.length) return
    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const map = {}
        ;(res.fileList || []).forEach(f => {
          if (f.status === 0 && f.tempFileURL) map[f.fileID] = f.tempFileURL
        })
        const recommendProducts = (this.data.recommendProducts || []).map(x => ({
          ...x,
          img: map[x.img] || x.img
        }))
        this.setData({ recommendProducts })
      }
    })
  },

  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('globalSearchHistory') || []
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('加载搜索历史失败', error)
    }
  },

  saveSearchHistory(keyword) {
    if (!keyword || keyword.trim() === '') return
    try {
      let history = wx.getStorageSync('globalSearchHistory') || []
      history = history.filter(item => item !== keyword)
      history.unshift(keyword)
      if (history.length > 10) history = history.slice(0, 10)
      wx.setStorageSync('globalSearchHistory', history)
      this.setData({ searchHistory: history })
    } catch (error) {
      console.error('保存搜索历史失败', error)
    }
  },

  onSearchInput(e) {
    const v = (e && e.detail && (e.detail.value !== undefined ? e.detail.value : e.detail)) || ''
    this.setData({ searchValue: String(v) })
  },

  onSearch() {
    const keyword = this.data.searchValue.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入搜索关键词', icon: 'none' })
      return
    }
    this.performSearch(keyword)
  },

  onClear() {
    this.setData({ searchValue: '', hasSearched: false, displayResults: [] })
  },

  async performSearch(keyword) {
    this.setData({ isSearching: true, hasSearched: true })
    this.saveSearchHistory(keyword)
    try {
      const [productsRes, scenicRes, foodsRes, heritageRes, knowledgeRes] = await Promise.all([
        DataService.getProducts({ pageSize: 80 }).catch(() => ({ data: [] })),
        DataService.getScenic({ pageSize: 80 }).catch(() => ({ data: [] })),
        DataService.getFoods({ pageSize: 80 }).catch(() => ({ data: [] })),
        DataService.getHeritage({ pageSize: 80 }).catch(() => ({ data: [] })),
        DataService.getKnowledge({ pageSize: 120 }).catch(() => ({ data: [] }))
      ])

      const products = (productsRes.data || []).filter(x => includesKeyword(x, keyword)).map(item => ({
        ...item,
        id: item.id || item._id,
        img: item.img || item.image || item.cover || '',
        desc: item.description || item.desc || ''
      }))

      const scenic = (scenicRes.data || []).filter(x => includesKeyword(x, keyword)).map(item => ({
        ...item,
        id: item.legacyId || item.id || item._id,
        img: item.img || item.image || item.cover || '',
        desc: item.desc || item.description || item.intro || ''
      }))

      const foods = (foodsRes.data || []).filter(x => includesKeyword(x, keyword)).map(item => ({
        ...item,
        id: item.id || item._id,
        img: item.img || item.image || item.cover || '',
        desc: item.description || item.desc || ''
      }))

      const heritage = (heritageRes.data || []).filter(x => includesKeyword(x, keyword)).map(item => ({
        ...item,
        id: item.id || item._id,
        img: item.img || item.image || item.cover || '',
        desc: item.description || item.desc || ''
      }))

      const remoteKnowledge = (knowledgeRes.data || []).map(item => ({
        ...item,
        id: item.id || item._id,
        name: item.name || item.title,
        desc: item.desc || item.description || '',
        img: item.img || item.image || item.cover || '',
        link: item.link || `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${item.id || item._id}`
      }))

      const localKnowledge = this.getCultureKnowledgeList()
      const mergedKnowledge = [...remoteKnowledge, ...localKnowledge]
      const seen = {}
      const knowledge = mergedKnowledge.filter(item => {
        const key = String(item.id || item.name || '')
        if (!key || seen[key]) return false
        seen[key] = true
        return includesKeyword(item, keyword)
      })

      const results = { products, scenic, foods, heritage, knowledge }
      this.setData({ searchResults: results, isSearching: false })
      this.updateDisplayResults()
      this.convertCloudImages()
    } catch (e) {
      console.error('全局搜索失败', e)
      this.setData({ isSearching: false })
      wx.showToast({ title: '搜索失败，请稍后重试', icon: 'none' })
    }
  },

  convertCloudImages() {
    const { searchResults } = this.data
    const allResults = [
      ...(searchResults.products || []),
      ...(searchResults.scenic || []),
      ...(searchResults.foods || []),
      ...(searchResults.heritage || []),
      ...(searchResults.knowledge || [])
    ]
    const cloudPaths = allResults.map(item => item.img).filter(p => p && p.indexOf('cloud://') === 0)
    if (!cloudPaths.length) return

    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const urlMap = {}
        ;(res.fileList || []).forEach(file => {
          if (file.status === 0 && file.tempFileURL) urlMap[file.fileID] = file.tempFileURL
        })

        const patch = {}
        ;['products', 'scenic', 'foods', 'heritage', 'knowledge'].forEach((k) => {
          patch[`searchResults.${k}`] = (searchResults[k] || []).map(item => ({ ...item, img: urlMap[item.img] || item.img }))
        })

        this.setData(patch)
        this.updateDisplayResults()
      }
    })
  },

  onTabChange(e) {
    this.setData({ activeTab: e.detail.index })
    this.updateDisplayResults()
  },

  updateDisplayResults() {
    const { activeTab, searchResults } = this.data
    let displayResults = []
    switch (activeTab) {
      case 0:
        displayResults = [
          ...(searchResults.products || []).map(item => ({ ...item, type: 'product', typeLabel: '农产品' })),
          ...(searchResults.scenic || []).map(item => ({ ...item, type: 'scenic', typeLabel: '景点' })),
          ...(searchResults.foods || []).map(item => ({ ...item, type: 'food', typeLabel: '美食' })),
          ...(searchResults.heritage || []).map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' })),
          ...(searchResults.knowledge || []).map(item => ({ ...item, type: 'knowledge', typeLabel: '知识库' }))
        ]
        break
      case 1:
        displayResults = (searchResults.products || []).map(item => ({ ...item, type: 'product', typeLabel: '农产品' }))
        break
      case 2:
        displayResults = (searchResults.scenic || []).map(item => ({ ...item, type: 'scenic', typeLabel: '景点' }))
        break
      case 3:
        displayResults = (searchResults.foods || []).map(item => ({ ...item, type: 'food', typeLabel: '美食' }))
        break
      case 4:
        displayResults = (searchResults.heritage || []).map(item => ({ ...item, type: 'heritage', typeLabel: '非遗' }))
        break
      case 5:
        displayResults = (searchResults.knowledge || []).map(item => ({ ...item, type: 'knowledge', typeLabel: '知识库' }))
        break
    }
    this.setData({ displayResults })
  },

  getCultureKnowledgeList() {
    return [
      { id: 'custom1', name: '龙舟竞渡', desc: '南溪赛龙舟有近300年历史...', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png', readCount: 2100, likeCount: 180, link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom1&category=custom' },
      { id: 'custom2', name: '英歌舞', desc: '普宁英歌是国家级非物质文化遗产...', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png', readCount: 2300, likeCount: 195, link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=custom2&category=custom' },
      { id: 'ht4', name: '张氏家庙', desc: '粤东地区最大祠堂之一...', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png', readCount: 1568, likeCount: 125, link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=ht4&category=heritage' },
      { id: 'cb1', name: '杨石魂', desc: '潮汕革命的旗帜...', img: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png', readCount: 1456, likeCount: 112, link: '/pages/culture-knowledge-detail/culture-knowledge-detail?id=cb1&category=celebrity' }
    ]
  },

  clickHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

  clickHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ searchValue: keyword })
    this.performSearch(keyword)
  },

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

  goToDetail(e) {
    const { type, id, link } = e.currentTarget.dataset
    let url = ''
    switch (type) {
      case 'product':
        url = `/pages/product-detail/product-detail?id=${id}`
        break
      case 'scenic':
      case 'food':
        url = `/pages/spot-detail/spot-detail?id=${id}`
        break
      case 'heritage':
        url = `/pages/heritage/heritage?id=${id}`
        break
      case 'knowledge':
        url = link
        break
    }
    if (url) wx.navigateTo({ url })
  }
})
