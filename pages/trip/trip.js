// pages/trip/trip.js
const app = getApp()
const db = wx.cloud.database()
const DataService = require('../../utils/dataService')

/** 全局候选池：与 trip_plans 中「待选计划」一致（与导览/历史数据对齐） */
const GLOBAL_POOL_PLAN_STATUS = ['active', 'planned']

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
    aiPendingAction: [],
    expandedIndex: -1,
    swipeIndex: -1, // 记录当前滑动的卡片索引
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
    showAiCustomizeModal: false,
    showTripSwitcher: false,
    planStep: 'select',
    selectedPlanPoolIds: {},
    selectedPlanPoolCount: 0,
    planDraft: [],
    planGenerating: false,
    planConflicts: [],
    poolCollapsed: false,
    poolFilter: 'all',
    filteredPoolItems: [],
    tripMapCenter: { latitude: 23.299, longitude: 116.159 },
    tripMarkers: [],
    tripPolyline: [],
    dayDates: [], // 存储每天的真实日期
    currentDayNextIndex: -1, // 当前天可勾选的“下一个行程项”索引
    currentDayLastCompletedIndex: -1, // 当前天最近完成（可回退一步）的索引
    globalPoolItems: [] // 来自 trip_plans（active/planned），所有行程共享展示
  },

  onLoad() { this.loadCurrentTrip() },

  onShow() {
    try {
      const latestGeneratedTripId = wx.getStorageSync('latestGeneratedTripId') || ''
      if (latestGeneratedTripId) {
        this._switchingToLatestTrip = true
        wx.showLoading({ title: '正在切换至新行程...', mask: true })
      }
    } catch (e) {}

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

  // 计算每天对应的真实日期
  calculateDayDates(daysCount = 5) {
    const today = new Date()
    const dates = []
    for (let i = 0; i < daysCount; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      const day = date.getDate()
      dates.push(String(day).padStart(2, '0'))
    }
    return dates
  },

  parseDateValue(value) {
    if (!value) return 0
    if (value instanceof Date) return value.getTime()
    if (typeof value === 'number') return value
    if (typeof value === 'string') {
      // 兼容 iOS：把 2026-03-31T15:18:55.370Z 转成 2026-03-31T15:18:55+00:00
      const fixed = value.replace(/\.\d{3}Z$/, '+00:00')
      const t = new Date(fixed).getTime()
      if (!Number.isNaN(t)) return t
      const fallback = new Date(value.replace(/-/g, '/')).getTime()
      if (!Number.isNaN(fallback)) return fallback
    }
    return 0
  },

  // 根据当前日期调整行程日期
  adjustTripByCurrentDate(trip) {
    if (!trip || !trip.days || trip.days.length === 0) return trip

    const today = new Date()

    // 确保 startDate 被设置
    const t = JSON.parse(JSON.stringify(trip))
    if (!t.startDate) {
      t.startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString()
    }
    
    // 确保至少有5天
    while (t.days.length < 5) {
      const nextDay = t.days.length + 1
      t.days.push({
        day: nextDay,
        title: `Day ${nextDay}`,
        tips: [],
        items: [],
        extraItems: []
      })
    }
    
    // 重新编号所有天，确保按1-5排序
    t.days.forEach((day, index) => {
      day.day = index + 1
      day.title = `Day ${index + 1}`
    })

    // 保留 poolItems
    if (!t.poolItems) {
      t.poolItems = trip.poolItems || []
    }

    return t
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

  extractFirstSentence(text = '') {
    const cleaned = String(text || '')
      .replace(/\s+/g, ' ')
      .replace(/^景点介绍[:：]?\s*/i, '')
      .trim()
    if (!cleaned) return ''
    const matches = cleaned.match(/[^。！？.!?]*[。！？.!?]/g) || []
    let brief = ''
    if (matches.length > 0) {
      brief = matches.slice(0, 2).join('').trim()
    } else {
      brief = cleaned
    }
    if (brief.length > 56) return `${brief.slice(0, 56)}...`
    return brief
  },

  pickSpotDescription(data = {}) {
    return (
      data.description ||
      data.desc ||
      data.intro ||
      data.detail ||
      data.content ||
      data.summary ||
      ''
    )
  },

  normalizeSpotNameForLookup(name = '') {
    return String(name || '')
      .replace(/\s+/g, '')
      .replace(/(景区入口|景点入口|入口|景点|风景区|景区|公园)$/g, '')
      .trim()
  },

  sanitizeAiActionName(name = '') {
    return String(name || '')
      .replace(/[`*_#>\[\]]/g, '')
      .replace(/[（(]\s*(spot|scenic|activity|hotel|stay|food)\s*[）)]/ig, '')
      .replace(/^\d+[\.、]\s*/, '')
      .replace(/^[-*]\s*/, '')
      .replace(/^['"“”‘’]+|['"“”‘’]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  },

  normalizeAiJsonSnippet(raw = '') {
    let text = String(raw || '').trim()
    if (!text) return ''
    text = text
      .replace(/^\[ACTION\]\s*:\s*/i, '')
      .replace(/^action\s*:\s*/i, '')
      .replace(/```json/ig, '')
      .replace(/```/g, '')
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/，/g, ',')
      .replace(/：/g, ':')
      .replace(/；/g, ';')
      .replace(/\/\/[^\n\r]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .trim()
    return text
  },

  tryParseAiActionArray(raw = '') {
    const text = this.normalizeAiJsonSnippet(raw)
    if (!text) return []
    const parseAsArray = (input) => {
      try {
        const parsed = JSON.parse(input)
        if (Array.isArray(parsed)) return parsed
        if (parsed && Array.isArray(parsed.actions)) return parsed.actions
        if (parsed && Array.isArray(parsed.ACTION)) return parsed.ACTION
      } catch (e) {}
      return []
    }

    const direct = parseAsArray(text)
    if (direct.length) return direct

    const firstBracket = text.indexOf('[')
    const lastBracket = text.lastIndexOf(']')
    if (firstBracket >= 0 && lastBracket > firstBracket) {
      const sliced = text.slice(firstBracket, lastBracket + 1)
      const slicedParsed = parseAsArray(sliced)
      if (slicedParsed.length) return slicedParsed
    }

    return []
  },

  isSpotNameLikelyMatch(removeKey = '', itemKey = '') {
    const a = this.normalizeSpotNameForLookup(removeKey)
    const b = this.normalizeSpotNameForLookup(itemKey)
    if (!a || !b) return false
    if (a === b) return true
    if (a.length >= 2 && b.includes(a)) return true
    if (b.length >= 2 && a.includes(b)) return true
    return false
  },

  parseRemoveScopeKeyword(name = '') {
    const raw = String(name || '')
    if (/上午|早上|早晨/.test(raw)) return 'morning'
    if (/下午|午后/.test(raw)) return 'afternoon'
    if (/晚上|傍晚|夜间|夜晚/.test(raw)) return 'evening'
    return ''
  },

  inferItemDayPeriod(item = {}, index = -1) {
    const txt = `${item.time || ''} ${item.period || ''}`.toLowerCase()
    if (/下午|午后|pm/.test(txt)) return 'afternoon'
    if (/晚上|傍晚|夜间|夜晚/.test(txt)) return 'evening'
    if (/上午|早上|早晨|am/.test(txt)) return 'morning'
    if (typeof index === 'number' && index >= 0) return index < 2 ? 'morning' : 'afternoon'
    return ''
  },

  parseAiActionIntent(name = '') {
    const raw = this.sanitizeAiActionName(name)
    const removeReg = /^(移除|删除|去掉|不要|剔除|取消)\s*/
    const addReg = /^(新增|添加|增加|补充|换成|替换为|改成)\s*/

    if (removeReg.test(raw)) {
      return { op: 'remove', name: raw.replace(removeReg, '').trim() }
    }
    if (addReg.test(raw)) {
      return { op: 'add', name: raw.replace(addReg, '').trim() }
    }
    return { op: 'add', name: raw }
  },

  normalizeAiActionType(type = '') {
    const t = String(type || '').trim().toLowerCase()
    if (!t) return 'spot'
    if (t.includes('activity')) return 'activity'
    if (t.includes('hotel') || t.includes('stay') || t.includes('住宿')) return 'hotel'
    if (t.includes('food') || t.includes('餐')) return 'food'
    return 'spot'
  },

  normalizeAiActionDay(item = {}, defaultDayIndex = 0, totalDays = 5) {
    const maxDays = Math.max(1, Number(totalDays) || 5)
    let idx = Number(defaultDayIndex) || 0

    const raw = item && (item.dayIndex ?? item.day ?? item.dayNo ?? item.day_id)
    if (typeof raw === 'number' && !Number.isNaN(raw)) {
      // 兼容 day=1/2/3（自然日）和 dayIndex=0/1/2（下标）
      idx = raw >= 1 && raw <= maxDays ? raw - 1 : raw
    } else if (typeof raw === 'string') {
      const txt = raw.trim()
      const zh = txt.match(/第\s*(\d+)\s*天/i)
      const en = txt.match(/day\s*(\d+)/i)
      const num = txt.match(/^(\d+)$/)
      const n = zh ? Number(zh[1]) : en ? Number(en[1]) : num ? Number(num[1]) : NaN
      if (!Number.isNaN(n)) idx = n >= 1 && n <= maxDays ? n - 1 : n
    }

    if (idx < 0) idx = 0
    if (idx > maxDays - 1) idx = maxDays - 1
    return idx
  },

  isValidAiActionItem(item = {}) {
    const intent = this.parseAiActionIntent(item.name || item.title || '')
    const name = this.sanitizeAiActionName(intent.name || '')
      .replace(/[。！？:：；;，,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!name || name.length < 2 || name.length > 50) return false
    if (/^(删除|移除|新增|添加|增加|第?\d+天|day\s*\d+)$/i.test(name)) return false
    if (/^(行程|重置|优化|说明|天数|建议|安排如下|请你|可以|后续未完成项)$/i.test(name)) return false
    return true
  },

  extractAiActionsFromReply(reply = '') {
    const text = String(reply || '')
    const candidates = []

    const actionMatch = text.match(/\[ACTION\]\s*:\s*(\[[\s\S]*?\])/i)
    if (actionMatch && actionMatch[1]) candidates.push(actionMatch[1])

    const fencedJsonMatch = text.match(/```json\s*([\s\S]*?)```/i)
    if (fencedJsonMatch && fencedJsonMatch[1]) candidates.push(fencedJsonMatch[1])

    const fencedMatch = text.match(/```\s*([\s\S]*?)```/i)
    if (fencedMatch && fencedMatch[1]) candidates.push(fencedMatch[1])

    const plainArrayMatch = text.match(/(\[[\s\S]*\])/)
    if (plainArrayMatch && plainArrayMatch[1]) candidates.push(plainArrayMatch[1])
    const blockArrays = text.match(/\[[\s\S]*?\]/g) || []
    candidates.push(...blockArrays)

    for (const raw of candidates) {
      const parsed = this.tryParseAiActionArray(raw)
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
    return []
  },

  cleanAiReplyText(reply = '') {
    let text = String(reply || '')
    text = text.replace(/\[ACTION\]\s*:\s*\[[\s\S]*?\]\s*$/i, '').trim()
    text = text.replace(/```json\s*[\s\S]*?```/ig, '').trim()
    text = text.replace(/```\s*[\s\S]*?```/ig, '').trim()
    return text
  },

  isLikelyJsonOnlyReply(reply = '') {
    const text = String(reply || '').trim()
    if (!text) return false
    // 仅在“整体就是JSON/数组”时命中，避免误伤正常文本
    const first = text[0]
    const last = text[text.length - 1]
    if (!((first === '[' && last === ']') || (first === '{' && last === '}'))) return false
    try {
      JSON.parse(text)
      return true
    } catch (e) {
      return false
    }
  },

  buildAiActionPreview(pending = []) {
    const arr = Array.isArray(pending) ? pending : []
    if (!arr.length) {
      return '已为你生成调整方案，请点击“应用本次调整”。'
    }

    const byDay = {}
    arr.forEach((it) => {
      const d = Number(it.day || ((it.dayIndex || 0) + 1))
      if (!byDay[d]) byDay[d] = { remove: [], add: [] }
      if (it.op === 'remove') byDay[d].remove.push(it.name)
      else byDay[d].add.push(it.name)
    })

    const lines = ['我已为你生成调整方案：']
    Object.keys(byDay).sort((a, b) => Number(a) - Number(b)).forEach((day) => {
      const info = byDay[day]
      lines.push(`Day${day}：`)
      if (info.remove.length) lines.push(`- 删除：${info.remove.join('、')}`)
      if (info.add.length) lines.push(`- 新增：${info.add.join('、')}`)
    })
    lines.push('请确认后点击“应用本次调整”。')
    return lines.join('\n')
  },

  ensureTripShape(trip) {
    if (!trip) return null
    const t = JSON.parse(JSON.stringify(trip))
    if (!Array.isArray(t.days)) t.days = []
    t.days = t.days.map((day, idx) => {
      const split = this.splitDayItems(day || {})
      const normalizedItems = (split.items || []).map((it, itemIdx) => ({
        ...it,
        id: it.id || it._id || it.refId || `${idx + 1}_${itemIdx}_${it.name || 'item'}`
      }))
      return {
        day: day && day.day ? day.day : idx + 1,
        title: day && day.title ? day.title : '',
        tips: Array.isArray(day && day.tips) ? day.tips : [],
        items: normalizedItems,
        extraItems: Array.isArray(day.extraItems) ? day.extraItems : split.extraItems
      }
    })

    // 确保至少有5天
    while (t.days.length < 5) {
      const nextDay = t.days.length + 1
      t.days.push({
        day: nextDay,
        title: `Day ${nextDay}`,
        items: [],
        extraItems: []
      })
    }

    if (!Array.isArray(t.poolItems)) t.poolItems = []
    return t
  },

  enforceJoinOnlyItems(trip) {
    if (!trip || !Array.isArray(trip.days)) return trip
    const t = JSON.parse(JSON.stringify(trip))
    const pool = Array.isArray(t.poolItems) ? t.poolItems : []
    const poolKeys = new Set(pool.map(it => String(it.refId || it.id || it._id || '')).filter(Boolean))

    const toPool = []
    t.days = t.days.map((day = {}) => {
      const items = Array.isArray(day.items) ? day.items : []
      const kept = []
      items.forEach((it = {}, idx) => {
        // 强约束：保留两类数据
        // 1) 手动“加入今天”写入的卡片
        // 2) AI结构化行程写入的卡片（source=ai 或具备 period/durationText 等结构化字段）
        const key = String(it.refId || it.id || it._id || '')
        const isJoinedByTap = it._joinedByUser === true && it.source === 'manual'
        const isManualJoinedLegacy = it.source === 'manual' && key && !poolKeys.has(key)
        const isAiStructured = it.source === 'ai' || !!(it.period || it.durationText || it.recommendation)

        // 若候选池仍有同一项，视为尚未真正加入当天（避免“候选池和行程同时出现”）
        const shouldKeepManual = (isJoinedByTap || isManualJoinedLegacy) && key && !poolKeys.has(key)
        const shouldKeepAi = isAiStructured && !!(it.name)

        if (shouldKeepManual || shouldKeepAi) {
          const desc = this.pickSpotDescription(it)
          const image = it.image || it.cover || it.img || ''
          kept.push({
            ...it,
            id: it.id || it.refId || it._id || `ai_item_${Date.now()}_${idx}`,
            refId: it.refId || it.id || it._id || '',
            source: it.source || (shouldKeepAi ? 'ai' : 'manual'),
            _joinedByUser: shouldKeepAi ? (it._joinedByUser || false) : true,
            _joinAction: it._joinAction || (shouldKeepAi ? 'ai_generated' : 'add_today'),
            description: it.description || it.desc || it.intro || it.detail || it.content || it.summary || '',
            shortDescription: it.shortDescription || this.extractFirstSentence(desc),
            image,
            cover: it.cover || image
          })
          return
        }

        if (key && !poolKeys.has(key)) {
          toPool.push({
            id: it.id || `pool_back_${Date.now()}_${idx}`,
            refId: it.refId || it.id || it._id || '',
            name: it.name || '未命名景点',
            type: it.type || 'spot',
            town: it.town || '',
            description: it.description || '',
            shortDescription: it.shortDescription || this.extractFirstSentence(it.description || ''),
            image: it.image || it.cover || it.img || '',
            cover: it.cover || it.image || it.img || '',
            address: it.address || '',
            source: 'pool_restored',
            status: 'pool',
            createdAt: new Date()
          })
        }
      })
      return { ...day, items: kept }
    })

    t.poolItems = [...pool, ...toPool]
    return t
  },

  async loadCurrentTrip() {
    this.setData({ loading: !this.data.currentTrip })
    try {
      const pendingKey = 'tripPendingPool'
      const pendingPool = wx.getStorageSync(pendingKey) || []
      const tripsQuery = db.collection('trips').where({ status: db.command.in(['active', 'draft']) }).orderBy('createdAt', 'desc').limit(20).get()
      const plansQuery = db.collection('trip_plans')
        .where({ status: db.command.in(GLOBAL_POOL_PLAN_STATUS) })
        .orderBy('createdAt', 'desc')
        .limit(200)
        .get()
        .catch((e) => {
          console.warn('trip_plans 候选池读取失败:', e)
          return { data: [] }
        })
      const [res, plansRes] = await Promise.all([
        tripsQuery,
        plansQuery
      ])
      console.log('加载候选池:', { pendingPool: pendingPool?.length || 0 })

      const globalPoolItems = await this.loadGlobalPoolFromTripPlans(pendingPool, plansRes)

      /** 候选池以 trip_plans 为准；若用库里陈旧的 trips.poolItems 做 enforce，会把「已加入今天」又从 days 里删掉 */
      const attachGlobalPoolAndEnforce = (rawTrip) => {
        const shaped = this.ensureTripShape(rawTrip)
        shaped.poolItems = globalPoolItems
        return this.enforceJoinOnlyItems(shaped)
      }

      let list = (res.data || []).map(t => attachGlobalPoolAndEnforce(t))
      console.log('从数据库加载的行程:', { count: list.length, poolItems: list[0]?.poolItems?.length || 0 })
      list.sort((a, b) => {
        const pa = a.status === 'active' ? 0 : 1
        const pb = b.status === 'active' ? 0 : 1
        if (pa !== pb) return pa - pb
        const ta = this.parseDateValue(a.updatedAt || a.createdAt || 0)
        const tb = this.parseDateValue(b.updatedAt || b.createdAt || 0)
        return tb - ta
      })

      if (list.length === 0 && pendingPool.length > 0) {
        const days = Array.from({ length: 5 }, (_, i) => ({ day: i + 1, title: `Day ${i + 1}`, items: [] }))
        const createRes = await db.collection('trips').add({
          data: {
            title: '南溪水乡——岭南水乡初体验',
            source: 'manual',
            status: 'active',
            createdAt: new Date(),
            updatedAt: new Date(),
            days: days,
            poolItems: globalPoolItems
          }
        })
        list = [attachGlobalPoolAndEnforce({
          _id: createRes._id,
          title: '南溪水乡——岭南水乡初体验',
          source: 'manual',
          status: 'active',
          days: days,
          poolItems: globalPoolItems
        })]
        wx.removeStorageSync(pendingKey)
      }

      let preferredTripId = ''
      let latestGeneratedTripId = ''
      try {
        const app = getApp && getApp()
        latestGeneratedTripId = wx.getStorageSync('latestGeneratedTripId') || ''
        preferredTripId = latestGeneratedTripId || (app && app.globalData && app.globalData.currentTripId) || wx.getStorageSync('currentTripId') || ''
      } catch (e) {}

      if (list.length > 0) {
        const targetTripId = preferredTripId || this.data.currentTripId || (list[0] && list[0]._id) || ''
        let targetIndex = list.findIndex(t => t._id === targetTripId)
        if (targetIndex < 0 && latestGeneratedTripId) {
          try {
            const latestDoc = await db.collection('trips').doc(latestGeneratedTripId).get()
            if (latestDoc && latestDoc.data) {
              const latestTrip = attachGlobalPoolAndEnforce(latestDoc.data)
              list.unshift(latestTrip)
              targetIndex = 0
            }
          } catch (e) {}
        }
        if (targetIndex < 0) targetIndex = 0

        let targetTrip = list[targetIndex]
        targetTrip = this.adjustTripByCurrentDate(targetTrip)

        if (!targetTrip.days[0]) {
          targetTrip.days[0] = { day: 1, title: 'Day 1', items: [] }
        }
        if (!Array.isArray(targetTrip.days[0].items)) targetTrip.days[0].items = []

        targetTrip.poolItems = globalPoolItems
        const strictTarget = this.enforceJoinOnlyItems(targetTrip)
        db.collection('trips').doc(targetTrip._id).update({
          data: {
            days: strictTarget.days,
            updatedAt: new Date()
          }
        }).catch((err) => console.warn('行程骨架同步失败（后台重试即可）:', err))

        targetTrip.days = strictTarget.days
        list[targetIndex] = targetTrip
      }

      list = this.applyGlobalPoolToTrips(list, globalPoolItems)

      if (pendingPool.length > 0) {
        wx.removeStorageSync(pendingKey)
      }

      const currentTripId = preferredTripId || this.data.currentTripId || (list[0] && list[0]._id) || ''
      const currentTripRaw = list.find(t => t._id === currentTripId) || list[0] || null
      const currentTrip = currentTripRaw ? this.enforceJoinOnlyItems(currentTripRaw) : null

      // 测试：打印行程数据，查看是否有行程项
      console.log('行程数据:', {
        tripId: currentTrip?._id,
        daysCount: currentTrip?.days?.length || 0,
        day0Items: currentTrip?.days?.[0]?.items?.length || 0,
        poolItems: currentTrip?.poolItems?.length || 0
      })

      const finalTripId = currentTrip ? currentTrip._id : ''
      const currentItemIndex = currentTrip ? this.detectCurrentItem(currentTrip) : -1
      const dayDates = this.calculateDayDates(currentTrip ? currentTrip.days.length : 5)
      this.setData({
        tripList: list,
        currentTripId: finalTripId,
        currentTrip,
        loading: false,
        globalPoolItems,
        activeDayIndex: 0,
        currentItemIndex,
        currentDayNextIndex: this.calcActiveDayNextIndex(currentTrip, 0),
        currentDayLastCompletedIndex: this.calcActiveDayLastCompletedIndex(currentTrip, 0),
        dayDates
      }, () => {
        this.updateTripMap(currentTrip, 0)
      })

      if (currentTrip && Array.isArray(currentTrip.days) && currentTrip.days.some(d => d && Array.isArray(d.items) && d.items.length)) {
        const tripIdForEnhance = currentTrip._id
        Promise.all(
          currentTrip.days.map(async (day, di) => {
            if (!day || !Array.isArray(day.items) || !day.items.length) return
            currentTrip.days[di].items = await this.enhanceItemsWithSpotImages(day.items)
          })
        ).then(() => {
          if (!this.data.currentTrip || this.data.currentTrip._id !== tripIdForEnhance) return
          const pool = this.data.globalPoolItems || []
          const nextList = this.applyGlobalPoolToTrips(this.data.tripList || [], pool)
          const idx = nextList.findIndex(t => t && t._id === tripIdForEnhance)
          if (idx >= 0) nextList[idx] = { ...nextList[idx], days: currentTrip.days }
          const ai = this.data.activeDayIndex || 0
          this.setData({
            currentTrip: { ...currentTrip },
            tripList: nextList,
            currentDayNextIndex: this.calcActiveDayNextIndex(currentTrip, ai),
            currentDayLastCompletedIndex: this.calcActiveDayLastCompletedIndex(currentTrip, ai)
          }, () => this.updateTripMap(this.data.currentTrip, ai))
        }).catch((e) => console.warn('加载行程补齐图片失败:', e))
      }

      getApp().globalData.currentTripId = finalTripId
      if (finalTripId) {
        wx.setStorageSync('currentTripId', finalTripId)
        const latestGeneratedTripId = wx.getStorageSync('latestGeneratedTripId') || ''
        const switchedToLatest = !!(latestGeneratedTripId && latestGeneratedTripId === finalTripId)
        if (switchedToLatest) {
          wx.removeStorageSync('latestGeneratedTripId')
        }
        if (this._switchingToLatestTrip) {
          wx.hideLoading()
          if (switchedToLatest) {
            wx.showToast({ title: '已切换到新行程', icon: 'success', duration: 1200 })
          }
          this._switchingToLatestTrip = false
        }
      } else {
        wx.removeStorageSync('currentTripId')
        if (this._switchingToLatestTrip) {
          wx.hideLoading()
          wx.showToast({ title: '未找到新行程，已显示当前行程', icon: 'none', duration: 1800 })
          this._switchingToLatestTrip = false
        }
      }
    } catch (e) {
      this.setData({ loading: false })
      if (this._switchingToLatestTrip) {
        wx.hideLoading()
        this._switchingToLatestTrip = false
      }
      wx.showToast({ title: '行程加载失败', icon: 'none' })
    }
  },

  async loadPlanPoolFromDb() {
    try {
      const res = await db.collection('trip_plans')
        .where({ status: db.command.in(GLOBAL_POOL_PLAN_STATUS) })
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get()

      let items = (res.data || []).map((p, i) => ({
        id: `plan_${p._id}`,
        refId: String(p.spotRefId || p.spotId || p._id),
        name: p.name || '未命名景点',
        type: (p.type === 'activity' || p.type === 'hotel' || p.type === 'stay' || p.type === 'product') ? p.type : 'spot',
        town: p.town || '',
        description: p.intro || p.description || '',
        image: p.cover || p.image || (Array.isArray(p.images) && p.images[0]) || '',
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

      // 候选池为空时，回退从 posts 补齐一批基础景点
      if (!items.length) {
        items = await this.loadPlanPoolFromPosts()
      }

      // Async enhance images without blocking
      this.enhanceItemsWithSpotImages(items).then(enhanced => {
        if (enhanced && enhanced.length > 0) {
          this.data.filteredPoolItems = enhanced
        }
      }).catch(e => console.error('增强池图片失败:', e))

      return items
    } catch (e) {
      console.error('加载trip_plans失败:', e)
      const fallback = await this.loadPlanPoolFromPosts()
      return fallback
    }
  },

  async loadPlanPoolFromPosts() {
    try {
      const res = await db.collection('posts')
        .where({ status: db.command.neq('deleted') })
        .orderBy('createTime', 'desc')
        .limit(60)
        .get()

      const list = (res.data || []).map((p, i) => ({
        id: `post_${p._id}`,
        refId: String(p.spotRefId || p.spotId || p._id),
        name: p.name || p.title || '未命名景点',
        type: 'spot',
        town: p.town || '',
        description: p.intro || p.description || p.content || '',
        image: p.cover || p.image || p.img || (Array.isArray(p.images) && p.images[0]) || '',
        latitude: p.latitude,
        longitude: p.longitude,
        address: p.address || '',
        source: 'posts',
        status: 'pool',
        createdAt: p.createTime || p.createdAt || new Date(),
        _sourceLabel: '帖子'
      })).filter(it => !!it.name)

      console.log('候选池回退到posts:', { count: list.length })
      return list
    } catch (e) {
      console.error('加载posts候选池失败:', e)
      return []
    }
  },

  async enhanceItemsWithSpotImages(items) {
    if (!Array.isArray(items) || items.length === 0) return items

    const enhanced = await Promise.all(items.map(async (item) => {
      let enhancedItem = { ...item }
      const hasVisual = !!(String(item.image || item.cover || item.img || '').trim())
      const hasIntro = !!(String(item.shortDescription || item.description || '').trim())
      if (hasVisual && hasIntro) return enhancedItem

      const itemType = String(item && item.type ? item.type : 'spot').toLowerCase()
      // refId 可能在历史数据/过滤后为空，因此做 id/_id 兜底
      const refId = item && item.refId != null
        ? String(item.refId)
        : (item && item.id != null ? String(item.id) : (item && item._id != null ? String(item._id) : ''))
      const refIdNum = refId !== '' && !Number.isNaN(Number(refId)) ? Number(refId) : null

      try {
        const getFirstImageFromSpot = (spot = {}) => {
          const arr = Array.isArray(spot.images) ? spot.images : []
          return arr.length > 0
            ? arr[0]
            : (spot.cover || spot.coverImg || spot.image || spot.img || spot.thumbnail || spot.poster || '')
        }

        // 活动：单独补图补文案
        if (itemType === 'activity') {
          if (refId) {
            try {
              const detailRes = await DataService.getActivityDetail(refId)
              const act = detailRes && detailRes.data ? detailRes.data : null
              if (act) {
                const firstImage = getFirstImageFromSpot(act)
                const description = this.pickSpotDescription(act)
                if (firstImage && String(firstImage).trim() && !String(firstImage).includes('undefined')) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
              }
            } catch (e) {}

            const queryCandidates = [{ _id: refId }, { id: refId }, { legacyId: refId }]
            if (refIdNum !== null) {
              queryCandidates.push({ id: refIdNum })
              queryCandidates.push({ legacyId: refIdNum })
            }
            for (const q of queryCandidates) {
              const res = await db.collection('activities').where(q).limit(1).get()
              if (res.data && res.data.length > 0) {
                const act = res.data[0]
                const firstImage = getFirstImageFromSpot(act)
                const description = this.pickSpotDescription(act)
                if (firstImage && String(firstImage).trim()) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
                break
              }
            }
          }

          if (item.name && !enhancedItem.shortDescription) {
            const normalizedName = this.normalizeSpotNameForLookup(item.name)
            const nameCandidates = Array.from(new Set([item.name, normalizedName].filter(Boolean)))
            for (const oneName of nameCandidates) {
              const res = await db.collection('activities').where({ name: oneName }).limit(1).get()
              if (res.data && res.data.length > 0) {
                const act = res.data[0]
                const firstImage = getFirstImageFromSpot(act)
                const description = this.pickSpotDescription(act)
                if (firstImage && String(firstImage).trim()) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
                break
              }
            }
          }
        }

        // 酒店：单独补图补文案
        if (itemType === 'hotel' || itemType === 'stay') {
          if (refId) {
            try {
              const detailRes = await DataService.getHotelDetail(refId)
              const hotel = detailRes && detailRes.data ? detailRes.data : null
              if (hotel) {
                const firstImage = getFirstImageFromSpot(hotel)
                const description = this.pickSpotDescription(hotel)
                if (firstImage && String(firstImage).trim() && !String(firstImage).includes('undefined')) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
              }
            } catch (e) {}

            const queryCandidates = [{ _id: refId }, { id: refId }, { legacyId: refId }]
            if (refIdNum !== null) {
              queryCandidates.push({ id: refIdNum })
              queryCandidates.push({ legacyId: refIdNum })
            }
            for (const q of queryCandidates) {
              const res = await db.collection('hotels').where(q).limit(1).get()
              if (res.data && res.data.length > 0) {
                const hotel = res.data[0]
                const firstImage = getFirstImageFromSpot(hotel)
                const description = this.pickSpotDescription(hotel)
                if (firstImage && String(firstImage).trim()) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
                break
              }
            }
          }

          if (item.name && !enhancedItem.shortDescription) {
            const normalizedName = this.normalizeSpotNameForLookup(item.name)
            const nameCandidates = Array.from(new Set([item.name, normalizedName].filter(Boolean)))
            for (const oneName of nameCandidates) {
              const res = await db.collection('hotels').where({ name: oneName }).limit(1).get()
              if (res.data && res.data.length > 0) {
                const hotel = res.data[0]
                const firstImage = getFirstImageFromSpot(hotel)
                const description = this.pickSpotDescription(hotel)
                if (firstImage && String(firstImage).trim()) {
                  enhancedItem.image = firstImage
                  enhancedItem.cover = firstImage
                }
                if (description) {
                  enhancedItem.description = description
                  enhancedItem.shortDescription = this.extractFirstSentence(description)
                }
                break
              }
            }
          }
        }

        // 1) 优先走 DataService（与 spot-detail 展示逻辑一致）
        if (refId && itemType !== 'activity' && itemType !== 'hotel' && itemType !== 'stay') {
          try {
            const detailRes = await DataService.getScenicDetail(refId)
            const spot = detailRes && detailRes.data ? detailRes.data : null
            if (spot) {
              const firstImage = getFirstImageFromSpot(spot)
              const description = this.pickSpotDescription(spot)
              if (firstImage && String(firstImage).trim() && !String(firstImage).includes('undefined')) {
                enhancedItem.image = firstImage
                enhancedItem.cover = firstImage
              }
              if (description) {
                enhancedItem.description = description
                enhancedItem.shortDescription = this.extractFirstSentence(description)
              }
            }
          } catch (e) {}

          // 2) 再兜底：直接查 scenic 表（兼容历史数据字段）
          const queryCandidates = [
            { _id: refId },
            { id: refId },
            { legacyId: refId },
          ]
          if (refIdNum !== null) {
            queryCandidates.push({ id: refIdNum })
            queryCandidates.push({ legacyId: refIdNum })
          }

          for (const q of queryCandidates) {
            const res = await db.collection('scenic').where(q).limit(1).get()
            if (res.data && res.data.length > 0) {
              const spot = res.data[0]
              const firstImage = getFirstImageFromSpot(spot)
              const description = this.pickSpotDescription(spot)
              if (firstImage && String(firstImage).trim()) {
                enhancedItem.image = firstImage
                enhancedItem.cover = firstImage
              }
              if (description) {
                enhancedItem.description = description
                enhancedItem.shortDescription = this.extractFirstSentence(description)
              }
              break
            }
          }
        }

        // Try scenic table by name
        if (item.name && itemType !== 'activity' && itemType !== 'hotel' && itemType !== 'stay') {
          const normalizedName = this.normalizeSpotNameForLookup(item.name)
          const nameCandidates = Array.from(new Set([item.name, normalizedName].filter(Boolean)))
          for (const oneName of nameCandidates) {
            const res = await db.collection('scenic').where({ name: oneName }).limit(1).get()
            if (res.data && res.data.length > 0) {
              const spot = res.data[0]
              const firstImage = getFirstImageFromSpot(spot)
              const description = this.pickSpotDescription(spot)
              if (firstImage && String(firstImage).trim()) {
                enhancedItem.image = firstImage
                enhancedItem.cover = firstImage
              }
              if (description) {
                enhancedItem.description = description
                enhancedItem.shortDescription = this.extractFirstSentence(description)
              }
              break
            }
          }
        }

        // Try trip_plans table by refId（优先按 spotRefId/spotId，最后兜底 _id）
        if (item.refId && itemType !== 'activity' && itemType !== 'hotel' && itemType !== 'stay') {
          let plan = null
          const refVal = String(item.refId)
          const q1 = await db.collection('trip_plans').where({ spotRefId: refVal }).limit(1).get()
          if (q1.data && q1.data.length > 0) {
            plan = q1.data[0]
          }
          if (!plan) {
            const q2 = await db.collection('trip_plans').where({ spotId: refVal }).limit(1).get()
            if (q2.data && q2.data.length > 0) {
              plan = q2.data[0]
            }
          }
          if (!plan) {
            const q3 = await db.collection('trip_plans').where({ _id: refVal }).limit(1).get()
            if (q3.data && q3.data.length > 0) {
              plan = q3.data[0]
            }
          }
          if (plan) {
            const img = plan.cover || plan.image || plan.img || ''
            const description = this.pickSpotDescription(plan)
            if (img && String(img).trim()) {
              enhancedItem.image = img
              enhancedItem.cover = img
            }
            if (description) {
              enhancedItem.description = description
              enhancedItem.shortDescription = this.extractFirstSentence(description)
            }
          }
        }

        // Try posts table by name/type (与详情页同源的主数据兜底)
        if (item.name && !enhancedItem.shortDescription && itemType !== 'activity' && itemType !== 'hotel' && itemType !== 'stay') {
          const normalizedName = this.normalizeSpotNameForLookup(item.name)
          const nameCandidates = Array.from(new Set([item.name, normalizedName].filter(Boolean)))
          for (const oneName of nameCandidates) {
            // 兜底不再限定 type，避免 posts 中历史类型（map/spot混用）导致匹配不到
            const postRes = await db.collection('posts').where({ name: oneName }).limit(1).get()
            if (postRes.data && postRes.data.length > 0) {
              const post = postRes.data[0]
              const firstImage = getFirstImageFromSpot(post)
              const description = this.pickSpotDescription(post)
              if (firstImage && String(firstImage).trim()) {
                enhancedItem.image = firstImage
                enhancedItem.cover = firstImage
              }
              if (description) {
                enhancedItem.description = description
                enhancedItem.shortDescription = this.extractFirstSentence(description)
              }
              break
            }
          }
        }
      } catch (e) {
        console.warn('图片查询失败:', e)
      }

      if (!enhancedItem.shortDescription) {
        enhancedItem.shortDescription = this.extractFirstSentence(enhancedItem.description || '')
      }
      return enhancedItem
    }))

    return enhanced
  },

  switchTrip(e) {
    const id = e.currentTarget.dataset.id
    this.switchTripById(id)
  },

  switchTripById(id) {
    const list = this.data.tripList || []
    const trip = list.find(t => t._id === id)
    if (!trip) return
    const currentItemIndex = this.detectCurrentItem(trip)
    this.setData({
      currentTripId: id,
      currentTrip: trip,
      activeDayIndex: 0,
      expandedIndex: -1,
      currentItemIndex,
      currentDayNextIndex: this.calcActiveDayNextIndex(trip, 0),
      currentDayLastCompletedIndex: this.calcActiveDayLastCompletedIndex(trip, 0)
    }, () => {
      this.updateTripMap(trip, 0)
    })
    getApp().globalData.currentTripId = id
    wx.setStorageSync('currentTripId', id)
  },

  openTripSwitcher() {
    this.setData({ showTripSwitcher: true })
  },

  closeTripSwitcher() {
    this.setData({ showTripSwitcher: false })
  },

  selectTripFromModal(e) {
    const id = e.currentTarget.dataset.id
    this.switchTripById(id)
    this.closeTripSwitcher()
  },

  async renameTripFromModal(e) {
    const id = e.currentTarget.dataset.id
    const list = this.data.tripList || []
    const trip = list.find(t => t && t._id === id)
    if (!trip) return

    wx.showModal({
      title: '修改行程名称',
      editable: true,
      placeholderText: '请输入新的行程名称',
      content: trip.title || '',
      success: async (res) => {
        if (!res.confirm) return
        const nextTitle = String(res.content || '').trim()
        if (!nextTitle) {
          wx.showToast({ title: '名称不能为空', icon: 'none' })
          return
        }
        try {
          await db.collection('trips').doc(id).update({
            data: { title: nextTitle, updatedAt: new Date() }
          })
          const nextTripList = list.map(it => (it && it._id === id ? { ...it, title: nextTitle } : it))
          const patch = { tripList: nextTripList }
          if (this.data.currentTrip && this.data.currentTrip._id === id) {
            patch.currentTrip = { ...this.data.currentTrip, title: nextTitle }
          }
          this.setData(patch)
          wx.showToast({ title: '已重命名', icon: 'success' })
        } catch (err) {
          wx.showToast({ title: '重命名失败', icon: 'none' })
        }
      }
    })
  },

  async deleteTripFromModal(e) {
    const id = e.currentTarget.dataset.id
    const list = this.data.tripList || []
    const trip = list.find(t => t && t._id === id)
    if (!trip) return

    wx.showModal({
      title: '删除行程',
      content: `确认删除「${trip.title || '未命名行程'}」吗？`,
      confirmColor: '#E53E3E',
      confirmText: '删除',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await db.collection('trips').doc(id).remove()
          const rest = list.filter(it => it && it._id !== id)
          const nextCurrent = rest.find(it => it._id === this.data.currentTripId) || rest[0] || null
          const nextCurrentId = nextCurrent ? nextCurrent._id : ''
          this.setData({
            tripList: rest,
            currentTrip: nextCurrent,
            currentTripId: nextCurrentId,
            activeDayIndex: 0,
            currentDayNextIndex: this.calcActiveDayNextIndex(nextCurrent, 0),
            currentDayLastCompletedIndex: this.calcActiveDayLastCompletedIndex(nextCurrent, 0)
          }, () => {
            this.updateTripMap(nextCurrent, 0)
          })
          getApp().globalData.currentTripId = nextCurrentId
          if (nextCurrentId) wx.setStorageSync('currentTripId', nextCurrentId)
          else wx.removeStorageSync('currentTripId')
          wx.showToast({ title: '行程已删除', icon: 'success' })
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    })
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

  isItemCompleted(item = {}) {
    return String(item.status || '').toLowerCase() === 'completed' || item.completed === true
  },

  getNextPendingIndex(day = {}) {
    const items = Array.isArray(day.items) ? day.items : []
    for (let i = 0; i < items.length; i++) {
      if (!this.isItemCompleted(items[i])) return i
    }
    return -1
  },

  calcActiveDayNextIndex(trip = this.data.currentTrip, activeDayIndex = this.data.activeDayIndex) {
    if (!trip || !Array.isArray(trip.days)) return -1
    const day = trip.days[activeDayIndex] || { items: [] }
    return this.getNextPendingIndex(day)
  },

  calcActiveDayLastCompletedIndex(trip = this.data.currentTrip, activeDayIndex = this.data.activeDayIndex) {
    if (!trip || !Array.isArray(trip.days)) return -1
    const day = trip.days[activeDayIndex] || { items: [] }
    const items = Array.isArray(day.items) ? day.items : []
    let lastIndex = -1
    let lastTime = 0
    items.forEach((it, idx) => {
      if (!this.isItemCompleted(it)) return
      const t = this.parseDateValue(it.completedAt || it.updatedAt || 0)
      if (t >= lastTime) {
        lastTime = t
        lastIndex = idx
      }
    })
    return lastIndex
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
      this.setData({
        currentDayNextIndex: this.calcActiveDayNextIndex(this.data.currentTrip, i),
        currentDayLastCompletedIndex: this.calcActiveDayLastCompletedIndex(this.data.currentTrip, i)
      })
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

  // 触摸开始事件
  onCardTouchStart(e) {
    this.startX = e.touches[0].clientX
    this.startY = e.touches[0].clientY
    this.currentIndex = Number(e.currentTarget.dataset.index)
  },

  // 触摸移动事件
  onCardTouchMove(e) {
    // 长按进入拖拽后，touchmove 直接用于排序
    if (this.data.dragging) {
      this.onCardDragMove(e)
      return
    }

    const currentX = e.touches[0].clientX
    const currentY = e.touches[0].clientY
    const deltaX = currentX - this.startX
    const deltaY = currentY - this.startY

    // 只处理横向滑动
    if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX < -50) {
      // 左滑超过50px，显示删除按钮
      this.setData({ swipeIndex: this.currentIndex })
    } else if (deltaX > 20) {
      // 右滑，隐藏删除按钮
      this.setData({ swipeIndex: -1 })
    }
  },

  // 触摸结束事件
  onCardTouchEnd() {
    if (this.data.dragging) {
      this.onCardDragEnd()
    }
  },

  // 长按开始拖拽
  onCardLongPress(e) {
    const i = Number(e.currentTarget.dataset.index)
    this._dragFromIndex = i
    this._dragStartY = e.touches[0].clientY
    this.setData({ dragging: true, dragFromIndex: i, dragToIndex: i, swipeIndex: -1 })
    wx.vibrateShort()
    wx.createSelectorQuery().in(this).selectAll('.timeline-item').boundingClientRect((rects) => {
      if (rects && rects.length > 0) this._itemRects = rects
    }).exec()
  },

  // 拖拽移动
  onCardDragMove(e) {
    // 只有在长按拖拽状态下才处理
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

  // 拖拽结束
  onCardDragEnd() {
    if (!this.data.dragging) return
    this.setData({ dragging: false, dragFromIndex: -1, dragToIndex: -1 })
    this.saveTrip(this.data.currentTrip)
    wx.vibrateShort()
  },



  viewItemDetail(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    const refId = String(item.refId || '').trim()
    const name = String(item.name || '').trim()
    if (item.type === 'spot' && refId) {
      const id = name ? `${refId}::${encodeURIComponent(name)}` : refId
      wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${id}` })
      return
    }
    if (item.type === 'activity' && refId) {
      wx.navigateTo({ url: `/pages/activity-detail/activity-detail?id=${refId}` })
      return
    }
    if (item.type === 'product' && refId) {
      wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${refId}` })
      return
    }
    wx.showToast({ title: '详情完善中', icon: 'none' })
  },

  navigateToItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.latitude || !item.longitude) {
      wx.showToast({ title: '暂无定位信息', icon: 'none' })
      return
    }
    wx.openLocation({ latitude: item.latitude, longitude: item.longitude, name: item.name || '目的地', address: item.address || '' })
  },

  reserveItem(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    if (item.type === 'spot' && item.refId) {
      wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${item.refId}` })
      return
    }
    wx.navigateTo({ url: `/pages/order-confirm/order-confirm?type=experience&name=${encodeURIComponent(item.name || '')}` })
  },

  deleteCard(e) {
    const i = Number(e.currentTarget.dataset.index)
    const { currentTrip, activeDayIndex } = this.data
    wx.showModal({
      title: '删除行程项',
      content: '确定要删除这个行程项吗？',
      confirmColor: '#e53e3e',
      success: (res) => {
        // 无论用户点击确定还是取消，都隐藏删除按钮
        this.setData({ swipeIndex: -1 })
        
        if (!res.confirm) return
        
        const t = JSON.parse(JSON.stringify(currentTrip))
        t.days[activeDayIndex].items.splice(i, 1)
        this.setData({ currentTrip: t })
        this.saveTrip(t)
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  async completeNextItem(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const { currentTrip, activeDayIndex } = this.data
    if (!currentTrip || Number.isNaN(idx)) return

    const nextIdx = this.calcActiveDayNextIndex(currentTrip, activeDayIndex)
    if (nextIdx < 0) {
      wx.showToast({ title: '今日行程已全部完成', icon: 'none' })
      return
    }
    if (idx !== nextIdx) {
      wx.showToast({ title: '请按顺序完成下一项', icon: 'none' })
      return
    }

    const t = JSON.parse(JSON.stringify(currentTrip))
    const day = (t.days && t.days[activeDayIndex]) || null
    if (!day || !Array.isArray(day.items) || !day.items[idx]) return

    day.items[idx].status = 'completed'
    day.items[idx].completed = true
    day.items[idx].completedAt = new Date().toISOString()

    const newNextIdx = this.calcActiveDayNextIndex(t, activeDayIndex)
    const lastCompletedIdx = this.calcActiveDayLastCompletedIndex(t, activeDayIndex)
    this.setData({
      currentTrip: t,
      currentDayNextIndex: newNextIdx,
      currentDayLastCompletedIndex: lastCompletedIdx
    })
    await this.saveTrip(t)
    wx.showToast({ title: newNextIdx < 0 ? '今日已全部完成' : '已完成，继续下一项', icon: 'success' })
  },

  async undoCompletedItem(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const { currentTrip, activeDayIndex } = this.data
    if (!currentTrip || Number.isNaN(idx)) return

    const lastCompletedIdx = this.calcActiveDayLastCompletedIndex(currentTrip, activeDayIndex)
    if (lastCompletedIdx < 0) {
      wx.showToast({ title: '暂无可回退项', icon: 'none' })
      return
    }
    if (idx !== lastCompletedIdx) {
      wx.showToast({ title: '仅可回退最近完成的一项', icon: 'none' })
      return
    }

    const t = JSON.parse(JSON.stringify(currentTrip))
    const day = (t.days && t.days[activeDayIndex]) || null
    if (!day || !Array.isArray(day.items) || !day.items[idx]) return

    const item = day.items[idx]
    item.status = 'planned'
    item.completed = false
    delete item.completedAt

    const newNextIdx = this.calcActiveDayNextIndex(t, activeDayIndex)
    const newLastCompletedIdx = this.calcActiveDayLastCompletedIndex(t, activeDayIndex)
    this.setData({
      currentTrip: t,
      currentDayNextIndex: newNextIdx,
      currentDayLastCompletedIndex: newLastCompletedIdx
    })
    await this.saveTrip(t)
    wx.showToast({ title: '已回退一步', icon: 'success' })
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

  upsertTripInList(trip) {
    const list = Array.isArray(this.data.tripList) ? [...this.data.tripList] : []
    const idx = list.findIndex(it => it && it._id === trip._id)
    if (idx >= 0) list[idx] = trip
    else list.unshift(trip)
    return list
  },

  keyOfPoolItem(it = {}) {
    return String(it.refId || it.id || it._id || '')
  },

  mergePoolItems(...groups) {
    const seen = new Set()
    const merged = []
    groups.flat().forEach((it) => {
      if (!it) return
      const key = this.keyOfPoolItem(it)
      if (!key || seen.has(key)) return
      seen.add(key)
      merged.push(it)
    })
    return merged.sort((a, b) => this.parseDateValue(b.createdAt || 0) - this.parseDateValue(a.createdAt || 0))
  },

  applyGlobalPoolToTrips(trips = [], poolItems = []) {
    const nextPool = Array.isArray(poolItems) ? poolItems : []
    return (Array.isArray(trips) ? trips : []).map((trip) => ({
      ...trip,
      poolItems: nextPool
    }))
  },

  tripPlanDocToPoolItem(p) {
    if (!p || !p._id) return null
    const rawType = p.type
    const type = (rawType === 'activity' || rawType === 'hotel' || rawType === 'stay' || rawType === 'food' || rawType === 'product')
      ? rawType
      : 'spot'
    const desc = p.intro || p.description || ''
    const img = p.cover || p.image || (Array.isArray(p.images) && p.images[0]) || ''
    return {
      id: `plan_${p._id}`,
      refId: String(p.spotRefId || p.spotId || '').trim(),
      name: p.name || '未命名景点',
      type,
      town: p.town || '',
      description: desc,
      shortDescription: this.extractFirstSentence(desc),
      image: img,
      cover: img,
      latitude: p.latitude,
      longitude: p.longitude,
      address: p.address || '',
      source: p.source || 'trip_plans',
      status: 'pool',
      createdAt: p.createdAt || new Date(),
      _planId: p._id,
      _sourceLabel: '计划'
    }
  },

  /**
   * 全局候选池仅来自 trip_plans（active/planned），按景点 ref 去重；可合并本地 pending（生成前暂存，不写库）。
   */
  async loadGlobalPoolFromTripPlans(pendingPool = [], preloadedPlansRes = null) {
    let docs = []
    try {
      const res = preloadedPlansRes != null
        ? preloadedPlansRes
        : await db.collection('trip_plans')
          .where({ status: db.command.in(GLOBAL_POOL_PLAN_STATUS) })
          .orderBy('createdAt', 'desc')
          .limit(200)
          .get()
      docs = res.data || []
    } catch (e) {
      console.warn('读取 trip_plans 候选池失败:', e)
    }

    const seen = new Set()
    const fromDb = []
    for (const p of docs) {
      const ref = String(p.spotRefId || p.spotId || '').trim()
      const dedupeKey = ref || `_id:${p._id}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)
      const item = this.tripPlanDocToPoolItem(p)
      if (item) fromDb.push(item)
    }

    const pending = Array.isArray(pendingPool) ? pendingPool : []
    return this.mergePoolItems(fromDb, pending)
  },

  syncGlobalPoolItems(poolItems = []) {
    const nextPool = Array.isArray(poolItems) ? poolItems : []
    const nextTripList = this.applyGlobalPoolToTrips(this.data.tripList || [], nextPool)
    const nextState = { globalPoolItems: nextPool, tripList: nextTripList }
    if (this.data.currentTrip) {
      nextState.currentTrip = { ...this.data.currentTrip, poolItems: nextPool }
    }
    this.setData(nextState)
  },

  resolvePoolItemPlanDocId(item = {}, fallbackId = '') {
    if (item._planId) return String(item._planId)
    const id = String(fallbackId || item.id || '')
    if (id.startsWith('plan_')) return id.slice(5)
    return ''
  },

  async saveTrip(trip) {
    if (!trip || !trip._id) return
    try {
      const normalizedTrip = this.enforceJoinOnlyItems(this.ensureTripShape(trip))
      const today = new Date()
      const updateData = {
        days: normalizedTrip.days,
        poolItems: normalizedTrip.poolItems || [],
        startDate: normalizedTrip.startDate || new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString(),
        updatedAt: new Date()
      }

      // 先同步本地内存，避免“切换行程后回到旧快照”
      const nextTripList = this.upsertTripInList(normalizedTrip)
      const nextState = { tripList: nextTripList }
      if (this.data.currentTrip && this.data.currentTrip._id === trip._id) {
        nextState.currentTrip = normalizedTrip
        nextState.currentDayNextIndex = this.calcActiveDayNextIndex(normalizedTrip, this.data.activeDayIndex)
        nextState.currentDayLastCompletedIndex = this.calcActiveDayLastCompletedIndex(normalizedTrip, this.data.activeDayIndex)
      }
      this.setData(nextState)

      await db.collection('trips').doc(trip._id).update({ data: updateData })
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
    const target = (t.poolItems || []).find(it => it.id === id || it._id === id)
    const planDocId = this.resolvePoolItemPlanDocId(target || {}, id)

    if (planDocId) {
      try {
        await db.collection('trip_plans').doc(planDocId).update({
          data: { status: 'cancelled', updatedAt: new Date() }
        })
      } catch (e) {
        console.error('同步移除 trip_plans 失败:', e)
      }
    }

    const nextPool = (this.data.globalPoolItems || t.poolItems || []).filter(it => it.id !== id && it._id !== id)
    t.poolItems = nextPool
    this.setData({ currentTrip: t })
    await this.saveTrip(t)
    this.syncGlobalPoolItems(nextPool)

    wx.showToast({ title: '已从候选池移除', icon: 'none' })
  },

  async movePoolItemToPlan(e) {
    const id = e.currentTarget.dataset.id
    const { currentTrip, activeDayIndex } = this.data
    console.log('movePoolItemToPlan called:', { id, activeDayIndex, tripId: currentTrip?._id })
    if (!currentTrip || !id) {
      console.error('缺少必要数据:', { currentTrip: !!currentTrip, id })
      wx.showToast({ title: '数据加载中，请稍后重试', icon: 'none' })
      return
    }
    const t = JSON.parse(JSON.stringify(currentTrip))
    const pool = Array.isArray(this.data.globalPoolItems) && this.data.globalPoolItems.length
      ? this.data.globalPoolItems
      : (t.poolItems || [])
    console.log('pool items:', pool.map(it => ({ id: it.id, name: it.name })))
    const pool2 = [...pool]
    const idx = pool2.findIndex(it => it.id === id || it._id === id || (it.id && String(it.id) === String(id)))
    console.log('找到的索引:', idx)
    if (idx < 0) {
      console.error('未找到该项:', id)
      wx.showToast({ title: '项目不存在或已被删除', icon: 'none' })
      return
    }
    let target = pool2[idx]
    try {
      const enhanced = await this.enhanceItemsWithSpotImages([target])
      if (enhanced && enhanced[0]) target = enhanced[0]
    } catch (e) {}

    const planItem = {
      id: target.id || target._id,
      refId: target.refId || '',
      name: target.name || '未命名景点',
      type: target.type || 'spot',
      time: '',
      description: this.pickSpotDescription(target),
      shortDescription: this.extractFirstSentence(this.pickSpotDescription(target)),
      image: target?.image || target?.cover || '',
      cover: target?.image || target?.cover || '',
      address: target.address || '',
      source: 'manual',
      status: 'planned',
      _joinedByUser: true,
      _joinAction: 'add_today',
      _joinedAt: new Date().toISOString()
    }
    if (!t.days[activeDayIndex]) {
      t.days[activeDayIndex] = { day: activeDayIndex + 1, title: '', items: [] }
    }
    t.days[activeDayIndex].items = t.days[activeDayIndex].items || []
    t.days[activeDayIndex].items.push(planItem)
    pool2.splice(idx, 1)
    t.poolItems = pool2

    const planDocId = this.resolvePoolItemPlanDocId(target, id)
    if (planDocId) {
      try {
        await db.collection('trip_plans').doc(planDocId).update({
          data: { status: 'planned_in_trip', updatedAt: new Date() }
        })
      } catch (e) {
        console.warn('更新 trip_plans 状态失败:', e)
      }
    }

    this.setData({ currentTrip: t })
    await this.saveTrip(t)
    this.syncGlobalPoolItems(pool2)
    wx.showToast({ title: '已加入今日行程', icon: 'success' })
  },

  openAIChat() {
    if (!this.data.currentTrip) {
      wx.showToast({ title: '请先添加行程', icon: 'none' })
      return
    }
    this.setData({
      showAIChat: true,
      aiPendingAction: [],
      aiMessages: [{
        role: 'assistant',
        content: `你好！我是AI行程助手，可以帮你调整优化行程。\n\n试试说：\n• "把下午景点换轻松一点的"\n• "加一个午餐推荐"\n• "第3项移到最后"`
      }]
    })
  },

  closeAIChat() {
    this.setData({
      showAIChat: false,
      aiLoading: false,
      isRecording: false,
      aiInput: '',
      aiMessages: [],
      aiPendingAction: [],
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
    this.setData({ showAiCustomizeModal: true })
  },

  closeAiCustomizeModal() {
    this.setData({ showAiCustomizeModal: false })
  },

  goAiCustomizeWithPlan() {
    this.setData({ showAiCustomizeModal: false })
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

  goAiCustomizeHelpPlan() {
    this.setData({ showAiCustomizeModal: false })
    wx.navigateTo({
      url: '/pages/tour-planner/tour-planner?mode=customize&from=trip&startPage=1',
      fail: () => {
        wx.redirectTo({
          url: '/pages/tour-planner/tour-planner?mode=customize&from=trip&startPage=1',
          fail: () => wx.showToast({ title: '跳转失败，请重试', icon: 'none' })
        })
      }
    })
  },

  startAIAdjust() {
    // AI调整按钮：直接打开底部半弹窗（AI行程助手）
    this.openAIChat()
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
          status: 'planned',
          _joinedByUser: true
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
            status: 'planned',
            _joinedByUser: true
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

    // 仅保留在候选池中，用户需要点击“加入今天”才会出现在下方行程
    const sourcePool = (this.data.globalPoolItems || t.poolItems || [])
    const nextPool = sourcePool.map((it) => {
      const hit = selected.find(s => s.id === it.id)
      if (!hit) return it
      return {
        ...it,
        description: hit.description || it.description || '',
        shortDescription: hit.shortDescription || this.extractFirstSentence(hit.description || it.description || ''),
        time: hit.time || it.time || ''
      }
    })
    t.poolItems = nextPool

    const tasks = []
    for (const it of nextPool) {
      const hit = selected.find(s => s.id === it.id)
      if (!hit) continue
      const pid = this.resolvePoolItemPlanDocId(it)
      if (!pid) continue
      const intro = hit.description || it.description || ''
      tasks.push(
        db.collection('trip_plans').doc(pid).update({
          data: { intro, updatedAt: new Date() }
        }).catch((e) => console.warn('更新 trip_plans 草案字段失败:', e))
      )
    }
    if (tasks.length) await Promise.all(tasks)

    this.setData({ currentTrip: t })
    await this.saveTrip(t)
    this.syncGlobalPoolItems(nextPool)
    this.closePlanConfirm()
    wx.showToast({ title: '已生成建议，请点击“加入今天”', icon: 'none' })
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
      const days = Array.isArray(currentTrip.days) ? currentTrip.days : []
      const poolItems = Array.isArray(currentTrip.poolItems) ? currentTrip.poolItems.slice(0, 30) : []
      const fullCtx = days.map((d, di) => {
        const items = Array.isArray(d && d.items) ? d.items : []
        const header = `Day${di + 1}:`
        const body = items.length
          ? items.map((it, i) => `${i + 1}. ${it.time || ''} ${it.name}（${it.type || '景点'}）`).join('\n')
          : '（空）'
        return `${header}\n${body}`
      }).join('\n\n')
      const poolCtx = poolItems.length
        ? ('\n可选候选池（只能从中选择新增项）:\n' + poolItems.map((it, i) => `${i + 1}. ${it.name}|refId=${it.refId || ''}|type=${it.type || 'spot'}`).join('\n'))
        : '\n可选候选池为空：可从 posts 中选择真实存在景点，但必须给出可查询名称。'
      const rule = `你正在处理全行程（所有天）。仅优化后续未完成项，不修改已完成项。请先用自然语言给出简短调整说明（2-4行，给用户直接阅读）。随后单独输出一行：[ACTION]: JSON数组。ACTION 元素为 {"op":"remove|add","day":1-5或"DayX","name":"景点名","refId":"可选","time":"可选","type":"spot|activity|hotel|food"}。若未提供 day，默认当前 Day${activeDayIndex + 1}。当用户说“删除上午/下午/晚上行程”时，必须按命中的全部景点逐条输出多个 remove（不要只输出1条）。禁止虚构景点，优先使用候选池名称。禁止只输出 JSON。`
      const ctx = `行程《${currentTrip.title || '我的行程'}》全量信息：\n${fullCtx}`
      const res = await wx.cloud.callFunction({
        name: 'aiChat',
        data: { messages: [{ role: 'system', content: `你是旅行行程助手。${ctx}${poolCtx}\n${rule}` }, ...msgs] }
      })
      const reply = (res.result && res.result.reply) || 'AI暂时无法响应'
      const parsedActions = this.extractAiActionsFromReply(reply)
      const pending = (Array.isArray(parsedActions) ? parsedActions : [])
        .filter(it => this.isValidAiActionItem(it))
        .map((it, idx) => {
          const intent = this.parseAiActionIntent(it.name || it.title || '')
          const dayIndex = this.normalizeAiActionDay(it, activeDayIndex, days.length || 5)
          return {
            name: intent.name,
            op: it.op || intent.op,
            dayIndex,
            day: dayIndex + 1,
            time: String(it.time || '').trim(),
            type: this.normalizeAiActionType(it.type || 'spot'),
            description: String(it.description || '').trim(),
            refId: String(it.refId || '').trim(),
            source: 'ai_adjust',
            _joinedByUser: true,
            _aiActionIdx: idx
          }
        })
        .filter(it => !!it.name)
      console.log('[AI调整解析]', {
        rawLength: String(reply || '').length,
        parsedCount: Array.isArray(parsedActions) ? parsedActions.length : 0,
        pendingCount: pending.length
      })

      const cleanReply = this.cleanAiReplyText(reply)
      const finalReply = (!this.isLikelyJsonOnlyReply(cleanReply) && cleanReply)
        ? cleanReply
        : this.buildAiActionPreview(pending)
      this.setData({
        aiMessages: [...msgs, { role: 'assistant', content: finalReply }],
        aiPendingAction: pending,
        aiLoading: false
      })
    } catch (e) {
      console.error('aiChat失败详情:', e)
      const em = (e && (e.errMsg || e.message)) ? String(e.errMsg || e.message) : '未知错误'
      const hint = `抱歉，AI助手暂时无法响应。\n错误：${em.slice(0, 120)}`
      this.setData({ aiMessages: [...msgs, { role: 'assistant', content: hint }], aiLoading: false })
      wx.showToast({ title: 'AI调用失败，请看控制台', icon: 'none' })
    }
  },

  async applyAiPendingAction() {
    const { currentTrip, activeDayIndex, aiPendingAction } = this.data
    if (!currentTrip || !Array.isArray(aiPendingAction) || !aiPendingAction.length) {
      wx.showToast({ title: '暂无可应用的调整', icon: 'none' })
      return
    }

    const t = JSON.parse(JSON.stringify(currentTrip))
    if (!Array.isArray(t.days)) t.days = []

    const maxDays = Math.max(1, t.days.length || 5)
    const pendingItems = aiPendingAction
      .map((it) => {
        const intent = this.parseAiActionIntent(it.name || '')
        const dayIndex = this.normalizeAiActionDay(it, activeDayIndex, maxDays)
        return {
          ...it,
          name: intent.name,
          op: it.op || intent.op || 'add',
          dayIndex,
          day: dayIndex + 1
        }
      })
      .filter(it => this.isValidAiActionItem(it))

    if (!pendingItems.length) {
      wx.showToast({ title: '未识别到有效景点调整项', icon: 'none' })
      return
    }

    let removedCount = 0
    let addedCount = 0
    let droppedCount = 0
    const removeTargets = []

    for (let d = 0; d < maxDays; d++) {
      if (!t.days[d]) t.days[d] = { day: d + 1, title: '', tips: [], items: [] }
      const day = t.days[d]
      const oldItems = Array.isArray(day.items) ? day.items : []
      const dayActions = pendingItems.filter(it => Number(it.dayIndex) === d)
      if (!dayActions.length) continue

      const removeKeys = new Set(
        dayActions
          .filter(it => it.op === 'remove')
          .map(it => this.normalizeSpotNameForLookup(it.name))
          .filter(Boolean)
      )
      removeTargets.push(...Array.from(removeKeys).map(n => `Day${d + 1}:${n}`))
      const removeKeyList = Array.from(removeKeys)
      const removeScopes = Array.from(new Set(
        dayActions
          .filter(it => it.op === 'remove')
          .map(it => this.parseRemoveScopeKeyword(it.name))
          .filter(Boolean)
      ))

      const remained = oldItems.filter((it, idx) => {
        const key = this.normalizeSpotNameForLookup(it.name || '')
        const matched = removeKeyList.some(rk => this.isSpotNameLikelyMatch(rk, key))
        const period = this.inferItemDayPeriod(it, idx)
        const matchedByScope = removeScopes.includes(period)
        if (!matched && !matchedByScope) return true
        if (String(it.status || '').toLowerCase() === 'completed') return true
        return false
      })
      removedCount += Math.max(0, oldItems.length - remained.length)

      const addItemsRaw = dayActions.filter(it => it.op !== 'remove')
      const merged = addItemsRaw.map((it, idx) => ({
        id: it.id || it.refId || `ai_adjust_${Date.now()}_${d}_${idx}`,
        name: it.name || '未命名行程',
        time: it.time || '',
        period: it.time || '',
        type: this.normalizeAiActionType(it.type || 'spot'),
        refId: it.refId || '',
        description: it.description || '',
        shortDescription: this.extractFirstSentence(it.description || ''),
        source: 'ai',
        status: 'planned',
        _joinedByUser: true,
        _joinAction: 'ai_adjust_apply',
        _joinedAt: new Date().toISOString(),
        day: d + 1,
        dayIndex: d
      }))

      const existedKeys = new Set(remained.map(it => this.normalizeSpotNameForLookup(it.name || '')).filter(Boolean))
      const dedupAdds = merged.filter(it => {
        const k = this.normalizeSpotNameForLookup(it.name || '')
        if (!k || existedKeys.has(k)) return false
        existedKeys.add(k)
        return true
      })

      const enhancedAdds = dedupAdds.length ? await this.enhanceItemsWithSpotImages(dedupAdds) : []
      const finalAdds = Array.isArray(enhancedAdds) && enhancedAdds.length ? enhancedAdds : dedupAdds

      const validatedAdds = finalAdds.filter((it) => {
        const hasName = !!String(it.name || '').trim()
        if (!hasName) return false
        const ref = String(it.refId || '').trim()
        const hasKnownRef = !!ref && !/^ai_adjust_/i.test(ref)
        const hasVisual = !!(it.image || it.cover || it.img)
        const hasDesc = !!(it.shortDescription || it.description)
        if (hasKnownRef || hasVisual || hasDesc) return true
        return true
      })

      droppedCount += (finalAdds.length - validatedAdds.length)
      addedCount += validatedAdds.length
      day.items = [...remained, ...validatedAdds]
    }

    if (removedCount === 0 && addedCount === 0) {
      wx.showToast({ title: '未识别到可用景点，请更换表述', icon: 'none' })
      return
    }

    this.setData({ currentTrip: t, aiPendingAction: [] })
    await this.saveTrip(t)

    const statText = `已应用：删除${removedCount}项，新增${addedCount}项${droppedCount > 0 ? `，过滤${droppedCount}项` : ''}`
    wx.showToast({
      title: statText.length > 30 ? '已应用AI调整（见控制台）' : statText,
      icon: 'none'
    })
    console.log('[AI调整统计]', { removedCount, addedCount, droppedCount, removeTargets })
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
          const restTripList = (this.data.tripList || []).filter(it => it && it._id !== currentTrip._id)
          this.setData({
            tripList: restTripList,
            currentTrip: restTripList[0] || null,
            currentTripId: restTripList[0] ? restTripList[0]._id : '',
            activeDayIndex: 0
          })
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
    const pool = Array.isArray(this.data.globalPoolItems) ? this.data.globalPoolItems : (Array.isArray(t.poolItems) ? t.poolItems : [])
    const existingRef = new Set(pool.map(it => it.refId))

    const toAdd = selected.filter(s => !existingRef.has(s.id))
    const appendItems = []
    for (let i = 0; i < toAdd.length; i++) {
      const s = toAdd[i]
      const kind = s.category === '餐饮' ? 'food' : s.category === '住宿' ? 'hotel' : 'spot'
      const img = s.cover || ''
      try {
        const addRes = await db.collection('trip_plans').add({
          data: {
            spotId: String(s.id),
            spotRefId: String(s.id),
            name: s.name,
            type: kind,
            intro: '',
            image: img,
            images: img ? [img] : [],
            source: 'trip_manual_pick',
            status: 'active',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        })
        const pid = addRes._id
        appendItems.push({
          id: `plan_${pid}`,
          _planId: pid,
          refId: String(s.id),
          name: s.name,
          type: kind,
          description: '',
          shortDescription: '',
          image: img,
          cover: img,
          source: 'trip_manual_pick',
          status: 'pool',
          createdAt: new Date(),
          _sourceLabel: '手动'
        })
      } catch (e) {
        console.error('写入 trip_plans 失败:', e)
      }
    }

    t.poolItems = this.mergePoolItems(pool, appendItems)
    this.setData({ currentTrip: t, showAddSpot: false, selectedSpotIds: {}, selectedSpotCount: 0 })
    await this.saveTrip(t)
    this.syncGlobalPoolItems(t.poolItems)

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
