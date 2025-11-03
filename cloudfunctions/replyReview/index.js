// 云函数：回复评价
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { reviewId, spotId, content, userName } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    if (!content || !content.trim()) {
      return {
        success: false,
        message: '回复内容不能为空'
      }
    }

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
    const replies = review.replies || []

    // 创建回复对象
    const newReply = {
      userId: userId,
      userName: userName || '匿名用户',
      content: content.trim(),
      time: new Date()
    }

    replies.push(newReply)

    // 更新数据库
    await db.collection('spot_reviews')
      .doc(reviewId)
      .update({
        data: {
          replies: replies,
          updateTime: new Date()
        }
      })

    return {
      success: true,
      data: newReply
    }
  } catch (error) {
    console.error('回复失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

