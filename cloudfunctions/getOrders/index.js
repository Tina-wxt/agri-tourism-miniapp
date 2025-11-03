// 云函数：获取订单列表
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    const { status, pageSize = 20, pageNum = 1 } = event

    let query = db.collection('orders').where({ userId: userId })

    // 如果指定状态，添加状态过滤
    if (status && status !== 'all') {
      query = query.where({ status: status })
    }

    // 分页查询
    const result = await query
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .orderBy('createTime', 'desc')
      .get()

    return {
      success: true,
      data: result.data
    }
  } catch (error) {
    console.error('获取订单列表失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

