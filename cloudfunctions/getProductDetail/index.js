// 云函数：获取商品详情
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { productId } = event
  
  if (!productId) {
    return {
      success: false,
      message: '商品ID不能为空'
    }
  }
  
  try {
    const result = await db.collection('products')
      .doc(productId)
      .get()
    
    if (!result.data) {
      return {
        success: false,
        message: '商品不存在'
      }
    }
    
    return {
      success: true,
      data: result.data
    }
  } catch (err) {
    console.error('查询商品详情失败', err)
    return {
      success: false,
      message: '查询商品详情失败',
      error: err
    }
  }
}

