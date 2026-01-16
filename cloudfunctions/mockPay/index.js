// 云函数：模拟支付
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { orderId, payMethod } = event
  
  if (!orderId) {
    return {
      success: false,
      message: '订单ID不能为空'
    }
  }
  
  try {
    // 查询订单信息，获取订单金额
    const orderResult = await db.collection('orders')
      .doc(orderId)
      .get()
    
    if (!orderResult.data) {
      return {
        success: false,
        message: '订单不存在'
      }
    }
    
    const order = orderResult.data
    // 计算赠送积分（订单金额的10%，向上取整）
    const orderAmount = order.totalAmount || order.totalPrice || 0
    const earnedPoints = Math.ceil(orderAmount * 0.1)
    
    // 更新订单状态为已支付
    await db.collection('orders')
      .doc(orderId)
      .update({
        data: {
          status: payMethod === 'cod' ? 'paid' : 'paid', // 货到付款也标记为已支付，等待发货
          paymentMethod: payMethod,
          payTime: new Date() // 记录支付时间
        }
      })
    
    // 模拟支付成功，增加用户积分（消费送积分）
    const wxContext = cloud.getWXContext()
    await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .update({
        data: {
          points: db.command.inc(earnedPoints) // 根据订单金额计算积分
        }
      })
    
    return {
      success: true,
      message: '支付成功',
      data: {
        orderId: orderId,
        payTime: new Date(),
        earnedPoints: earnedPoints, // 返回获得的积分数
        orderAmount: order.totalAmount || order.totalPrice
      }
    }
  } catch (err) {
    console.error('支付失败', err)
    return {
      success: false,
      message: '支付失败',
      error: err
    }
  }
}

