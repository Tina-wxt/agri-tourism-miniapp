const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {
    name: event.name,
    category: event.category || 'all',
    price: event.price || 0,
    origin: event.origin || '',
    stock: event.stock || 0,
    description: event.description || '',
    images: event.images || [],
    sales: 0,
    status: 'active',
    createdAt: new Date(),
    createdBy: OPENID
  }

  try {
    const res = await db.collection('products').add({ data })
    return { success: true, id: res._id }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
