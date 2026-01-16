// 云函数：获取景点列表
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { category, pageSize = 20, pageNum = 1 } = event

  try {
    let query = db.collection('scenic').where({ status: 'active' })
    
    // 如果指定分类，添加分类过滤
    if (category) {
      query = query.where({ category })
    }

    // 分页查询
    const result = await query
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .orderBy('checkIns', 'desc') // 按打卡人数排序
      .get()

    return {
      success: true,
      data: result.data
    }
  } catch (error) {
    console.error('获取景点列表失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}
