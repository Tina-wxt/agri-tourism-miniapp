// 云函数：评论动态
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { postId, content, replyTo, replyToUser } = event
  
  try {
    // 1. 参数验证
    if (!postId || !content) {
      return {
        success: false,
        message: '参数错误'
      }
    }
    
    if (content.trim().length === 0) {
      return {
        success: false,
        message: '评论内容不能为空'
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
    
    const userInfo = userResult.data[0]
    
    // 3. 检查动态是否存在
    const postResult = await db.collection('posts')
      .doc(postId)
      .get()
    
    if (!postResult.data) {
      return {
        success: false,
        message: '动态不存在'
      }
    }
    
    // 4. 创建评论
    const commentData = {
      postId: postId,
      userId: userInfo._id,
      userName: userInfo.nickName,
      userAvatar: userInfo.avatarUrl,
      content: content.trim(),
      replyTo: replyTo || null,
      replyToUser: replyToUser || null,
      likes: 0,
      status: 'active',
      createTime: db.serverDate()
    }
    
    const addResult = await db.collection('postComments').add({
      data: commentData
    })
    
    // 5. 更新动态的评论数
    await db.collection('posts')
      .doc(postId)
      .update({
        data: {
          comments: _.inc(1)
        }
      })
    
    return {
      success: true,
      message: '评论成功',
      data: {
        commentId: addResult._id,
        comment: commentData
      }
    }
    
  } catch (error) {
    console.error('评论失败:', error)
    return {
      success: false,
      message: '评论失败：' + error.message
    }
  }
}
