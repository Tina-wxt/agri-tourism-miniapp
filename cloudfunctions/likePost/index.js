// 云函数：点赞/取消点赞动态
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { postId, action } = event  // action: 'like' | 'unlike'
  
  try {
    // 1. 参数验证
    if (!postId || !action) {
      return {
        success: false,
        message: '参数错误'
      }
    }
    
    // 2. 获取用户信息
    const userResult = await db.collection('userProfiles')
      .where({ _openid: wxContext.OPENID })
      .get()
    
    if (userResult.data.length === 0) {
      return {
        success: false,
        message: '用户信息不存在，请先登录'
      }
    }
    
    const userId = userResult.data[0]._id
    
    // 3. 获取动态信息
    const postResult = await db.collection('posts')
      .doc(postId)
      .get()
    
    if (!postResult.data) {
      return {
        success: false,
        message: '动态不存在'
      }
    }
    
    const post = postResult.data
    const postOwnerId = post.userId
    
    // 4. 执行点赞/取消
    if (action === 'like') {
      // 检查是否已点赞
      if (post.likedUsers && post.likedUsers.includes(userId)) {
        return {
          success: false,
          message: '已经点过赞了',
          data: {
            likes: post.likes
          }
        }
      }
      
      // 点赞
      await db.collection('posts')
        .doc(postId)
        .update({
          data: {
            likes: _.inc(1),
            likedUsers: _.addToSet(userId)
          }
        })
      
      const newLikes = (post.likes || 0) + 1
      
      // 给动态作者增加积分（如果不是自己）
      if (userId !== postOwnerId) {
        await db.collection('userProfiles')
          .doc(postOwnerId)
          .update({
            data: {
              points: _.inc(1)
            }
          })
        
        await db.collection('pointsHistory').add({
          data: {
            userId: postOwnerId,
            type: 'like',
            amount: 1,
            description: '动态获得点赞',
            relatedId: postId,
            time: db.serverDate()
          }
        })
      }
      
      return {
        success: true,
        message: '点赞成功',
        data: {
          likes: newLikes,
          isLiked: true
        }
      }
      
    } else if (action === 'unlike') {
      // 检查是否已点赞
      if (!post.likedUsers || !post.likedUsers.includes(userId)) {
        return {
          success: false,
          message: '还没有点赞',
          data: {
            likes: post.likes
          }
        }
      }
      
      // 取消点赞
      await db.collection('posts')
        .doc(postId)
        .update({
          data: {
            likes: _.inc(-1),
            likedUsers: _.pull(userId)
          }
        })
      
      const newLikes = Math.max((post.likes || 0) - 1, 0)
      
      // 扣除动态作者积分（如果不是自己）
      if (userId !== postOwnerId) {
        await db.collection('userProfiles')
          .doc(postOwnerId)
          .update({
            data: {
              points: _.inc(-1)
            }
          })
      }
      
      return {
        success: true,
        message: '取消点赞',
        data: {
          likes: newLikes,
          isLiked: false
        }
      }
    } else {
      return {
        success: false,
        message: '操作类型错误'
      }
    }
    
  } catch (error) {
    console.error('点赞操作失败:', error)
    return {
      success: false,
      message: '操作失败：' + error.message
    }
  }
}
