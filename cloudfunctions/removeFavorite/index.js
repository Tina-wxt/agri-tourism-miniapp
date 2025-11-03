// 云函数：取消收藏
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { itemId, itemType } = event
  const wxContext = cloud.getWXContext()
  
  if (!itemId || !itemType) {
    return {
      success: false,
      message: '参数不完整'
    }
  }
  
  try {
    // 删除收藏
    const res = await db.collection('favorites')
      .where({
        userId: wxContext.OPENID,
        itemId: itemId,
        itemType: itemType
      })
      .remove()
    
    return {
      success: true,
      message: '已取消收藏',
      data: {
        removed: res.stats.removed
      }
    }
  } catch (err) {
    console.error('取消收藏失败', err)
    return {
      success: false,
      message: '取消收藏失败',
      error: err.toString()
    }
  }
}

