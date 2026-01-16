// 云函数：创建打卡动态
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { 
    content,        // 文字内容
    images,         // 图片数组
    rating,         // 评分 1-5
    relatedType,    // 'spot' | 'product'
    relatedId,      // 景点/商品ID
    relatedName,    // 景点/商品名称
    relatedImage,   // 封面图
    checkInId       // 打卡记录ID（可选）
  } = event
  
  try {
    // 1. 参数验证
    if (!content || content.trim().length < 10) {
      return {
        success: false,
        message: '内容至少需要10个字哦～'
      }
    }
    
    if (!images || images.length === 0) {
      return {
        success: false,
        message: '请至少上传1张图片'
      }
    }
    
    if (images.length > 9) {
      return {
        success: false,
        message: '最多只能上传9张图片'
      }
    }
    
    if (!relatedType || !relatedId || !relatedName) {
      return {
        success: false,
        message: '请选择关联的景点或商品'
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
    
    // 3. 创建动态
    const postData = {
      userId: userInfo._id,
      userName: userInfo.nickName,
      userAvatar: userInfo.avatarUrl,
      content: content.trim(),
      images: images,
      rating: rating || null,
      relatedType: relatedType,
      relatedId: relatedId,
      relatedName: relatedName,
      relatedImage: relatedImage || null,
      likes: 0,
      likedUsers: [],
      comments: 0,
      views: 0,
      status: 'active',
      isTop: false,
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
    
    const addResult = await db.collection('posts').add({
      data: postData
    })
    
    const postId = addResult._id
    const points = 5 // 发布动态积分
    
    // 4. 更新用户积分
    await db.collection('userProfiles')
      .where({ _openid: wxContext.OPENID })
      .update({
        data: {
          points: _.inc(points)
        }
      })
    
    // 5. 记录积分历史
    await db.collection('pointsHistory').add({
      data: {
        userId: userInfo._id,
        type: 'post',
        amount: points,
        description: '发布打卡动态',
        relatedId: postId,
        time: db.serverDate()
      }
    })
    
    // 6. 如果有打卡记录ID，更新打卡记录
    if (checkInId) {
      try {
        await db.collection('checkins')
          .doc(checkInId)
          .update({
            data: {
              hasShared: true,
              postId: postId
            }
          })
      } catch (error) {
        console.log('更新打卡记录失败:', error)
        // 不影响主流程，继续
      }
    }
    
    return {
      success: true,
      message: '发布成功！获得5积分',
      data: {
        postId: postId,
        points: points
      }
    }
    
  } catch (error) {
    console.error('发布动态失败:', error)
    return {
      success: false,
      message: '发布失败：' + error.message
    }
  }
}
