const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { adminKey } = event
  const { OPENID } = cloud.getWXContext()
  const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123'

  if (adminKey !== ADMIN_KEY) {
    return { success: false, message: '密钥错误' }
  }

  try {
    // 先查询是否已存在
    const existingUser = await db.collection('admin_users').where({
      openid: OPENID
    }).get()

    if (existingUser.data.length === 0) {
      // 不存在则新增
      await db.collection('admin_users').add({
        data: {
          openid: OPENID,
          createdAt: new Date(),
          isAdmin: true
        }
      })
    }
    
    return { success: true }
  } catch (error) {
    console.error('管理员登录错误:', error)
    return { success: false, message: error.message }
  }
}
