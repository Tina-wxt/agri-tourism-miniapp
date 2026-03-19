const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {
    name: event.name,
    category: event.category || '',
    town: event.town || '',
    address: event.address || '',
    longitude: event.longitude,
    latitude: event.latitude,
    phone: event.phone || '',
    openTime: event.openTime || '',
    cover: event.cover || '',
    images: event.images || [],
    tags: event.tags || [],
    description: event.description || '',
    status: event.status || 'active',
    createdAt: new Date(),
    createdBy: OPENID
  }

  try {
    const res = await db.collection('farms').add({ data })
    return { success: true, id: res._id }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
