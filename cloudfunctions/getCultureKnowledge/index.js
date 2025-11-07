// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { column = 'all', category = 'all', page = 1, pageSize = 20, keyword = '' } = event
  // 兼容 column 和 category 参数
  const cat = category !== 'all' ? category : (column !== 'all' ? column : 'all')
  
  try {
    let query = db.collection('culture_knowledge')
    
    // 分类筛选（支持：all-全部, official-官方文件, history-历史沿革, custom-民俗文化, heritage-古迹遗产, celebrity-名人故事）
    if (cat && cat !== 'all') {
      query = query.where({
        category: cat
      })
    }
    
    // 关键词搜索（搜索标题、摘要、标签）
    if (keyword && keyword.trim()) {
      const _ = db.command
      query = query.where(
        _.or([
          {
            title: db.RegExp({
              regexp: keyword,
              options: 'i'
            })
          },
          {
            summary: db.RegExp({
              regexp: keyword,
              options: 'i'
            })
          },
          {
            tags: db.RegExp({
              regexp: keyword,
              options: 'i'
            })
          }
        ])
      )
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

