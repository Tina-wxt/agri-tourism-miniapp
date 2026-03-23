const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {
    name: event.name,
    category: event.category || '',
    time: event.time || '',
    place: event.place || '',
    longitude: event.longitude,
    latitude: event.latitude,
    startDate: event.startDate || '',
    endDate: event.endDate || '',
    img: event.img || event.cover || '',
    images: event.images || [],
    description: event.description || '',
    status: event.status || 'active',
    createdAt: new Date(),
    createdBy: OPENID
  }

  try {
    const res = await db.collection('activities').add({ data })
    return { success: true, id: res._id }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
