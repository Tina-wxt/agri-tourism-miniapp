// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { column = 'chaoshan', page = 1, pageSize = 20 } = event
  
  try {
    let query = db.collection('culture_knowledge')
    
    // 专栏筛选
    if (column && column !== 'all') {
      query = query.where({
        column: column
      })
    }
    
    const countResult = await query.count()
    const total = countResult.total
    
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('sort', 'asc')
      .orderBy('publishDate', 'desc')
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
    console.error('getCultureKnowledge error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

