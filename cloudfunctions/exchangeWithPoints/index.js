// 云函数：积分兑换商品
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { productId, quantity } = event
  const wxContext = cloud.getWXContext()
  
  if (!productId || !quantity) {
    return {
      success: false,
      message: '参数不完整'
    }
  }
  
  try {
    // 获取商品信息
    const productResult = await db.collection('products').doc(productId).get()
    
    if (!productResult.data) {
      return {
        success: false,
        message: '商品不存在'
      }
    }
    
    const product = productResult.data
    
    // 计算所需积分
    const requiredPoints = (product.points || product.price * 10) * quantity
    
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
    
    // 检查库存
    if (product.stock < quantity) {
      return {
        success: false,
        message: '库存不足'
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
    
    // 创建订单
    const orderData = {
      orderNo: `${Date.now()}${Math.floor(Math.random() * 10000)}`,
      userId: wxContext.OPENID,
      products: [{
        productId: productId,
        name: product.name,
        price: product.price,
        quantity: quantity,
        image: product.images[0]
      }],
      totalPrice: product.price * quantity,
      pointsUsed: requiredPoints,
      paymentMethod: 'points',
      status: 'paid',
      createTime: Date.now(),
      payTime: Date.now()
    }
    
    // 需要地址的话，可以从用户默认地址获取
    const addressResult = await db.collection('userProfiles')
      .where({ _openid: wxContext.OPENID })
      .get()
    
    if (addressResult.data[0]) {
      orderData.address = {
        name: '积分兑换',
        phone: '',
        province: '',
        city: '',
        district: '',
        detail: '积分兑换订单'
      }
    }
    
    const orderResult = await db.collection('orders').add({
      data: orderData
    })
    
    return {
      success: true,
      message: '积分兑换成功',
      data: {
        pointsUsed: requiredPoints,
        remainingPoints: userPoints - requiredPoints,
        orderId: orderResult._id
      }
    }
  } catch (err) {
    console.error('积分兑换失败', err)
    return {
      success: false,
      message: '积分兑换失败',
      error: err
    }
  }
}

