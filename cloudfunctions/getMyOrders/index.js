// 云函数：获取我的订单
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { status } = event
  const wxContext = cloud.getWXContext()
  
  try {
    // 构建查询条件
    let query = {
      userId: wxContext.OPENID
    }
    
    // 按状态筛选
    if (status) {
      query.status = status
    }
    
    // 查询订单
    const result = await db.collection('orders')
      .where(query)
      .orderBy('createTime', 'desc')
      .limit(100)
      .get()
    
    return {
      success: true,
      data: result.data
    }
  } catch (err) {
    console.error('查询订单失败', err)
    return {
      success: false,
      message: '查询订单失败',
      error: err
    }
  }
}

