// pages/trip/trip.js
const app = getApp()
const db = wx.cloud.database()

Page({
  data: {
    loading: true,
    tripList: [],
    currentTripId: '',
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
    spotPickLoading: false,
    showPlanConfirm: false,
    planStep: 'select',
    selectedPlanPoolIds: {},
    selectedPlanPoolCount: 0,
    planDraft: [],
    planGenerating: false,
    planConflicts: [],
    poolCollapsed: false,
    poolFilter: 'all', // all | plan | manual
    filteredPoolItems: [],
    tripMapCenter: { latitude: 23.299, longitude: 116.159 },
    tripMarkers: [],
    tripPolyline: []
  },

  onLoad() { this.loadCurrentTrip() },

  onShow() {
    this.loadCurrentTrip()
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
  },

  isExtraItem(item = {}) {
    const name = String(item.name || '')
    const desc = String(item.description || '')
    const combined = `${name} ${desc}`
    return /打卡点|推荐特产|特产|购物建议|温馨提示|注意事项/.test(combined)
  },

  splitDayItems(day = {}) {
    const list = Array.isArray(day.items) ? day.items : []
    const items = []
    const extraItems = []
    list.forEach((it) => {
      if (this.isExtraItem(it)) extraItems.push(it)
      else items.push(it)
    })
    return { items, extraItems }
  },

  ensureTripShape(trip) {
    if (!trip) return null
    const t = JSON.parse(JSON.stringify(trip))
    if (!Array.isArray(t.days)) t.days = []
    t.days = t.days.map((day, idx) => {
      const split = this.splitDayItems(day || {})
      return {
        day: day && day.day ? day.day : idx + 1,
        title: day && day.title ? day.title : '',
        items: split.items,
        extraItems: Array.isArray(day.extraItems) ? day.extraItems : split.extraItems
      }
    })
    if (!Array.isArray(t.poolItems)) t.poolItems = []
    return t
  },

  async loadCurrentTrip() {
    this.setData({ loading: !this.data.currentTrip })
    try {
      const pendingKey = 'tripPendingPool'
      const pendingPool = wx.getStorageSync(pendingKey) || []
      const planPoolFromDb = await this.loadPlanPoolFromDb()

      const res = await db.collection('trips').where({ status: db.command.in(['active', 'draft']) }).orderBy('createdAt', 'desc').limit(20).get()
      let list = (res.data || []).map(t => this.ensureTripShape(t))
      list.sort((a, b) => {
        const pa = a.status === 'active' ? 0 : 1
        const pb = b.status === 'active' ? 0 : 1
        if (pa !== pb) return pa - pb
        const ta = new Date(a.updatedAt || a.createdAt || 0).getTime()
        const tb = new Date(b.updatedAt || b.createdAt || 0).getTime()
        return tb - ta
      })

      if (list.length === 0 && pendingPool.length > 0) {
        const createRes = await db.collection('trips').add({
          data: {
            title: '我的行程',
            source: 'manual',
            status: 'active',
            createdAt: new Date(),
            updatedAt: new Date(),
            days: [{ day: 1, title: 'Day 1', items: [] }],
            poolItems: pendingPool
          }
        })
        list = [this.ensureTripShape({
          _id: createRes._id,
          title: '我的行程',
          source: 'manual',
          status: 'active',
          days: [{ day: 1, title: 'Day 1', items: [] }],
          poolItems: pendingPool
        })]
        wx.removeStorageSync(pendingKey)
      }

      if (list.length > 0) {
        const first = list[0]
        const basePool = Array.isArray(first.poolItems) ? first.poolItems : []
        const existingRef = new Set(basePool.map(it => it.refId))

        const appendPending = pendingPool.filter(it => !existingRef.has(it.refId))
        const appendPlan = planPoolFromDb.filter(it => !existingRef.has(it.refId) && !appendPending.find(p => p.refId === it.refId))
        const append = [...appendPending, ...appendPlan]

        if (append.length > 0) {
          const merged = [...basePool, ...append].sort((a, b) => {
            const ta = new Date(a.createdAt || 0).getTime()
            const tb = new Date(b.createdAt || 0).getTime()
            return tb - ta
          })
          await db.collection('trips').doc(first._id).update({ data: { poolItems: merged, updatedAt: new Date() } })
          first.poolItems = merged
        }

        if (pendingPool.length > 0) {
          wx.removeStorageSync(pendingKey)
        }
      }

      const currentTripId = this.data.currentTripId || (list[0] && list[0]._id) || ''
      const currentTrip = list.find(t => t._id === currentTripId) || list[0] || null
      const finalTripId = currentTrip ? currentTrip._id : ''
      const currentItemIndex = currentTrip ? this.detectCurrentItem(currentTrip) : -1
      this.setData({ tripList: list, currentTripId: finalTripId, currentTrip, loading: false, activeDayIndex: 0, currentItemIndex }, () => {
        this.updateTripMap(currentTrip, 0)
        this.applyPoolFilter()
      })
      getApp().globalData.currentTripId = finalTripId
      if (finalTripId) {
        wx.setStorageSync('currentTripId', finalTripId)
      } else {
        wx.removeStorageSync('currentTripId')
      }
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '行程加载失败', icon: 'none' })
    }
  },

  async loadPlanPoolFromDb() {
    try {
      const res = await db.collection('trip_plans')
        .where({ status: db.command.in(['active', 'planned']) })
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get()

      return (res.data || []).map((p, i) => ({
        id: `plan_${p._id}`,
        refId: String(p.spotRefId || p.spotId || p._id),
        name: p.name || '未命名景点',
        type: 'spot',
        town: p.town || '',
        description: p.intro || '',
        latitude: p.latitude,
        longitude: p.longitude,
        address: p.address || '',
        source: 'trip_plans',
        status: 'pool',
        createdAt: p.createdAt || new Date(),
        _planId: p._id,
        _sort: i,
        _sourceLabel: '计划'
      }))
    } catch (e) {
      console.error('加载trip_plans失败:', e)
      return []
    }
  },

  switchTrip(e) {
    const id = e.currentTarget.dataset.id
    const list = this.data.tripList || []
    const trip = list.find(t => t._id === id)
    if (!trip) return
    const currentItemIndex = this.detectCurrentItem(trip)
    this.setData({ currentTripId: id, currentTrip: trip, activeDayIndex: 0, expandedIndex: -1, currentItemIndex }, () => {
      this.updateTripMap(trip, 0)
    })
    getApp().globalData.currentTripId = id
    wx.setStorageSync('currentTripId', id)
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

  updateTripMap(trip = this.data.currentTrip, dayIndex = this.data.activeDayIndex) {
    if (!trip) {
      this.setData({ tripMarkers: [], tripPolyline: [] })
      return
    }

    const day = (trip.days && trip.days[dayIndex]) || { items: [] }
    const items = Array.isArray(day.items) ? day.items : []

    const startLoc = trip.meta && trip.meta.departLocation
    const markers = []
    const polylinePoints = []

    if (startLoc && startLoc.latitude && startLoc.longitude) {
      markers.push({
        id: 0,
        latitude: Number(startLoc.latitude),
        longitude: Number(startLoc.longitude),
        width: 28,
        height: 28,
        callout: {
          content: '起点：' + ((trip.meta && trip.meta.depart) || '出发地'),
          color: '#ffffff',
          bgColor: '#2563EB',
          borderRadius: 8,
          padding: 6,
          display: 'ALWAYS'
        }
      })
      polylinePoints.push({ latitude: Number(startLoc.latitude), longitude: Number(startLoc.longitude) })
    }

    items.forEach((item, idx) => {
      if (!item || !item.latitude || !item.longitude) return
      const lat = Number(item.latitude)
      const lng = Number(item.longitude)
      markers.push({
        id: idx + 1,
        latitude: lat,
        longitude: lng,
        width: 24,
        height: 24,
        callout: {
          content: `${idx + 1}. ${item.name || '行程点'}`,
          color: '#111827',
          bgColor: '#ffffff',
          borderRadius: 8,
          padding: 6,
          display: 'BYCLICK'
        }
      })
      polylinePoints.push({ latitude: lat, longitude: lng })
    })

    let center = this.data.tripMapCenter
    if (markers.length > 0) {
      center = { latitude: markers[0].latitude, longitude: markers[0].longitude }
    }

    const polyline = polylinePoints.length >= 2 ? [{ points: polylinePoints, color: '#2563EB', width: 4, dottedLine: false }] : []

    this.setData({
      tripMarkers: markers,
      tripPolyline: polyline,
      tripMapCenter: center
    })
  },

  goToGuide() {
    app.globalData.navigationParams = { type: 'spot' }
    wx.switchTab({ url: '/pages/guide/guide' })
  },

  switchDay(e) {
    const i = Number(e.currentTarget.dataset.index)
    if (!Number.isNaN(i)) this.setData({ activeDayIndex: i, expandedIndex: -1 }, () => {
      this.updateTripMap(this.data.currentTrip, i)
    })
  },

  togglePoolCollapsed() {
    this.setData({ poolCollapsed: !this.data.poolCollapsed })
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
    this.saveTrip(this.data.currentTrip)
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

  async saveTrip(trip) {
    if (!trip || !trip._id) return
    try {
      await db.collection('trips').doc(trip._id).update({ data: { days: trip.days, poolItems: trip.poolItems || [] } })
    } catch (e) {
      console.error('保存行程失败:', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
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
        this.saveTrip(t)
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  async deletePoolItem(e) {
    const id = e.currentTarget.dataset.id
    const { currentTrip } = this.data
    if (!currentTrip || !id) return
    const t = JSON.parse(JSON.stringify(currentTrip))
    const target = (t.poolItems || []).find(it => it.id === id)
    t.poolItems = (t.poolItems || []).filter(it => it.id !== id)
    this.setData({ currentTrip: t })
    await this.saveTrip(t)

    // 同步移除 trip_plans 里的活跃项
    if (target && target._planId) {
      try {
        await db.collection('trip_plans').doc(target._planId).update({
          data: { status: 'cancelled', updatedAt: new Date() }
        })
      } catch (e) {
        console.error('同步移除trip_plans失败:', e)
      }
    }

    wx.showToast({ title: '已从候选池移除', icon: 'none' })
  },

  movePoolItemToPlan(e) {
    const id = e.currentTarget.dataset.id
    const { currentTrip, activeDayIndex } = this.data
    if (!currentTrip || !id) return
    const t = JSON.parse(JSON.stringify(currentTrip))
    const pool = t.poolItems || []
    const idx = pool.findIndex(it => it.id === id)
    if (idx < 0) return
    const target = pool[idx]
    const planItem = {
      id: target.id,
      refId: target.refId || '',
      name: target.name || '未命名景点',
      type: target.type || 'spot',
      time: '',
      description: target.description || '',
      source: 'manual',
      status: 'planned'
    }
    if (!t.days[activeDayIndex]) {
      t.days[activeDayIndex] = { day: activeDayIndex + 1, title: '', items: [] }
    }
    t.days[activeDayIndex].items = t.days[activeDayIndex].items || []
    t.days[activeDayIndex].items.push(planItem)
    t.poolItems.splice(idx, 1)

    this.setData({ currentTrip: t })
    this.saveTrip(t)
    wx.showToast({ title: '已加入今日行程', icon: 'success' })
  },

  openAIChat() {
    if (!this.data.currentTrip) {
      wx.showToast({ title: '请先添加行程', icon: 'none' })
      return
    }
    this.setData({
      showAIChat: true,
      aiMessages: [{ role: 'assistant', content: `你好！我是AI攻略助手，可以帮你优化后续行程。\n\n试试说：\n• "把下午景点换轻松一点的"\n• "加一个午餐推荐"\n• "第3项移到最后"` }]
    })
  },

  closeAIChat() {
    this.setData({
      showAIChat: false,
      aiLoading: false,
      isRecording: false,
      aiInput: '',
      aiMessages: [],
      inputMode: 'text'
    })
  },

  openPlanConfirm() {
    const { currentTrip } = this.data
    if (!currentTrip || !currentTrip.poolItems || currentTrip.poolItems.length === 0) {
      wx.showToast({ title: '请先添加待选计划', icon: 'none' })
      return
    }
    this.setData({
      showPlanConfirm: true,
      planStep: 'select',
      selectedPlanPoolIds: {},
      selectedPlanPoolCount: 0,
      planDraft: [],
      planConflicts: []
    })
  },

  closePlanConfirm() {
    this.setData({
      showPlanConfirm: false,
      planStep: 'select',
      selectedPlanPoolIds: {},
      selectedPlanPoolCount: 0,
      planDraft: [],
      planGenerating: false,
      planConflicts: []
    })
  },

  togglePlanPoolSelect(e) {
    const id = e.currentTarget.dataset.id
    const item = e.currentTarget.dataset.item
    const ids = { ...this.data.selectedPlanPoolIds }
    if (ids[id]) delete ids[id]
    else ids[id] = item
    this.setData({ selectedPlanPoolIds: ids, selectedPlanPoolCount: Object.keys(ids).length })
  },

  parseTimeToMinutes(time) {
    if (!time || typeof time !== 'string' || !time.includes(':')) return null
    const [h, m] = time.split(':').map(n => Number(n))
    if (Number.isNaN(h) || Number.isNaN(m)) return null
    return h * 60 + m
  },

  detectPlanConflicts(draft = []) {
    const conflicts = []
    let prevTime = null
    const timeMap = {}
    draft.forEach((it, idx) => {
      const t = this.parseTimeToMinutes(it.time)
      if (t === null) {
        conflicts.push({ type: 'missing_time', index: idx, message: `第${idx + 1}项未设置时间` })
        return
      }
      if (timeMap[t] !== undefined) {
        conflicts.push({ type: 'duplicate_time', index: idx, message: `第${idx + 1}项与第${timeMap[t] + 1}项时间重复` })
      } else {
        timeMap[t] = idx
      }
      if (prevTime !== null && t < prevTime) {
        conflicts.push({ type: 'time_reverse', index: idx, message: `第${idx + 1}项时间早于前一项` })
      }
      prevTime = t
    })
    return conflicts
  },

  oneClickFixDraftConflicts() {
    const draft = [...(this.data.planDraft || [])]
    if (!draft.length) return
    let start = 9 * 60
    draft.sort((a, b) => {
      const ta = this.parseTimeToMinutes(a.time)
      const tb = this.parseTimeToMinutes(b.time)
      if (ta === null && tb === null) return 0
      if (ta === null) return 1
      if (tb === null) return -1
      return ta - tb
    })
    const fixed = draft.map((it, idx) => {
      const minutes = start + idx * 90
      const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
      const mm = String(minutes % 60).padStart(2, '0')
      return { ...it, time: `${hh}:${mm}` }
    })
    const conflicts = this.detectPlanConflicts(fixed)
    this.setData({ planDraft: fixed, planConflicts: conflicts })
    wx.showToast({ title: conflicts.length ? '已部分修复' : '已自动修复', icon: 'success' })
  },

  goToAiCustomizePage() {
    if (!this.data.selectedPlanPoolCount) {
      wx.showToast({ title: '请先选择至少1个', icon: 'none' })
      return
    }

    const selected = Object.values(this.data.selectedPlanPoolIds || {})
    app.globalData.tripPlanSelectedPool = selected

    this.closePlanConfirm()

    wx.navigateTo({
      url: '/pages/tour-planner/tour-planner?mode=customize&from=trip',
      fail: () => {
        wx.redirectTo({
          url: '/pages/tour-planner/tour-planner?mode=customize&from=trip',
          fail: () => {
            wx.showToast({ title: '跳转失败，请重试', icon: 'none' })
          }
        })
      }
    })
  },

  goToAiCustomizePageDirect() {
    wx.navigateTo({
      url: '/pages/tour-planner/tour-planner?mode=customize&from=trip',
      fail: () => {
        wx.redirectTo({
          url: '/pages/tour-planner/tour-planner?mode=customize&from=trip',
          fail: () => wx.showToast({ title: '跳转失败，请重试', icon: 'none' })
        })
      }
    })
  },

  startAIAdjust() {
    const trip = this.data.currentTrip
    if (!trip || !trip._id) {
      wx.showToast({ title: '请先新建AI攻略', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/tour-planner/tour-planner?mode=adjust&from=trip&tripId=${trip._id}`,
      fail: () => {
        wx.redirectTo({
          url: `/pages/tour-planner/tour-planner?mode=adjust&from=trip&tripId=${trip._id}`,
          fail: () => wx.showToast({ title: '跳转失败，请重试', icon: 'none' })
        })
      }
    })
  },

  async generatePlanDraft() {
    const { selectedPlanPoolIds, currentTrip, activeDayIndex, currentItemIndex } = this.data
    const selected = Object.values(selectedPlanPoolIds || {})
    if (!selected.length || !currentTrip) {
      wx.showToast({ title: '请选择要定制的项目', icon: 'none' })
      return
    }

    this.setData({ planGenerating: true })
    wx.showLoading({ title: 'AI定制中...' })
    try {
      const dayItems = (currentTrip.days[activeDayIndex] && currentTrip.days[activeDayIndex].items) || []
      const lockedCount = Math.max(0, currentItemIndex + 1)
      const lockedItems = dayItems.slice(0, lockedCount)
      const selectedText = selected.map((s, i) => `${i + 1}. ${s.name}（${s.type || 'spot'}）`).join('\n')
      const lockedText = lockedItems.length
        ? lockedItems.map((s, i) => `${i + 1}. ${s.time || ''} ${s.name}`).join('\n')
        : '无'

      const prompt = `当前Day${activeDayIndex + 1}已锁定行程（不可改动）：\n${lockedText}\n\n待选计划中本次选中：\n${selectedText}\n\n要求：仅生成后续项草案，不覆盖已锁定项。输出JSON数组，字段包含name,time,type,description,refId。仅输出JSON数组。`
      const res = await wx.cloud.callFunction({
        name: 'aiChat',
        data: { messages: [{ role: 'system', content: '你是行程规划助手。必须保留已锁定安排，仅规划后续项。' }, { role: 'user', content: prompt }] }
      })

      const reply = (res.result && res.result.reply) || ''
      const match = reply.match(/\[[\s\S]*\]/)
      let draft = []
      if (match) {
        try { draft = JSON.parse(match[0]) } catch (e) {}
      }

      if (!Array.isArray(draft) || draft.length === 0) {
        draft = selected.map((s) => ({
          name: s.name,
          time: '',
          type: s.type || 'spot',
          description: s.description || '待安排',
          refId: s.refId || s.id,
          sourcePoolId: s.id,
          status: 'planned'
        }))
      } else {
        draft = draft.map((d, i) => {
          const fallback = selected.find(s => (d.refId && (s.refId === d.refId || s.id === d.refId)) || s.name === d.name) || selected[i] || {}
          return {
            name: d.name || fallback.name || '未命名行程',
            time: d.time || '',
            type: d.type || fallback.type || 'spot',
            description: d.description || fallback.description || '',
            refId: d.refId || fallback.refId || fallback.id || '',
            sourcePoolId: fallback.id || '',
            status: 'planned'
          }
        })
      }

      const planConflicts = this.detectPlanConflicts(draft)
      this.setData({ planDraft: draft, planConflicts, planStep: 'preview', planGenerating: false })
      wx.hideLoading()
    } catch (e) {
      this.setData({ planGenerating: false })
      wx.hideLoading()
      wx.showToast({ title: 'AI定制失败', icon: 'none' })
    }
  },

  async confirmPlanDraft() {
    const { currentTrip, activeDayIndex, selectedPlanPoolIds } = this.data
    if (!currentTrip || !Array.isArray(this.data.planDraft) || !this.data.planDraft.length) return

    let draft = [...this.data.planDraft]
    let conflicts = this.detectPlanConflicts(draft)
    if (conflicts.length > 0) {
      this.oneClickFixDraftConflicts()
      draft = [...this.data.planDraft]
      conflicts = this.detectPlanConflicts(draft)
      if (conflicts.length > 0) {
        wx.showToast({ title: '仍有冲突，请先调整草案', icon: 'none' })
        return
      }
    }

    const selected = Object.values(selectedPlanPoolIds || {})
    const selectedIds = new Set(selected.map(s => s.id))
    const t = JSON.parse(JSON.stringify(currentTrip))

    if (!t.days[activeDayIndex]) t.days[activeDayIndex] = { day: activeDayIndex + 1, title: '', items: [] }
    t.days[activeDayIndex].items = [...(t.days[activeDayIndex].items || []), ...draft]
    t.poolItems = (t.poolItems || []).filter(it => !selectedIds.has(it.id))

    this.setData({ currentTrip: t })
    await this.saveTrip(t)
    this.closePlanConfirm()
    wx.showToast({ title: '已确认并加入行程', icon: 'success' })
  },

  backToPlanSelect() {
    this.setData({ planStep: 'select', planDraft: [], planConflicts: [] })
  },

  removeDraftItem(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (Number.isNaN(index)) return
    const draft = [...(this.data.planDraft || [])]
    draft.splice(index, 1)
    this.setData({ planDraft: draft, planConflicts: this.detectPlanConflicts(draft) })
  },

  moveDraftItemUp(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (Number.isNaN(index) || index <= 0) return
    const draft = [...(this.data.planDraft || [])]
    const tmp = draft[index - 1]
    draft[index - 1] = draft[index]
    draft[index] = tmp
    this.setData({ planDraft: draft, planConflicts: this.detectPlanConflicts(draft) })
  },

  moveDraftItemDown(e) {
    const index = Number(e.currentTarget.dataset.index)
    const draft = [...(this.data.planDraft || [])]
    if (Number.isNaN(index) || index < 0 || index >= draft.length - 1) return
    const tmp = draft[index + 1]
    draft[index + 1] = draft[index]
    draft[index] = tmp
    this.setData({ planDraft: draft, planConflicts: this.detectPlanConflicts(draft) })
  },

  onAIInputChange(e) { this.setData({ aiInput: e.detail.value }) },

  async sendAIMessage() {
    const { aiInput, aiMessages, currentTrip, activeDayIndex } = this.data
    if (!aiInput.trim() || this.data.aiLoading || !currentTrip) return
    const userMsg = { role: 'user', content: aiInput.trim() }
    const msgs = [...aiMessages, userMsg]
    this.setData({ aiMessages: msgs, aiInput: '', aiLoading: true })
    try {
      const dayItems = (currentTrip.days[activeDayIndex] && currentTrip.days[activeDayIndex].items) || []
      const ctx = `行程《${currentTrip.title || '我的行程'}》Day${activeDayIndex + 1}:
` +
        dayItems.map((it, i) => `${i + 1}. ${it.time || ''} ${it.name}（${it.type || '景点'}）`).join('\n')
      const rule = '仅优化后续未完成项，不修改已完成项；如需调整行程，回复末尾输出：[ACTION]:[{"name":"...","time":"...","type":"..."}]'
      const res = await wx.cloud.callFunction({
        name: 'aiChat',
        data: { messages: [{ role: 'system', content: `你是旅行行程助手。${ctx}\n${rule}` }, ...msgs] }
      })
      const reply = (res.result && res.result.reply) || 'AI暂时无法响应'
      const m = reply.match(/\[ACTION\]:(\[.*?\])/s)
      if (m && currentTrip) {
        try {
          const t = JSON.parse(JSON.stringify(currentTrip))
          t.days[activeDayIndex].items = JSON.parse(m[1])
          this.setData({ currentTrip: t })
          this.saveTrip(t)
        } catch (e) {}
      }
      this.setData({ aiMessages: [...msgs, { role: 'assistant', content: reply.replace(/\[ACTION\]:.*$/s, '').trim() }], aiLoading: false })
    } catch (e) {
      this.setData({ aiMessages: [...msgs, { role: 'assistant', content: '抱歉，AI助手暂时无法响应。' }], aiLoading: false })
    }
  },

  addTripItem() { wx.navigateTo({ url: '/pages/guide/guide?type=spot' }) },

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

  async openAddSpot() {
    this.setData({ showAddSpot: true, selectedSpotIds: {}, selectedSpotCount: 0, spotSearchKey: '', spotPickLoading: true })
    try {
      const res = await db.collection('spots').limit(50).get()
      const spots = (res.data || []).map(s => ({
        id: s._id,
        name: s.name,
        category: s.category || s.type || '景点',
        cover: s.cover || s.image || ''
      }))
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
    const { selectedSpotIds, currentTrip } = this.data
    if (!Object.keys(selectedSpotIds).length) return
    if (!currentTrip) {
      wx.showToast({ title: '请先创建行程', icon: 'none' })
      return
    }

    const selected = Object.values(selectedSpotIds)
    const t = JSON.parse(JSON.stringify(currentTrip))
    const pool = Array.isArray(t.poolItems) ? t.poolItems : []
    const existingRef = new Set(pool.map(it => it.refId))

    const appendItems = selected
      .filter(s => !existingRef.has(s.id))
      .map((s, i) => ({
        id: `pool_${Date.now()}_${i}`,
        refId: s.id,
        name: s.name,
        type: s.category === '餐饮' ? 'food' : s.category === '住宿' ? 'hotel' : 'spot',
        description: '',
        source: 'manual',
        status: 'pool',
        createdAt: new Date(),
        _sourceLabel: '手动'
      }))

    t.poolItems = [...pool, ...appendItems].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime()
      const tb = new Date(b.createdAt || 0).getTime()
      return tb - ta
    })
    this.setData({ currentTrip: t, showAddSpot: false, selectedSpotIds: {}, selectedSpotCount: 0 })
    await this.saveTrip(t)

    if (appendItems.length > 0) {
      wx.showToast({ title: `已加入候选池 ${appendItems.length} 个`, icon: 'success' })
    } else {
      wx.showToast({ title: '候选池中已存在', icon: 'none' })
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
