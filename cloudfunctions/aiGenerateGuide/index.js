// index.js - 云函数内调用 DeepSeek，单次调用，双轨输出：guide + structuredPlan
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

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

exports.main = async (event) => {
  const {
    depart = '外地', dest = '普宁', days = 2, adults = 2, children = 0,
    noBudget = true, budgetMin = '', budgetMax = '',
    prefTags = [], spots = [], selectedPlanPool = [], freeText = ''
  } = event || {}

  const apiKey = process.env.DEEPSEEK_API_KEY
  const selectedPoolNorm = normalizeSelectedPool(selectedPlanPool)
  const selectedPoolNames = selectedPoolNorm.map(function (it) { return it.name }).join('、')

  if (!apiKey) {
    return {
      success: false,
      error: '未配置DEEPSEEK_API_KEY',
      funcVersion: 'deepseek-v3.2-dual-v2-fast',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames
    }
  }

  const peopleDesc = adults + '成人' + (children > 0 ? children + '儿童' : '')
  const budgetDesc = noBudget ? '不限预算' : ('人均' + budgetMin + '-' + budgetMax + '元')
  const tagNames = (Array.isArray(prefTags) ? prefTags : []).filter(function (t) { return t && t.on }).map(function (t) { return t.name }).filter(Boolean).join('、') || '综合游览'
  const selectedSpotNames = (Array.isArray(spots) ? spots : []).filter(function (s) { return s && s.on }).map(function (s) { return s.name }).filter(Boolean).join('、')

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
    selectedPoolNorm.length ? `必须优先使用候选池：\n${selectedPoolBlock}` : '候选池为空，可按偏好规划。',
    selectedSpotNames ? `偏好页勾选景点：${selectedSpotNames}` : '偏好页勾选景点：无',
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

    const json = extractJson(text)
    if (!json) {
      return {
        success: true,
        guide: sanitizeText(text) || 'AI已返回，但未解析出结构化数据。',
        structuredPlan: null,
        parseFailed: true,
        funcVersion: 'deepseek-v3.2-dual-v2-fast',
        selectedPoolCount: selectedPoolNorm.length,
        selectedPoolNames
      }
    }

    const normalizedPlan = normalizeStructuredPlan(json, days, selectedPoolNorm)
    const structuredPlan = alignItemsToSelectedPool(normalizedPlan, selectedPoolNorm)
    const guide = sanitizeText(json.guide || '') || guideFromStructured(structuredPlan)

    return {
      success: true,
      guide,
      structuredPlan,
      parseFailed: false,
      funcVersion: 'deepseek-v3.2-dual-v2-fast',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames
    }
  } catch (err) {
    return {
      success: true,
      guide: '本次AI响应超时，已触发降级展示。请稍后重试。',
      structuredPlan: null,
      error: err && err.message ? err.message : 'DeepSeek调用失败',
      parseFailed: true,
      funcVersion: 'deepseek-v3.2-dual-v2-fast',
      selectedPoolCount: selectedPoolNorm.length,
      selectedPoolNames
    }
  }
}
