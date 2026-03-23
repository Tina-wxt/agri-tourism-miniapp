// pages/trip/trip.js
const app = getApp()
const db = wx.cloud.database()

Page({
  data: {
    loading: true,
    currentTrip: null,
    activeDayIndex: 0,
    currentItemIndex: -1,
    dragging: false,
    dragFromIndex: -1,
    dragToIndex: -1,
    showAIChat: false,
    aiInput: '',
    aiMessages: [],
    aiLoading: false,
    expandedIndex: -1,
    inputMode: 'text',
    isRecording: false,
    showAddSpot: false,
    spotList: [],
    filteredSpots: [],
    spotSearchKey: '',
    selectedSpotIds: {},
    selectedSpotCount: 0,
    spotPickLoading: false
  },

  onLoad() { this.loadCurrentTrip() },

  onShow() {
    this.loadCurrentTrip()
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
  },

  async loadCurrentTrip() {
    this.setData({ loading: true })
    try {
      const res = await db.collection('trips').where({ status: 'active' }).orderBy('createdAt', 'desc').limit(1).get()
      const currentTrip = res.data && res.data.length > 0 ? res.data[0] : null
      const currentItemIndex = currentTrip ? this.detectCurrentItem(currentTrip) : -1
      this.setData({ currentTrip, loading: false, activeDayIndex: 0, currentItemIndex })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '行程加载失败', icon: 'none' })
    }
  },

  detectCurrentItem(trip) {
    if (!trip || !trip.days) return -1
    const hour = new Date().getHours()
    const day = trip.days[0]
    if (!day || !day.items) return 0
    let m = 0
    day.items.forEach((item, i) => {
      if (item.time && parseInt(item.time.split(':')[0], 10) <= hour) m = i
    })
    return m
  },

  goToGuide() { wx.switchTab({ url: '/pages/guide/guide' }) },

  switchDay(e) {
    const i = Number(e.currentTarget.dataset.index)
    if (!Number.isNaN(i)) this.setData({ activeDayIndex: i, expandedIndex: -1 })
  },

  toggleItem(e) {
    const i = Number(e.currentTarget.dataset.index)
    this.setData({ expandedIndex: this.data.expandedIndex === i ? -1 : i })
  },

  openItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    if (item.type === 'spot' && item.refId) { wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${item.refId}` }); return }
    if (item.type === 'activity' && item.refId) { wx.navigateTo({ url: `/pages/activity-detail/activity-detail?id=${item.refId}` }); return }
    if (item.type === 'product' && item.refId) { wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${item.refId}` }); return }
    wx.showToast({ title: '详情完善中', icon: 'none' })
  },

  openNavigation(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.latitude || !item.longitude) { wx.showToast({ title: '暂无定位信息', icon: 'none' }); return }
    wx.openLocation({ latitude: item.latitude, longitude: item.longitude, name: item.name || '目的地', address: item.address || '' })
  },

  reserveItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    if (item.type === 'spot' && item.refId) { wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${item.refId}` }); return }
    wx.navigateTo({ url: `/pages/order-confirm/order-confirm?type=experience&name=${encodeURIComponent(item.name || '')}` })
  },

  onDragStart(e) {
    const i = Number(e.currentTarget.dataset.index)
    this._dragFromIndex = i
    this._dragStartY = e.touches[0].clientY
    this.setData({ dragging: true, dragFromIndex: i, dragToIndex: i, expandedIndex: -1 })
    wx.vibrateShort()
    wx.createSelectorQuery().in(this).selectAll('.item-row').boundingClientRect((rects) => {
      if (rects && rects.length > 0) this._itemRects = rects
    }).exec()
  },

  onDragMove(e) {
    if (!this.data.dragging) return
    const currentY = e.touches[0].clientY
    const rects = this._itemRects
    if (!rects || rects.length === 0) return
    let toIndex = this._dragFromIndex
    for (let i = 0; i < rects.length; i++) {
      if (currentY >= rects[i].top && currentY <= rects[i].bottom) { toIndex = i; break }
    }
    if (toIndex !== this.data.dragToIndex) {
      this._applySwap(this._dragFromIndex, toIndex)
      this._dragFromIndex = toIndex
      this.setData({ dragFromIndex: toIndex, dragToIndex: toIndex })
    }
  },

  onDragEnd() {
    if (!this.data.dragging) return
    this.setData({ dragging: false, dragFromIndex: -1, dragToIndex: -1 })
    this.saveTripOrder(this.data.currentTrip)
    wx.vibrateShort()
  },

  _applySwap(from, to) {
    if (from === to) return
    const { currentTrip, activeDayIndex } = this.data
    if (!currentTrip) return
    const t = JSON.parse(JSON.stringify(currentTrip))
    const items = t.days[activeDayIndex].items
    const item = items.splice(from, 1)[0]
    items.splice(to, 0, item)
    this.setData({ currentTrip: t })
  },

  async saveTripOrder(trip) {
    if (!trip || !trip._id) return
    try { await db.collection('trips').doc(trip._id).update({ data: { days: trip.days } }) }
    catch (e) { console.error('保存行程顺序失败:', e) }
  },

  deleteItem(e) {
    const i = Number(e.currentTarget.dataset.index)
    const { currentTrip, activeDayIndex } = this.data
    wx.showModal({
      title: '删除行程项', content: '确定要删除这个行程项吗？', confirmColor: '#e53e3e',
      success: (res) => {
        if (!res.confirm) return
        const t = JSON.parse(JSON.stringify(currentTrip))
        t.days[activeDayIndex].items.splice(i, 1)
        this.setData({ currentTrip: t, expandedIndex: -1 })
        this.saveTripOrder(t)
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  openAIChat() {
    this.setData({
      showAIChat: true,
      aiMessages: [{ role: 'assistant', content: '你好！我是AI行程助手，可以帮你调整优化行程。\n\n试试说：\n• "把下午景点换轻松一点的"\n• "加一个午餐推荐"\n• "第3项移到最后"' }]
    })
  },

  closeAIChat() { this.setData({ showAIChat: false }) },

  onAIInputChange(e) { this.setData({ aiInput: e.detail.value }) },

  async sendAIMessage() {
    const { aiInput, aiMessages, currentTrip, activeDayIndex } = this.data
    if (!aiInput.trim() || this.data.aiLoading) return
    const userMsg = { role: 'user', content: aiInput.trim() }
    const msgs = [...aiMessages, userMsg]
    this.setData({ aiMessages: msgs, aiInput: '', aiLoading: true })
    try {
      const ctx = currentTrip
        ? `行程《${currentTrip.title || '我的行程'}》Day${activeDayIndex + 1}:\n` +
          (currentTrip.days[activeDayIndex].items || []).map((it, i) => `${i+1}. ${it.time||''} ${it.name}（${it.type||'景点'}）`).join('\n')
        : '暂无行程'
      const res = await wx.cloud.callFunction({
        name: 'aiChat',
        data: { messages: [{ role: 'system', content: `你是旅行行程助手。${ctx}\n如需调整行程，回复末尾输出：[ACTION]:[{"name":"...","time":"...","type":"..."}]` }, ...msgs] }
      })
      const reply = (res.result && res.result.reply) || 'AI暂时无法响应'
      const m = reply.match(/\[ACTION\]:(\[.*?\])/s)
      if (m && currentTrip) {
        try {
          const t = JSON.parse(JSON.stringify(currentTrip))
          t.days[activeDayIndex].items = JSON.parse(m[1])
          this.setData({ currentTrip: t })
          this.saveTripOrder(t)
        } catch (e) {}
      }
      this.setData({ aiMessages: [...msgs, { role: 'assistant', content: reply.replace(/\[ACTION\]:.*$/s, '').trim() }], aiLoading: false })
    } catch (e) {
      this.setData({ aiMessages: [...msgs, { role: 'assistant', content: '抱歉，AI助手暂时无法响应。' }], aiLoading: false })
    }
  },

  addTripItem() { wx.navigateTo({ url: '/pages/guide/guide?type=spot' }) },

  // ========== 删除行程 ==========
  confirmDeleteTrip() {
    const { currentTrip } = this.data
    if (!currentTrip) return
    wx.showModal({
      title: '删除行程',
      content: `确定要删除「${currentTrip.title || '当前行程'}」吗？删除后不可恢复。`,
      confirmColor: '#E53E3E',
      confirmText: '删除',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await db.collection('trips').doc(currentTrip._id).remove()
          this.setData({ currentTrip: null, activeDayIndex: 0 })
          wx.showToast({ title: '行程已删除', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    })
  },

  // ========== 添加景点弹窗 ==========
  async openAddSpot() {
    this.setData({ showAddSpot: true, selectedSpotIds: {}, selectedSpotCount: 0, spotSearchKey: '', spotPickLoading: true })
    try {
      const res = await db.collection('spots').limit(50).get()
      const spots = (res.data || []).map(s => ({ id: s._id, name: s.name, category: s.category || s.type || '景点', cover: s.cover || s.image || '' }))
      this.setData({ spotList: spots, filteredSpots: spots, spotPickLoading: false })
    } catch (e) {
      this.setData({ spotPickLoading: false })
      wx.showToast({ title: '加载景点失败', icon: 'none' })
    }
  },

  closeAddSpot() { this.setData({ showAddSpot: false }) },

  onSpotSearchInput(e) {
    const key = e.detail.value.trim().toLowerCase()
    this.setData({
      spotSearchKey: e.detail.value,
      filteredSpots: key ? this.data.spotList.filter(s => s.name.toLowerCase().includes(key)) : this.data.spotList
    })
  },

  toggleSpotSelect(e) {
    const { id, item } = e.currentTarget.dataset
    const ids = { ...this.data.selectedSpotIds }
    if (ids[id]) {
      delete ids[id]
    } else {
      ids[id] = item
    }
    this.setData({ selectedSpotIds: ids, selectedSpotCount: Object.keys(ids).length })
  },

  async confirmAddSpots() {
    const { selectedSpotIds, currentTrip, activeDayIndex } = this.data
    if (!Object.keys(selectedSpotIds).length) return
    this.setData({ showAddSpot: false })
    const selected = Object.values(selectedSpotIds)
    wx.showLoading({ title: 'AI规划中...' })
    try {
      const existItems = currentTrip ? (currentTrip.days[activeDayIndex].items || []) : []
      const newItems = selected.map(s => ({ name: s.name, type: s.category === '餐饮' ? 'food' : s.category === '住宿' ? 'hotel' : 'spot', time: '', description: '', refId: s.id }))
      const allItems = [...existItems, ...newItems]
      const ctx = `当前行程Day${activeDayIndex + 1}已有：${existItems.map(i => i.name).join('、')}。\n新增：${selected.map(s => s.name).join('、')}。\n请合理安排时间顺序，输出JSON数组：[{"name":"...","time":"HH:MM","type":"spot/food/hotel/activity","description":"简短描述"}]`
      const res = await wx.cloud.callFunction({
        name: 'aiChat',
        data: { messages: [{ role: 'system', content: '你是行程规划助手，只输出JSON数组，不要其他文字。' }, { role: 'user', content: ctx }] }
      })
      wx.hideLoading()
      const reply = res.result && res.result.reply ? res.result.reply : ''
      const m = reply.match(/\[.*\]/s)
      let items = allItems
      if (m) {
        try { items = JSON.parse(m[0]) } catch (pe) {}
      }
      const t = JSON.parse(JSON.stringify(currentTrip))
      t.days[activeDayIndex].items = items
      this.setData({ currentTrip: t })
      this.saveTripOrder(t)
      wx.showToast({ title: 'AI已重新规划', icon: 'success' })
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: 'AI规划失败', icon: 'none' })
    }
  },

  noop() {},

  toggleInputMode() {
    this.setData({ inputMode: this.data.inputMode === 'text' ? 'voice' : 'text' })
  },

  onVoiceStart() {
    const rm = wx.getRecorderManager()
    rm.start({ duration: 60000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 96000, format: 'mp3' })
    this.recorderManager = rm
    this.setData({ isRecording: true })
    wx.vibrateShort()
  },

  onVoiceEnd() {
    if (!this.data.isRecording) return
    this.setData({ isRecording: false })
    const rm = this.recorderManager
    if (!rm) return
    rm.stop()
    rm.onStop((res) => {
      if (!res.tempFilePath) return
      wx.showLoading({ title: '识别中...' })
      wx.cloud.callFunction({ name: 'speechToText', data: { filePath: res.tempFilePath } })
        .then(r => {
          wx.hideLoading()
          const text = r.result && r.result.text ? r.result.text : ''
          if (text) { this.setData({ aiInput: text, inputMode: 'text' }); this.sendAIMessage() }
          else wx.showToast({ title: '未识别到内容', icon: 'none' })
        }).catch(() => { wx.hideLoading(); wx.showToast({ title: '语音识别失败', icon: 'none' }) })
    })
  },

  onVoiceCancel() {
    if (!this.data.isRecording) return
    this.setData({ isRecording: false })
    if (this.recorderManager) this.recorderManager.stop()
    wx.showToast({ title: '已取消', icon: 'none' })
  }
})
