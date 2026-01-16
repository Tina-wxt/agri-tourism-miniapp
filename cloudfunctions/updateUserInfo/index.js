// 云函数：更新用户信息
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const updateData = event
  
  try {
    // 更新用户信息
    const result = await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .update({
        data: updateData
      })
    
    return {
      success: true,
      message: '更新成功'
    }
  } catch (err) {
    console.error('更新用户信息失败', err)
    return {
      success: false,
      message: '更新失败',
      error: err
    }
  }
}

