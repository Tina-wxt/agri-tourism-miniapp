// 云函数：添加收藏
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { itemId, itemType, itemName, itemImage, itemPrice } = event
  const wxContext = cloud.getWXContext()
  
  if (!itemId || !itemType) {
    return {
      success: false,
      message: '参数不完整'
    }
  }
  
  try {
    // 检查是否已收藏
    const existRes = await db.collection('favorites')
      .where({
        userId: wxContext.OPENID,
        itemId: itemId,
        itemType: itemType
      })
      .count()
    
    if (existRes.total > 0) {
      return {
        success: false,
        message: '已收藏过了'
      }
    }
    
    // 添加收藏
    const res = await db.collection('favorites').add({
      data: {
        userId: wxContext.OPENID,
        itemId: itemId,
        itemType: itemType,
        itemName: itemName || '',
        itemImage: itemImage || '',
        itemPrice: itemPrice || 0,
        createTime: new Date()
      }
    })
    
    return {
      success: true,
      message: '收藏成功',
      data: {
        _id: res._id
      }
    }
  } catch (err) {
    console.error('添加收藏失败', err)
    return {
      success: false,
      message: '添加收藏失败',
      error: err.toString()
    }
  }
}

