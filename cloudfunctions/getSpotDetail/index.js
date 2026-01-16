// 云函数：获取景点详情
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { spotId } = event

  try {
    if (!spotId) {
      return {
        success: false,
        message: '景点ID不能为空'
      }
    }

    // 获取景点详情
    const result = await db.collection('scenic')
      .doc(spotId)
      .get()

    if (!result.data) {
      return {
        success: false,
        message: '景点不存在'
      }
    }

    return {
      success: true,
      data: result.data
    }
  } catch (error) {
    console.error('获取景点详情失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}
