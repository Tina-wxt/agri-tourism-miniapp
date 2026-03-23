const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {
    name: event.name,
    type: event.type || '',
    address: event.address || '',
    price: event.price || 0,
    originalPrice: event.originalPrice || 0,
    phone: event.phone || '',
    image: event.image || event.cover || '',
    images: event.images || [],
    tags: event.tags || [],
    description: event.description || '',
    latitude: event.latitude || null,
    longitude: event.longitude || null,
    status: event.status || 'active',
    createdAt: new Date(),
    createdBy: OPENID
  }

  try {
    const res = await db.collection('hotels').add({ data })
    return { success: true, id: res._id }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
