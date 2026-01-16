// 云函数：初始化用户
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { initPoints = 1000 } = event
  const wxContext = cloud.getWXContext()
  
  try {
    // 查询用户是否存在
    const userResult = await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .get()
    
    // 用户已存在，返回用户信息
    if (userResult.data.length > 0) {
      return {
        success: true,
        data: userResult.data[0],
        message: '用户已存在'
      }
    }
    
    // 创建新用户
    const userData = {
      _openid: wxContext.OPENID,
      nickName: '新用户',
      avatarUrl: '',
      points: initPoints, // 新用户赠送积分
      totalOrders: 0,
      totalSpent: 0,
      registerTime: Date.now()
    }
    
    const result = await db.collection('userProfiles').add({
      data: userData
    })
    
    return {
      success: true,
      data: {
        ...userData,
        _id: result._id
      },
      message: '用户初始化成功'
    }
  } catch (err) {
    console.error('初始化用户失败', err)
    return {
      success: false,
      message: '初始化用户失败',
      error: err
    }
  }
}

