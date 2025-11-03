// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, category = 'all', keyword = '' } = event
  
  try {
    // 构建查询条件
    let query = db.collection('products').where({
      status: 'active'
    })
    
    // 分类筛选
    if (category && category !== 'all') {
      query = query.where({
        category: category
      })
    }
    
    // 关键词搜索
    if (keyword) {
      query = query.where({
        name: db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      })
    }
    
    // 获取总数
    const countResult = await query.count()
    const total = countResult.total
    
    // 分页查询
    const skip = (page - 1) * pageSize
    const result = await query
      .orderBy('sort', 'asc')
      .orderBy('sales', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    return {
      success: true,
      data: {
        list: result.data,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    }
  } catch (error) {
    console.error('getProducts error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}
