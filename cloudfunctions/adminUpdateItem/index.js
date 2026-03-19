const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { collection, id, data = {} } = event

  if (!collection || !id) {
    return { success: false, message: '缺少 collection 或 id' }
  }

  const updateData = {
    ...data,
    updatedAt: new Date()
  }

  try {
    await db.collection(collection).doc(id).update({ data: updateData })
    return { success: true }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
