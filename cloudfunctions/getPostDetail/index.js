// 云函数：获取动态详情
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { postId } = event
  
  try {
    // 1. 参数验证
    if (!postId) {
      return {
        success: false,
        message: '参数错误：缺少动态ID'
      }
    }
    
    // 2. 获取动态详情
    const postResult = await db.collection('posts')
      .doc(postId)
      .get()
    
    if (!postResult.data) {
      return {
        success: false,
        message: '动态不存在或已删除'
      }
    }
    
    const post = postResult.data
    
    // 3. 增加浏览数
    await db.collection('posts')
      .doc(postId)
      .update({
        data: {
          views: _.inc(1)
        }
      })
    
    post.views = (post.views || 0) + 1
    
    // 4. 获取用户信息
    let currentUserId = null
    if (wxContext.OPENID) {
      const userResult = await db.collection('userProfiles')
        .where({ _openid: wxContext.OPENID })
        .get()
      if (userResult.data.length > 0) {
        currentUserId = userResult.data[0]._id
      }
    }
    
    // 5. 判断当前用户是否已点赞
    const isLiked = currentUserId ? post.likedUsers.includes(currentUserId) : false
    
    // 6. 获取评论列表
    const commentsResult = await db.collection('postComments')
      .where({
        postId: postId,
        status: 'active'
      })
      .orderBy('createTime', 'asc')
      .limit(100)
      .get()
    
    return {
      success: true,
      data: {
        post: {
          ...post,
          isLiked: isLiked
        },
        comments: commentsResult.data
      }
    }
    
  } catch (error) {
    console.error('获取动态详情失败:', error)
    return {
      success: false,
      message: '获取失败：' + error.message
    }
  }
}
