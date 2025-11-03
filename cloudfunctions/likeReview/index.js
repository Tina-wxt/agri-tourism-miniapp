// 云函数：点赞/取消点赞评价
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { reviewId, spotId, action } = event // action: 'like' 或 'unlike'
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    // 查找评价
    const reviewResult = await db.collection('spot_reviews')
      .where({
        _id: reviewId,
        spotId: spotId
      })
      .get()

    if (reviewResult.data.length === 0) {
      return {
        success: false,
        message: '评价不存在'
      }
    }

    const review = reviewResult.data[0]
    let likes = review.likes || 0
    let likedUsers = review.likedUsers || []

    if (action === 'like') {
      // 点赞
      if (!likedUsers.includes(userId)) {
        likes += 1
        likedUsers.push(userId)
      }
    } else if (action === 'unlike') {
      // 取消点赞
      if (likedUsers.includes(userId)) {
        likes = Math.max(0, likes - 1)
        likedUsers = likedUsers.filter(id => id !== userId)
      }
    }

    // 更新数据库
    await db.collection('spot_reviews')
      .doc(reviewId)
      .update({
        data: {
          likes: likes,
          likedUsers: likedUsers,
          updateTime: new Date()
        }
      })

    return {
      success: true,
      data: {
        likes: likes,
        isLiked: likedUsers.includes(userId)
      }
    }
  } catch (error) {
    console.error('点赞失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

