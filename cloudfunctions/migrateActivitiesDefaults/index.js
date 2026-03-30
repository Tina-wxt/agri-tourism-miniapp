const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 批量为 activities 旧数据补默认字段
 * - activityType: guide
 * - bizCategory: 文旅活动
 * - sourceModule: guide
 * - isHomeFarmPackage: false
 */
exports.main = async (event) => {
  const { dryRun = false, limit = 1000 } = event || {}

  try {
    const res = await db.collection('activities')
      .where({
        activityType: _.exists(false)
      })
      .limit(Math.min(Number(limit) || 1000, 1000))
      .get()

    const list = res.data || []
    if (dryRun) {
      return {
        success: true,
        dryRun: true,
        total: list.length,
        ids: list.map(item => item._id)
      }
    }

    let successCount = 0
    let failCount = 0
    const errors = []

    for (const item of list) {
      try {
        await db.collection('activities').doc(item._id).update({
          data: {
            activityType: 'guide',
            bizCategory: '文旅活动',
            sourceModule: 'guide',
            isHomeFarmPackage: false,
            updatedAt: new Date()
          }
        })
        successCount += 1
      } catch (err) {
        failCount += 1
        errors.push({ id: item._id, message: err.message })
      }
    }

    return {
      success: true,
      total: list.length,
      successCount,
      failCount,
      errors
    }
  } catch (error) {
    return {
      success: false,
      message: error.message
    }
  }
}
