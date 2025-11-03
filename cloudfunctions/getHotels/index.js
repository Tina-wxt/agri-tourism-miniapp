// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, type = 'all' } = event
  
  try {
    let query = db.collection('hotels').where({
      status: 'active'
    })
    
    if (type && type !== 'all') {
      query = query.where({
        type: type
      })
    }
    
    const countResult = await query.count()
    const total = countResult.total
    
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('sort', 'asc')
      .orderBy('rating', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    return {
      success: true,
      data: {
        list: result.data,
        total,
        page,
        pageSize
      }
    }
  } catch (error) {
    console.error('getHotels error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

