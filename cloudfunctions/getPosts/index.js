// 云函数：获取动态列表
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { 
    type = 'latest',     // 'latest' | 'hot'
    relatedType,         // 筛选：'spot' | 'product'（可选）
    relatedId,           // 筛选：景点/商品ID（可选）
    page = 1,            // 页码
    pageSize = 20        // 每页数量
  } = event
  
  try {
    // 1. 构建查询条件
    let query = {
      status: 'active'
    }
    
    if (relatedType) {
      query.relatedType = relatedType
    }
    
    if (relatedId) {
      query.relatedId = relatedId
    }
    
    // 2. 构建查询
    let dbQuery = db.collection('posts').where(query)
    
    // 3. 排序
    if (type === 'hot') {
      dbQuery = dbQuery.orderBy('likes', 'desc').orderBy('createTime', 'desc')
    } else {
      dbQuery = dbQuery.orderBy('createTime', 'desc')
    }
    
    // 4. 分页
    const skip = (page - 1) * pageSize
    
    // 5. 查询总数
    const countResult = await db.collection('posts').where(query).count()
    const total = countResult.total
    
    // 6. 查询列表
    const listResult = await dbQuery
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 7. 获取当前用户信息（用于判断是否已点赞）
    let currentUserId = null
    if (wxContext.OPENID) {
      const userResult = await db.collection('userProfiles')
        .where({ _openid: wxContext.OPENID })
        .get()
      if (userResult.data.length > 0) {
        currentUserId = userResult.data[0]._id
      }
    }
    
    // 8. 添加当前用户是否已点赞的标记
    const posts = listResult.data.map(post => {
      const likedUsers = Array.isArray(post.likedUsers) ? post.likedUsers : []
      return {
        ...post,
        likedUsers,
        isLiked: currentUserId ? likedUsers.includes(currentUserId) : false
      }
    })
    
    return {
      success: true,
      data: {
        list: posts,
        total: total,
        page: page,
        pageSize: pageSize,
        hasMore: total > page * pageSize
      }
    }
    
  } catch (error) {
    console.error('获取动态列表失败:', error)
    return {
      success: false,
      message: '获取失败：' + error.message,
      data: {
        list: [],
        total: 0,
        page: 1,
        pageSize: 20,
        hasMore: false
      }
    }
  }
}
