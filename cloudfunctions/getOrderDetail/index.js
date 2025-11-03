// 云函数：获取订单详情
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { orderId } = event
  const wxContext = cloud.getWXContext()
  
  if (!orderId) {
    return {
      success: false,
      message: '订单ID不能为空'
    }
  }
  
  try {
    const result = await db.collection('orders')
      .doc(orderId)
      .get()
    
    // 验证订单归属
    if (result.data.userId !== wxContext.OPENID) {
      return {
        success: false,
        message: '无权访问该订单'
      }
    }
    
    return {
      success: true,
      data: result.data
    }
  } catch (err) {
    console.error('查询订单详情失败', err)
    return {
      success: false,
      message: '查询订单详情失败',
      error: err
    }
  }
}

