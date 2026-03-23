// 云函数：统一数据获取接口
// 用于从数据库获取各类数据
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 云函数入口函数
 * @param {Object} event - 请求参数
 * @param {string} event.collection - 集合名称 (products, scenic, hotels, activities, foods, heritage, knowledge, categories, coupons, banners)
 * @param {string} event.action - 操作类型 (list, detail, search)
 * @param {number} event.id - 项目ID (action=detail时使用)
 * @param {Object} event.filter - 筛选条件 (可选)
 * @param {number} event.page - 页码 (默认1)
 * @param {number} event.pageSize - 每页数量 (默认20)
 * @param {string} event.keyword - 搜索关键词 (action=search时使用)
 */
exports.main = async (event, context) => {
  const { 
    collection = 'products', 
    action = 'list',
    id,
    filter = {},
    page = 1,
    pageSize = 20,
    keyword = '',
    orderBy = null
  } = event

  console.log('getData请求:', { collection, action, id, filter, page, pageSize, keyword })

  try {
    // 根据action分发
    switch (action) {
      case 'list':
        return await getList(collection, filter, page, pageSize, orderBy)
      case 'detail':
        return await getDetail(collection, id)
      case 'search':
        return await search(collection, keyword, filter, page, pageSize)
      case 'count':
        return await getCount(collection, filter)
      default:
        throw new Error(`未知的action: ${action}`)
    }
  } catch (error) {
    console.error('getData错误:', error)
    // 处理集合不存在的错误
    if (error.errCode === -502005 || error.message.includes('collection not exists') || error.message.includes('DATABASE_COLLECTION_NOT_EXIST') || error.message.includes('database collection not exists')) {
      // 根据不同的action返回不同的空数据
      if (action === 'list' || action === 'search') {
        return {
          success: true,
          data: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0
        }
      } else if (action === 'detail') {
        return {
          success: false,
          error: '未找到数据',
          data: null
        }
      } else if (action === 'count') {
        return {
          success: true,
          count: 0
        }
      }
    }
    return {
      success: false,
      error: error.message,
      data: null
    }
  }
}

/**
 * 获取列表数据
 */
async function getList(collection, filter, page, pageSize, orderBy) {
  const skip = (page - 1) * pageSize

  try {
    // 构建查询
    let query = db.collection(collection)
    
    // 应用筛选条件
    if (Object.keys(filter).length > 0) {
      query = query.where(filter)
    }

    // 应用排序
    if (orderBy) {
      query = query.orderBy(orderBy.field, orderBy.order || 'desc')
    }

    // 执行查询
    const result = await query
      .skip(skip)
      .limit(pageSize)
      .get()

    // 获取总数
    const countResult = await db.collection(collection)
      .where(filter)
      .count()

    return {
      success: true,
      data: result.data,
      total: countResult.total,
      page,
      pageSize,
      totalPages: Math.ceil(countResult.total / pageSize)
    }
  } catch (error) {
    console.error('getList错误:', error)
    // 处理集合不存在的错误
    if (error.errCode === -502005 || error.message.includes('collection not exists') || error.message.includes('DATABASE_COLLECTION_NOT_EXIST') || error.message.includes('database collection not exists')) {
      return {
        success: true,
        data: [],
        total: 0,
        page,
        pageSize,
        totalPages: 0
      }
    }
    throw error
  }
}

/**
 * 获取详情数据
 */
async function getDetail(collection, id) {
  try {
    // 先按 _id 精确查，避免把字符串ID误转为数字导致命中错误数据
    const idFields = ['_id', 'id', 'legacyId']
    const idStr = String(id)
    const isNumericId = /^\d+$/.test(idStr)

    for (const field of idFields) {
      try {
        let queryValue = idStr
        if (field !== '_id' && isNumericId) {
          queryValue = Number(idStr)
        }

        const result = await db.collection(collection)
          .where({
            [field]: queryValue
          })
          .limit(1)
          .get()

        if (result.data && result.data.length > 0) {
          return {
            success: true,
            data: result.data[0]
          }
        }
      } catch (err) {
        console.log(`尝试字段${field}失败:`, err.message)
      }
    }

    return {
      success: false,
      error: '未找到数据',
      data: null
    }
  } catch (error) {
    console.error('getDetail错误:', error)
    // 处理集合不存在的错误
    if (error.errCode === -502005 || error.message.includes('collection not exists') || error.message.includes('DATABASE_COLLECTION_NOT_EXIST') || error.message.includes('database collection not exists')) {
      return {
        success: false,
        error: '未找到数据',
        data: null
      }
    }
    throw error
  }
}

/**
 * 搜索数据
 */
async function search(collection, keyword, filter, page, pageSize) {
  if (!keyword) {
    return getList(collection, filter, page, pageSize)
  }

  try {
    const skip = (page - 1) * pageSize

    // 搜索字段配置
    const searchFields = {
      products: ['name', 'description', 'origin'],
      scenic: ['name', 'description', 'address'],
      hotels: ['name', 'address', 'tags', 'features'],
      activities: ['name', 'place', 'description'],
      foods: ['name', 'shop', 'description'],
      heritage: ['name', 'description', 'tags'],
      knowledge: ['name', 'content', 'description']
    }

    const fields = searchFields[collection] || ['name', 'description']

    // 构建搜索条件（模糊匹配）
    const searchConditions = fields.map(field => ({
      [field]: db.RegExp({
        regexp: keyword,
        options: 'i' // 不区分大小写
      })
    }))

    // 合并筛选条件
    const whereCondition = {
      ...filter,
      _openid: _.exists(true) // 确保数据存在
    }

    // 添加搜索条件
    if (searchConditions.length > 0) {
      whereCondition.$or = searchConditions
    }

    const result = await db.collection(collection)
      .where(whereCondition)
      .skip(skip)
      .limit(pageSize)
      .get()

    const countResult = await db.collection(collection)
      .where(whereCondition)
      .count()

    return {
      success: true,
      data: result.data,
      total: countResult.total,
      page,
      pageSize,
      keyword,
      totalPages: Math.ceil(countResult.total / pageSize)
    }
  } catch (error) {
    console.error('search错误:', error)
    // 处理集合不存在的错误
    if (error.errCode === -502005 || error.message.includes('collection not exists') || error.message.includes('DATABASE_COLLECTION_NOT_EXIST') || error.message.includes('database collection not exists')) {
      return {
        success: true,
        data: [],
        total: 0,
        page,
        pageSize,
        keyword,
        totalPages: 0
      }
    }
    throw error
  }
}

/**
 * 获取数量
 */
async function getCount(collection, filter) {
  try {
    const result = await db.collection(collection)
      .where(filter)
      .count()

    return {
      success: true,
      count: result.total
    }
  } catch (error) {
    console.error('getCount错误:', error)
    // 处理集合不存在的错误
    if (error.errCode === -502005 || error.message.includes('collection not exists') || error.message.includes('DATABASE_COLLECTION_NOT_EXIST') || error.message.includes('database collection not exists')) {
      return {
        success: true,
        count: 0
      }
    }
    throw error
  }
}
