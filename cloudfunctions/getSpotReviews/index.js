// 云函数：获取景点评价列表
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { spotId, pageSize = 20, pageNum = 1 } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    // 获取评价列表
    const result = await db.collection('spot_reviews')
      .where({
        spotId: spotId
      })
      .orderBy('createTime', 'desc')
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .get()

    // 标记用户已点赞的评价
    const reviews = result.data.map(review => {
      const likedUsers = review.likedUsers || []
      return {
        ...review,
        isLiked: likedUsers.includes(userId),
        likedUsers: undefined // 不返回点赞用户列表给前端
      }
    })

    // 计算平均分
    let averageScore = 0
    if (reviews.length > 0) {
      const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0)
      averageScore = parseFloat((totalRating / reviews.length).toFixed(1))
    }

    return {
      success: true,
      data: {
        reviews: reviews,
        stats: {
          averageScore: averageScore,
          totalCount: reviews.length
        }
      }
    }
  } catch (error) {
    console.error('获取评价失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

