const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { collection, id } = event

  if (!collection || !id) {
    return { success: false, message: '缺少 collection 或 id' }
  }

  const idStr = String(id)
  const isNumericId = /^\d+$/.test(idStr)

  try {
    // 1) 优先按 _id 删除（云数据库主键）
    const direct = await db.collection(collection).doc(idStr).remove()
    if (direct && direct.stats && direct.stats.removed > 0) {
      return { success: true, by: '_id' }
    }
  } catch (error) {
    // 忽略，进入兜底查询
  }

  // 2) 兜底：部分历史数据使用 id/legacyId 字段（兼容字符串/数字）
  try {
    const candidateValues = isNumericId ? [idStr, Number(idStr)] : [idStr]

    for (const value of candidateValues) {
      const findById = await db.collection(collection).where({ id: value }).limit(1).get()
      if (findById.data && findById.data.length > 0) {
        const rm = await db.collection(collection).doc(findById.data[0]._id).remove()
        if (rm && rm.stats && rm.stats.removed > 0) {
          return { success: true, by: 'id' }
        }
      }

      const findByLegacyId = await db.collection(collection).where({ legacyId: value }).limit(1).get()
      if (findByLegacyId.data && findByLegacyId.data.length > 0) {
        const rm = await db.collection(collection).doc(findByLegacyId.data[0]._id).remove()
        if (rm && rm.stats && rm.stats.removed > 0) {
          return { success: true, by: 'legacyId' }
        }
      }
    }

    return { success: false, message: `未找到可删除记录: ${idStr}` }
  } catch (fallbackError) {
    return { success: false, message: fallbackError.message }
  }
}
