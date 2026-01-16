// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const {
    targetId,
    targetType,  // spot/hotel/product
    rating,
    content,
    images = []
  } = event
  
  try {
    // 获取用户信息
    let userName = '匿名用户'
    let userAvatar = '/images/panda.png'
    
    // 尝试从users集合获取用户信息
    if (wxContext.OPENID) {
      try {
        const userResult = await db.collection('userProfiles')
          .where({
            _openid: wxContext.OPENID
          })
          .get()
        
        if (userResult.data.length > 0) {
          userName = userResult.data[0].nickName || '匿名用户'
          userAvatar = userResult.data[0].avatarUrl || '/images/panda.png'
        }
      } catch (err) {
        console.log('获取用户信息失败，使用默认值', err)
      }
    }
    
    // 创建评价数据
    const reviewData = {
      targetId: String(targetId),
      targetType,
      userId: wxContext.OPENID,
      userName,
      userAvatar,
      rating,
      content,
      images,
      likes: 0,
      createTime: new Date()
    }
    
    const result = await db.collection('reviews').add({
      data: reviewData
    })
    
    return {
      success: true,
      data: {
        reviewId: result._id
      }
    }
  } catch (error) {
    console.error('addReview error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

