// 云函数：创建订单
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    const {
      orderType,
      targetId,
      targetName,
      products,
      bookingDate,
      bookingTime,
      visitorName,
      visitorPhone,
      visitorCount,
      goodsAmount,
      deliveryFee = 0,
      totalAmount,
      paymentMethod
    } = event

    // 参数验证
    if (!orderType || !targetId || !products || !totalAmount) {
      return {
        success: false,
        message: '订单参数不完整'
      }
    }

    // 生成订单号
    const orderNo = generateOrderNo()

    // 创建订单数据
    const orderData = {
      orderNo: orderNo,
      userId: userId,
      orderType: orderType,
      targetId: targetId,
      targetName: targetName,
      products: products,
      bookingDate: bookingDate || '',
      bookingTime: bookingTime || '',
      visitorName: visitorName || '',
      visitorPhone: visitorPhone || '',
      visitorCount: visitorCount || 1,
      goodsAmount: goodsAmount,
      deliveryFee: deliveryFee,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod || 'wechat',
      status: 'pending',
      ticketUsed: false,
      createTime: new Date(),
      updateTime: new Date()
    }

    // 插入订单
    const result = await db.collection('orders').add({
      data: orderData
    })

    return {
      success: true,
      data: {
        orderId: result._id,
        orderNo: orderNo
      },
      message: '订单创建成功'
    }
  } catch (error) {
    console.error('创建订单失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 生成订单号
 */
function generateOrderNo() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hour = String(now.getHours()).padStart(2, '0')
  const minute = String(now.getMinutes()).padStart(2, '0')
  const second = String(now.getSeconds()).padStart(2, '0')
  const random = Math.random().toString().substr(2, 6)
  
  return `${year}${month}${day}${hour}${minute}${second}${random}`
}
