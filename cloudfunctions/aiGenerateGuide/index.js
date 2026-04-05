// index.js - 云函数内调用 DeepSeek，单次调用，双轨输出：guide + structuredPlan
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function normalizeSelectedPool(list) {
  return (Array.isArray(list) ? list : []).map(function (it) {
    return {
      id: String(it.id || it._id || it.spotRefId || ''),
      refId: String(it.refId || it.spotRefId || it.spotId || it.id || it._id || ''),
      name: String(it.name || '').trim(),
      type: String(it.type || 'spot').trim(),
      town: String(it.town || '').trim(),
      description: String(it.description || it.intro || '').trim(),
      latitude: Number(it.preciseLatitude || it.latitude || 0),
      longitude: Number(it.preciseLongitude || it.longitude || 0),
      image: String(it.image || (Array.isArray(it.images) && it.images[0]) || '').trim()
    }
  }).filter(function (it) { return !!it.name })
}

function normalizeTownText(t) {
  return String(t || '').replace(/\s+/g, '').replace(/[省市区县镇乡街道]/g, '')
}

function isLikelyScenicName(name) {
  const n = String(name || '').trim()
  if (!n) return false
  // 过滤明显“活动动作词”，避免把 AI 编的体验项当作景点
  if (/(泛舟|漫步|探访|体验|摄影|打卡|夜游|观演|课堂|手作|DIY)/.test(n)) return false
  // 倾向保留地标类名称
  if (/(寺|祠|庙|宫|古镇|古寨|古村|公园|广场|文化馆|博物馆|故居|景区|入口|牌坊|书院|祖厅|宗祠|湿地|水库|山|湖|桥|塔)/.test(n)) return true
  // 名称过短且无地标关键词，判为不稳定
  if (n.length <= 3) return false
  return true
}

async function fetchPostSpotsByTowns(townNames, days) {
  const targetCount = Math.max(4, Math.min(30, Number(days || 1) * 5))
  let rows = []
  try {
    const res = await db.collection('posts').orderBy('createTime', 'desc').limit(800).get()
    rows = res.data || []
  } catch (e) {
    console.error('fetchPostSpotsByTowns fail', e)
    return []
  }

  // 兼容历史数据：status 缺失也算可用，仅过滤明确删除态
  rows = rows.filter(function (it) {
    const s = String(it && it.status || '').toLowerCase()
    return !s || s === 'active' || s === 'published' || s === 'normal'
  })

  const selectedTownKeys = (Array.isArray(townNames) ? townNames : []).map(normalizeTownText).filter(Boolean)

  function toPool(listRows, needTownMatch) {
    const seen = {}
    const out = []
    listRows.forEach(function (it) {
      const name = String(it.spotName || it.relatedName || it.title || it.name || '').trim()
      if (!name || seen[name] || !isLikelyScenicName(name)) return

      const postTownRaw = String(it.town || it.area || it.region || '')
      const postTownKey = normalizeTownText(postTownRaw)
      const textTownKey = normalizeTownText((it.content || '') + ' ' + (it.description || '') + ' ' + (it.intro || ''))

      if (needTownMatch && selectedTownKeys.length) {
        const townHit = selectedTownKeys.some(function (k) {
          return (postTownKey && postTownKey.indexOf(k) !== -1) || (textTownKey && textTownKey.indexOf(k) !== -1)
        })
        if (!townHit) return
      }

      seen[name] = true
      const rawType = String(it.relatedType || it.type || 'spot').toLowerCase()
      const normType = (rawType === 'activity' || rawType === 'hotel' || rawType === 'stay' || rawType === 'product') ? rawType : 'spot'
      out.push({
        id: String(it.relatedId || it._id || it.id || name),
        refId: String(it.relatedId || it._id || it.id || name),
        name,
        type: normType,
        town: postTownRaw,
        description: String(it.intro || it.description || it.desc || it.content || ''),
        image: String((Array.isArray(it.images) && it.images[0]) || it.image || it.cover || '')
      })
    })
    return out
  }

  let pool = toPool(rows, true)
  // 镇字段脏/缺失时兜底：回退全量，保证不会“0 景点”
  if (!pool.length) pool = toPool(rows, false)

  return pool.slice(0, targetCount)
}

function callDeepSeek(apiKey, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload)
    const req = https.request({
      hostname: 'api.deepseek.com',
      path: '/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 45000
    }, (res) => {
      let raw = ''
      res.on('data', chunk => { raw += chunk })
      res.on('end', () => {
        try {
          const data = JSON.parse(raw || '{}')
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(data)
          else reject(new Error(`DeepSeek HTTP ${res.statusCode}: ${JSON.stringify(data).slice(0, 300)}`))
        } catch (e) {
          reject(new Error(`DeepSeek响应解析失败: ${e.message}`))
        }
      })
    })
    req.on('timeout', () => req.destroy(new Error('DeepSeek请求超时')))
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function extractJson(text) {
  const raw = String(text || '').trim()
  if (!raw) return null
  try { return JSON.parse(raw) } catch (e) {}
  const fenced = raw.match(/```json\s*([\s\S]*?)```/i) || raw.match(/```\s*([\s\S]*?)```/i)
  if (fenced && fenced[1]) {
    try { return JSON.parse(fenced[1].trim()) } catch (e) {}
  }
  const l = raw.indexOf('{')
  const r = raw.lastIndexOf('}')
  if (l !== -1 && r > l) {
    try { return JSON.parse(raw.slice(l, r + 1)) } catch (e) {}
  }
  return null
}

function sanitizeText(s) {
  return String(s || '')
    .replace(/\uFFFD+/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function trim65(s) {
  const t = sanitizeText(s)
  return t.length > 65 ? t.slice(0, 65) : t
}

function normalizeStructuredPlan(plan, fallbackDays, selectedPoolNorm) {
  const srcDays = Array.isArray(plan && plan.days) ? plan.days : []
  const days = srcDays.map((d, idx) => {
    const srcItems = Array.isArray(d.items) ? d.items : []
    const items = srcItems.map((it) => ({
      refId: sanitizeText(it.refId || it.spotRefId || it.id || ''),
      name: sanitizeText(it.name || ''),
      type: String(it.type || 'spot').toLowerCase() === 'activity' ? 'activity' : 'spot',
      period: sanitizeText(it.period || '上午'),
      durationText: sanitizeText(it.durationText || it.duration || '60分钟'),
      summary: trim65(it.summary || it.content || it.recommendation || ''),
      image: sanitizeText(it.image || ''),
      recommendation: sanitizeText(it.recommendation || '')
    })).filter(function (it) { return !!it.name })

    const tips = (Array.isArray(d.tips) ? d.tips : []).map(function (x) {
      return sanitizeText(x)
    }).filter(Boolean)

    return {
      day: Number(d.day || (idx + 1)),
      theme: sanitizeText(d.theme || `第${idx + 1}天`),
      items,
      tips
    }
  })

  while (days.length < Math.max(1, Number(fallbackDays || 1))) {
    const n = days.length + 1
    days.push({ day: n, theme: `第${n}天`, items: [], tips: [] })
  }

  if (days.length > 0 && (!Array.isArray(days[0].items) || days[0].items.length === 0)) {
    const fallbackItems = (Array.isArray(selectedPoolNorm) ? selectedPoolNorm : []).slice(0, 5).map((it, idx) => ({
      refId: sanitizeText(it.refId || it.id || ''),
      name: sanitizeText(it.name || ''),
      type: String(it.type || 'spot').toLowerCase() === 'activity' ? 'activity' : 'spot',
      period: idx <= 1 ? '上午' : (idx === 2 ? '中午' : (idx <= 4 ? '下午' : '晚上')),
      durationText: '60分钟',
      summary: trim65(it.description || `探访${it.name || '当地景点'}，感受在地风貌。`),
      image: sanitizeText(it.image || ''),
      recommendation: ''
    })).filter(function (it) { return !!it.name })
    if (fallbackItems.length > 0) {
      days[0].items = fallbackItems
      if (!days[0].theme) days[0].theme = '精选景点打卡'
    }
  }

  return { days }
}

function normalizeNameKey(name) {
  return String(name || '').replace(/[\s·•，。、“”‘’【】\(\)（）\-—_]/g, '').toLowerCase()
}

function alignItemsToSelectedPool(structuredPlan, selectedPoolNorm) {
  const pool = Array.isArray(selectedPoolNorm) ? selectedPoolNorm : []
  if (!pool.length) return structuredPlan

  const poolByKey = {}
  pool.forEach(function (it) {
    const key = normalizeNameKey(it.name)
    if (key && !poolByKey[key]) poolByKey[key] = it
  })

  let cursor = 0
  const usedRef = new Set()

  const days = (structuredPlan.days || []).map(function (d) {
    const items = (d.items || []).map(function (it) {
      const key = normalizeNameKey(it.name)
      let hit = null

      if (key && poolByKey[key]) {
        hit = poolByKey[key]
      } else {
        // 名称未命中候选池时，顺序补位，确保行程项都能映射到已选景点
        while (cursor < pool.length && usedRef.has(String(pool[cursor].refId || pool[cursor].id || ''))) {
          cursor += 1
        }
        if (cursor < pool.length) hit = pool[cursor]
      }

      if (!hit) return it

      const mappedRef = String(hit.refId || hit.id || '')
      if (mappedRef) usedRef.add(mappedRef)

      return Object.assign({}, it, {
        name: hit.name || it.name,
        refId: mappedRef || it.refId || '',
        type: hit.type || it.type || 'spot',
        image: hit.image || it.image || ''
      })
    })
    return Object.assign({}, d, { items })
  })

  return { days }
}

function guideFromStructured(plan) {
  const lines = []
  ;(plan.days || []).forEach(function (d) {
    lines.push(`## 第${d.day}天 主题：${d.theme || ''}`)
    const periodMap = { '上午': [], '中午': [], '下午': [], '晚上': [] }
    ;(d.items || []).forEach(function (it) {
      const p = periodMap[it.period] ? it.period : '上午'
      const extra = [it.durationText ? `建议停留${it.durationText}` : '', it.summary || ''].filter(Boolean).join('，')
      periodMap[p].push(`- ${it.name}${extra ? `（${extra}）` : ''}`)
    })
    ;['上午', '中午', '下午', '晚上'].forEach(function (p) {
      if (periodMap[p].length) {
        lines.push(`**${p}**`)
        periodMap[p].forEach(function (x) { lines.push(x) })
      }
    })
    if (d.tips && d.tips.length) {
      lines.push('**温馨提示**')
      d.tips.forEach(function (t, i) { lines.push(`${i + 1}. ${t}`) })
    }
    lines.push('')
  })
  return lines.join('\n').trim()
}

function buildPlanFromPool(totalDays, pool, townNames) {
  const days = Math.max(1, Number(totalDays || 1))
  const src = Array.isArray(pool) ? pool.filter(function (x) { return x && x.name }) : []
  const periods = ['上午', '中午', '下午', '晚上']
  const perDay = Math.max(2, Math.min(4, Math.ceil(src.length / days) || 2))
  const out = []
  let cursor = 0

  for (let d = 1; d <= days; d += 1) {
    const items = []
    for (let i = 0; i < perDay; i += 1) {
      if (!src.length) break
      const pick = src[cursor % src.length]
      cursor += 1
      items.push({
        refId: sanitizeText(pick.refId || pick.id || ''),
        name: sanitizeText(pick.name || ''),
        type: String(pick.type || 'spot').toLowerCase() === 'activity' ? 'activity' : 'spot',
        period: periods[i % periods.length],
        durationText: '60-90分钟',
        summary: trim65(pick.description || `探访${pick.name}，感受在地风貌。`),
        image: sanitizeText(pick.image || ''),
        recommendation: ''
      })
    }
    out.push({
      day: d,
      theme: (townNames && townNames[0] ? `${townNames[0]}在地体验` : `第${d}天行程`),
      items,
      tips: ['建议提前查看开放时间，错峰出行体验更佳。']
    })
  }

  return { days: out }
}

exports.main = async (event) => {
  const {
    depart = '外地', dest = '普宁', days = 2, adults = 2, children = 0,
    noBudget = true, budgetMin = '', budgetMax = '',
    prefTags = [], spots = [], selectedPlanPool = [], freeText = '',
    travelRhythm = 'moderate', selectedPeople = [], selectedPreferences = [], selectedTowns = [], selectedTownNames = []
  } = event || {}

  const apiKey = process.env.DEEPSEEK_API_KEY
  const selectedPoolNorm = normalizeSelectedPool(selectedPlanPool)
  const selectedPoolNames = selectedPoolNorm.map(function (it) { return it.name }).join('、')
  const townNames = (Array.isArray(selectedTownNames) && selectedTownNames.length)
    ? selectedTownNames
    : (Array.isArray(selectedTowns) ? selectedTowns : [])
  const postSpotNorm = await fetchPostSpotsByTowns(townNames, days)

  if (!apiKey) {
    return {
      success: false,
      error: '未配置DEEPSEEK_API_KEY',
      funcVersion: 'deepseek-v3.3-posts-server-side',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames
    }
  }

  const peopleDesc = adults + '成人' + (children > 0 ? children + '儿童' : '')
  const budgetDesc = noBudget ? '不限预算' : ('人均' + budgetMin + '-' + budgetMax + '元')
  const tagNames = (Array.isArray(prefTags) ? prefTags : []).filter(function (t) { return t && t.on }).map(function (t) { return t.name }).filter(Boolean).join('、') || '综合游览'
  const rhythmMap = { leisure: '休闲慢游', moderate: '适中充实', intensive: '紧凑高效' }
  const peopleMap = { family: '亲子游', couple: '情侣', friends: '朋友', solo: '独行', elderly: '银发族' }
  const preferenceMap = { classic: '经典路线', food: '吃吃喝喝', hidden: '小众探索', photo: '拍照出片', city: '城市烟火', nature: '自然风光', culture: '文艺历史', heritage: '非遗体验' }
  const peoplePrefDesc = (Array.isArray(selectedPeople) ? selectedPeople : []).map(function (k) { return peopleMap[k] || k }).filter(Boolean).join('、') || '未指定'
  const preferenceDesc = (Array.isArray(selectedPreferences) ? selectedPreferences : []).map(function (k) { return preferenceMap[k] || k }).filter(Boolean).join('、') || '未指定'
  const rhythmDesc = rhythmMap[travelRhythm] || '适中充实'

  const selectedPoolBlock = selectedPoolNorm.map(function (it, idx) {
    const town = it.town ? `，区域:${it.town}` : ''
    const desc = it.description ? `，说明:${it.description}` : ''
    return `${idx + 1}. ${it.name}【${it.type}】${town}${desc}`
  }).join('\n')

  const prompt = [
    '请返回严格JSON（不要解释、不要Markdown代码块）。',
    '同时在 json.guide 字段内放一段给游客阅读的自然语言攻略，控制在200-320字，避免过长。',
    'JSON格式：',
    '{"guide":"...","days":[{"day":1,"theme":"...","items":[{"name":"...","type":"spot|activity","period":"上午|中午|下午|晚上","durationText":"60分钟","summary":"不超过65字","image":"可空","recommendation":"可空"}],"tips":["...","...","..."]}]}',
    '硬性要求：days必须是数组且长度等于用户天数；每一天都要有items和tips数组；每个item的name不能为空；summary必须<=65字。',
    `出发地：${depart}`,
    `目的地：广东${dest}·南溪水乡`,
    `天数：${days}`,
    `同行：${peopleDesc}`,
    `预算：${budgetDesc}`,
    `偏好：${tagNames}`,
    `旅行节奏：${rhythmDesc}`,
    `出行人群偏好：${peoplePrefDesc}`,
    `旅行偏好标签：${preferenceDesc}`,
    townNames.length ? `用户选定镇：${townNames.join('、')}` : '用户选定镇：未指定',
    selectedPoolNorm.length ? `必须优先使用候选池：\n${selectedPoolBlock}` : '候选池为空。',
    postSpotNorm.length ? `必须仅从以下 post 列表中选择景点/活动并回填同名与 refId（禁止虚构新地点）：\n${postSpotNorm.map(function(it,idx){return (idx+1)+'. '+it.name+(it.town?('（'+it.town+'）'):'')+'【refId:'+String(it.refId||it.id||'')+'】'}).join('\n')}` : 'post筛选景点：无',
    freeText ? `用户补充：${freeText}` : '用户补充：无'
  ].join('\n')

  try {
    const dsRes = await callDeepSeek(apiKey, {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: '你是旅游规划助手，必须返回可解析JSON。' },
        { role: 'user', content: prompt }
      ],
      stream: false,
      temperature: 0.2,
      max_tokens: 1800
    })

    const text = dsRes && dsRes.choices && dsRes.choices[0] && dsRes.choices[0].message
      ? (dsRes.choices[0].message.content || '')
      : ''

    const effectivePool = selectedPoolNorm.length ? selectedPoolNorm : postSpotNorm
    if (!effectivePool.length) {
      return {
        success: false,
        error: '当前条件下未在 posts 集合中找到可用景点，请先完善 posts 的景点数据',
        parseFailed: true,
        funcVersion: 'deepseek-v3.5-hard-pool-lock',
        postSpotCount: 0
      }
    }

    const basePlan = buildPlanFromPool(days, effectivePool, townNames)
    const poolFirstPlan = alignItemsToSelectedPool(basePlan, effectivePool)

    const json = extractJson(text)
    if (!json) {
      return {
        success: true,
        guide: sanitizeText(text) || guideFromStructured(poolFirstPlan),
        structuredPlan: poolFirstPlan,
        parseFailed: true,
        funcVersion: 'deepseek-v3.5-hard-pool-lock',
        selectedPoolCount: selectedPoolNorm.length,
        selectedPoolNames,
        postSpotCount: postSpotNorm.length,
        postSpotPreview: postSpotNorm.slice(0, 10).map(function (x) { return { name: x.name, refId: x.refId, town: x.town, type: x.type } })
      }
    }

    const aiPlan = normalizeStructuredPlan(json, days, effectivePool)
    const alignedAiPlan = alignItemsToSelectedPool(aiPlan, effectivePool)
    const finalPlan = poolFirstPlan
    const guide = sanitizeText(json.guide || '') || guideFromStructured(finalPlan)

    return {
      success: true,
      guide,
      structuredPlan: finalPlan,
      parseFailed: false,
      funcVersion: 'deepseek-v3.5-hard-pool-lock',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames,
      postSpotCount: postSpotNorm.length,
      postSpotPreview: postSpotNorm.slice(0, 10).map(function (x) { return { name: x.name, refId: x.refId, town: x.town, type: x.type } })
    }
  } catch (err) {
    return {
      success: true,
      guide: '本次AI响应超时，已触发降级展示。请稍后重试。',
      structuredPlan: null,
      error: err && err.message ? err.message : 'DeepSeek调用失败',
      parseFailed: true,
      funcVersion: 'deepseek-v3.3-posts-server-side',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames
    }
  }
}
