// 云函数：获取用户信息
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const result = await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .get()
    
    if (result.data.length > 0) {
      return {
        success: true,
        data: result.data[0]
      }
    } else {
      // 用户不存在，自动初始化
      const userData = {
        _openid: wxContext.OPENID,
        nickName: '新用户',
        avatarUrl: '',
        points: 1000,
        totalOrders: 0,
        registerTime: Date.now()
      }
      
      const addResult = await db.collection('userProfiles').add({
        data: userData
      })
      
      return {
        success: true,
        data: {
          ...userData,
          _id: addResult._id
        }
      }
    }
  } catch (err) {
    console.error('获取用户信息失败', err)
    return {
      success: false,
      message: '获取用户信息失败',
      error: err
    }
  }
}

