// 云函数：取消订单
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
    // 验证订单归属和状态
    const orderResult = await db.collection('orders').doc(orderId).get()
    
    if (!orderResult.data) {
      return {
        success: false,
        message: '订单不存在'
      }
    }
    
    if (orderResult.data.userId !== wxContext.OPENID) {
      return {
        success: false,
        message: '无权操作该订单'
      }
    }
    
    // 只有待支付的订单可以取消
    if (orderResult.data.status !== 'pending') {
      return {
        success: false,
        message: '该订单状态不允许取消'
      }
    }
    
    // 取消订单
    await db.collection('orders')
      .doc(orderId)
      .update({
        data: {
          status: 'cancelled',
          cancelTime: Date.now()
        }
      })
    
    return {
      success: true,
      message: '订单已取消'
    }
  } catch (err) {
    console.error('取消订单失败', err)
    return {
      success: false,
      message: '取消订单失败',
      error: err
    }
  }
}

