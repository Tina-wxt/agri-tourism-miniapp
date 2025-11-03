// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { targetId, targetType, page = 1, pageSize = 10 } = event
  
  try {
    const query = db.collection('reviews').where({
      targetId: String(targetId),
      targetType
    })
    
    const countResult = await query.count()
    const total = countResult.total
    
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 计算平均评分
    let averageScore = 0
    if (result.data.length > 0) {
      const totalScore = result.data.reduce((sum, item) => sum + item.rating, 0)
      averageScore = (totalScore / result.data.length).toFixed(1)
    }
    
    return {
      success: true,
      data: {
        list: result.data,
        total,
        averageScore: parseFloat(averageScore),
        page,
        pageSize
      }
    }
  } catch (error) {
    console.error('getReviews error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

