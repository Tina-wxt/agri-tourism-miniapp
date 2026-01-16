// 云函数：积分支付
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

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
    // 获取订单信息
    const orderResult = await db.collection('orders').doc(orderId).get()
    
    if (!orderResult.data) {
      return {
        success: false,
        message: '订单不存在'
      }
    }
    
    const order = orderResult.data
    
    // 验证订单归属
    if (order.userId !== wxContext.OPENID) {
      return {
        success: false,
        message: '无权操作该订单'
      }
    }
    
    // 计算所需积分（1元 = 10积分）
    const orderAmount = order.totalAmount || order.totalPrice || 0
    const requiredPoints = Math.ceil(orderAmount * 10)
    
    // 获取用户积分
    const userResult = await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .get()
    
    if (userResult.data.length === 0) {
      return {
        success: false,
        message: '用户不存在'
      }
    }
    
    const userPoints = userResult.data[0].points || 0
    
    // 验证积分是否足够
    if (userPoints < requiredPoints) {
      return {
        success: false,
        message: `积分不足，需要${requiredPoints}积分，当前${userPoints}积分`
      }
    }
    
    // 扣除积分
    await db.collection('userProfiles')
      .where({
        _openid: wxContext.OPENID
      })
      .update({
        data: {
          points: _.inc(-requiredPoints)
        }
      })
    
    // 更新订单状态
    await db.collection('orders')
      .doc(orderId)
      .update({
        data: {
          status: 'paid',
          paymentMethod: 'points',
          payTime: new Date(), // 记录支付时间
          pointsUsed: requiredPoints
        }
      })
    
    return {
      success: true,
      message: '积分兑换成功',
      data: {
        pointsUsed: requiredPoints,
        remainingPoints: userPoints - requiredPoints
      }
    }
  } catch (err) {
    console.error('积分支付失败', err)
    return {
      success: false,
      message: '积分支付失败',
      error: err
    }
  }
}

