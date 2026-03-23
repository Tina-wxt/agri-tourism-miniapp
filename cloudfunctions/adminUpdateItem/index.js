const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { collection, id, data = {} } = event

  if (!collection || !id) {
    return { success: false, message: '缺少 collection 或 id' }
  }

  const idStr = String(id)
  const isNumericId = /^\d+$/.test(idStr)
  const updateData = {
    ...data,
    updatedAt: new Date()
  }

  try {
    // 1) 优先按 _id 更新
    const direct = await db.collection(collection).doc(idStr).update({ data: updateData })
    if (direct && direct.stats && direct.stats.updated > 0) {
      return { success: true, by: '_id' }
    }
  } catch (error) {
    // 忽略，进入兜底逻辑
  }

  // 2) 兜底：按 id / legacyId 查到 _id 再更新
  try {
    const candidateValues = isNumericId ? [idStr, Number(idStr)] : [idStr]

    for (const value of candidateValues) {
      const foundById = await db.collection(collection).where({ id: value }).limit(1).get()
      if (foundById.data && foundById.data.length > 0) {
        const targetId = foundById.data[0]._id
        const res = await db.collection(collection).doc(targetId).update({ data: updateData })
        if (res && res.stats && res.stats.updated > 0) {
          return { success: true, by: 'id' }
        }
      }

      const foundByLegacyId = await db.collection(collection).where({ legacyId: value }).limit(1).get()
      if (foundByLegacyId.data && foundByLegacyId.data.length > 0) {
        const targetId = foundByLegacyId.data[0]._id
        const res = await db.collection(collection).doc(targetId).update({ data: updateData })
        if (res && res.stats && res.stats.updated > 0) {
          return { success: true, by: 'legacyId' }
        }
      }
    }

    return { success: false, message: `未找到可更新记录: ${idStr}` }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
