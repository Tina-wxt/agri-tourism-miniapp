// 云函数：获取收货地址列表
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    // 查询当前用户的所有地址
    const res = await db.collection('addresses')
      .where({
        userId: wxContext.OPENID
      })
      .orderBy('isDefault', 'desc')
      .orderBy('createTime', 'desc')
      .get()
    
    return {
      success: true,
      data: res.data
    }
  } catch (err) {
    console.error('获取地址列表失败', err)
    return {
      success: false,
      message: '获取地址列表失败',
      error: err.toString()
    }
  }
}

