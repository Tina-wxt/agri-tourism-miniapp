// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, category = 'all', status = 'ongoing' } = event
  
  try {
    let query = db.collection('activities')
    
    // 状态筛选
    if (status && status !== 'all') {
      query = query.where({
        status: status
      })
    }
    
    // 分类筛选
    if (category && category !== 'all') {
      query = query.where({
        category: category
      })
    }
    
    const countResult = await query.count()
    const total = countResult.total
    
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('sort', 'asc')
      .orderBy('startDate', 'desc')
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
    console.error('getActivities error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

