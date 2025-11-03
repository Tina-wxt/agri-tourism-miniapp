// 云函数：删除收货地址
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { addressId } = event
  const wxContext = cloud.getWXContext()
  
  if (!addressId) {
    return {
      success: false,
      message: '地址ID不能为空'
    }
  }
  
  try {
    // 验证地址归属
    const addressRes = await db.collection('addresses').doc(addressId).get()
    
    if (!addressRes.data) {
      return {
        success: false,
        message: '地址不存在'
      }
    }
    
    if (addressRes.data.userId !== wxContext.OPENID) {
      return {
        success: false,
        message: '无权操作该地址'
      }
    }
    
    // 删除地址
    await db.collection('addresses').doc(addressId).remove()
    
    return {
      success: true,
      message: '删除成功'
    }
  } catch (err) {
    console.error('删除地址失败', err)
    return {
      success: false,
      message: '删除地址失败',
      error: err.toString()
    }
  }
}

