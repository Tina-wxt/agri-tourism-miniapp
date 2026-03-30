const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

const templates = [
  {
    name: '中秋乌篷船巡游',
    data: {
      tags: ['传统', '文化', '节日'],
      time: '2024年9月15日 19:00-21:00',
      place: '大港码头',
      lat: 23.1475,
      lng: 111.5631,
      price: 68,
      participants: 45,
      maxParticipants: 60,
      status: 'enrolling',
      organizer: '南溪文旅局',
      contactPhone: '0663-2831234',
      description: '中秋佳节，乘坐传统乌篷船在南溪水乡巡游，欣赏两岸美景，体验岭南水乡文化。活动包含乌篷船巡游、赏月、品尝中秋美食等环节，感受传统节日的独特魅力。',
      schedule: [
        { time: '19:00-19:30', content: '大港码头集合签到' },
        { time: '19:30-20:30', content: '乌篷船巡游，欣赏水乡夜景' },
        { time: '20:30-21:00', content: '赏月、品尝中秋美食、互动游戏' },
        { time: '21:00', content: '活动结束，返回码头' }
      ],
      included: ['乌篷船巡游体验', '中秋特色美食', '活动保险', '纪念品一份'],
      notes: ['请提前15分钟到达大港码头', '建议穿着舒适的鞋子', '儿童需家长陪同', '如遇恶劣天气，活动可能延期']
    }
  },
  {
    name: '红松茸采摘节',
    data: {
      tags: ['采摘', '体验', '自然'],
      time: '2024年10月20日 09:00-16:00',
      place: '登峰村基地',
      lat: 23.1235,
      lng: 111.5412,
      price: 88,
      participants: 32,
      maxParticipants: 50,
      status: 'enrolling',
      organizer: '登峰村基地',
      contactPhone: '0663-2832345',
      description: '走进登峰村红松茸种植基地，亲手采摘新鲜红松茸，了解红松茸的种植技术和营养价值。活动包含基地参观、采摘体验、烹饪教学、品尝等环节，适合家庭亲子参与。',
      schedule: [
        { time: '09:00-09:30', content: '登峰村基地集合签到' },
        { time: '09:30-10:30', content: '基地参观，了解红松茸种植技术' },
        { time: '10:30-12:00', content: '红松茸采摘体验' },
        { time: '12:00-13:30', content: '午餐（农家特色）' },
        { time: '13:30-15:00', content: '红松茸烹饪教学与品尝' },
        { time: '15:00-16:00', content: '自由活动，购买农产品，活动结束' }
      ],
      included: ['红松茸采摘体验（可带走1斤）', '基地参观导览', '农家特色午餐', '红松茸烹饪教学', '活动保险'],
      notes: ['请提前15分钟到达登峰村基地', '建议穿着运动鞋和长袖衣服', '儿童需家长陪同', '采摘的红松茸可现场购买带走']
    }
  },
  {
    name: '潮剧表演',
    data: {
      tags: ['文化', '传统', '免费'],
      time: '每周六 19:30-21:30',
      place: '南溪文化广场',
      lat: 23.1455,
      lng: 111.5612,
      price: 0,
      participants: 120,
      maxParticipants: 200,
      status: 'enrolling',
      organizer: '南溪文化馆',
      contactPhone: '0663-2833456',
      description: '每周六晚上在南溪文化广场举办的传统潮剧表演，展示岭南传统戏曲文化。免费观看，欢迎广大市民和游客前来欣赏。',
      schedule: [
        { time: '19:30-20:00', content: '暖场表演' },
        { time: '20:00-21:00', content: '潮剧经典剧目演出' },
        { time: '21:00-21:30', content: '互动环节，合影留念' }
      ],
      included: ['免费观看表演', '文化体验'],
      notes: ['免费活动，无需报名', '建议提前到场，座位先到先得', '请保持现场秩序']
    }
  },
  {
    name: '龙舟竞渡',
    data: {
      tags: ['传统', '节日', '免费'],
      time: '端午节 14:00-17:00',
      place: '南溪水道',
      lat: 23.1420,
      lng: 111.5580,
      price: 0,
      participants: 300,
      maxParticipants: 500,
      status: 'enrolling',
      organizer: '南溪镇政府',
      contactPhone: '0663-2834567',
      description: '端午节传统龙舟竞渡活动，在南溪水道举行。观看精彩的龙舟比赛，体验传统节日氛围，感受岭南水乡文化。',
      schedule: [
        { time: '14:00-14:30', content: '开幕式' },
        { time: '14:30-16:00', content: '龙舟竞渡比赛' },
        { time: '16:00-16:30', content: '颁奖仪式' },
        { time: '16:30-17:00', content: '互动体验，活动结束' }
      ],
      included: ['免费观看比赛', '文化体验'],
      notes: ['免费活动，无需报名', '建议提前到场，选择最佳观看位置', '注意安全，不要靠近水边']
    }
  }
]

function isEmpty(value) {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

exports.main = async (event) => {
  const { dryRun = false } = event || {}

  try {
    let updated = 0
    let matched = 0
    const details = []

    for (const tpl of templates) {
      const res = await db.collection('activities').where({ name: tpl.name }).limit(1).get()
      const item = res.data && res.data[0]
      if (!item) {
        details.push({ name: tpl.name, status: 'not_found' })
        continue
      }
      matched += 1

      const updateData = {}
      Object.keys(tpl.data).forEach((key) => {
        if (isEmpty(item[key])) {
          updateData[key] = tpl.data[key]
        }
      })

      if (Object.keys(updateData).length === 0) {
        details.push({ name: tpl.name, status: 'skipped' })
        continue
      }

      if (!dryRun) {
        await db.collection('activities').doc(item._id).update({
          data: {
            ...updateData,
            updatedAt: new Date()
          }
        })
        updated += 1
      }
      details.push({ name: tpl.name, status: dryRun ? 'ready' : 'updated', fields: Object.keys(updateData) })
    }

    return {
      success: true,
      dryRun,
      matched,
      updated,
      details
    }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
