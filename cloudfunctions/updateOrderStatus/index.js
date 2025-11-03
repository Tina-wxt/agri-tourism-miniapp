// 云函数：更新订单状态
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { orderId, status, paymentMethod } = event
  const wxContext = cloud.getWXContext()
  
  if (!orderId || !status) {
    return {
      success: false,
      message: '参数不完整'
    }
  }
  
  try {
    // 查询订单（不再验证userId，因为可能没有设置）
    const orderResult = await db.collection('orders').doc(orderId).get()
    
    if (!orderResult.data) {
      return {
        success: false,
        message: '订单不存在'
      }
    }
    
    // 更新订单状态
    const updateData = {
      status: status,
      updateTime: new Date()
    }
    
    // 如果提供了支付方式，更新支付方式
    if (paymentMethod) {
      updateData.paymentMethod = paymentMethod
    }
    
    // 根据状态更新时间戳
    if (status === 'paid') {
      updateData.payTime = new Date()
    } else if (status === 'completed') {
      updateData.completeTime = new Date()
    } else if (status === 'cancelled') {
      updateData.cancelTime = new Date()
    }
    
    await db.collection('orders')
      .doc(orderId)
      .update({
        data: updateData
      })
    
    return {
      success: true,
      message: '订单状态更新成功',
      data: orderResult.data
    }
  } catch (err) {
    console.error('更新订单状态失败', err)
    return {
      success: false,
      message: '更新订单状态失败',
      error: err.toString()
    }
  }
}

