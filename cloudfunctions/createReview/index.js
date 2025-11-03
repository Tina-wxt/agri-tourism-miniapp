// 云函数：创建评价
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { spotId, spotName, rating, content, images, userName, avatar } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    if (!content || !content.trim()) {
      return {
        success: false,
        message: '评价内容不能为空'
      }
    }

    // 创建评价记录
    const reviewData = {
      spotId: spotId,
      spotName: spotName,
      userId: userId,
      userName: userName || '匿名用户',
      avatar: avatar || '/images/panda.png',
      rating: rating || 5,
      content: content.trim(),
      images: images || [],
      likes: 0,
      likedUsers: [],
      replies: [],
      createTime: new Date(),
      updateTime: new Date()
    }

    const result = await db.collection('spot_reviews').add({
      data: reviewData
    })

    return {
      success: true,
      data: {
        _id: result._id,
        ...reviewData
      }
    }
  } catch (error) {
    console.error('创建评价失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

