// 云函数：获取收藏列表
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { itemType } = event // spot, hotel, activity, product
  const wxContext = cloud.getWXContext()
  
  try {
    const query = {
      userId: wxContext.OPENID
    }
    
    if (itemType) {
      query.itemType = itemType
    }
    
    const res = await db.collection('favorites')
      .where(query)
      .orderBy('createTime', 'desc')
      .limit(100)
      .get()
    
    return {
      success: true,
      data: res.data
    }
  } catch (err) {
    console.error('获取收藏列表失败', err)
    return {
      success: false,
      message: '获取收藏列表失败',
      error: err.toString()
    }
  }
}

