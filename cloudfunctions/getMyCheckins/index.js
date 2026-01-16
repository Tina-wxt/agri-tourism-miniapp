// 云函数：获取我的打卡记录

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { OPENID } = wxContext
  
  try {
    // 获取用户所有打卡记录
    const checkinsResult = await db.collection('checkins')
      .where({
        _openid: OPENID
      })
      .orderBy('checkinTime', 'desc')
      .get()
    
    // 获取用户信息
    const userResult = await db.collection('userProfiles')
      .where({
        _openid: OPENID
      })
      .get()
    
    const userData = userResult.data.length > 0 ? userResult.data[0] : {
      checkinCount: 0,
      points: 0
    }
    
    return {
      success: true,
      data: {
        checkins: checkinsResult.data,
        checkinCount: userData.checkinCount || 0,
        totalPoints: userData.points || 0
      }
    }
    
  } catch (err) {
    console.error('获取打卡记录失败:', err)
    return {
      success: false,
      error: err.message
    }
  }
}

