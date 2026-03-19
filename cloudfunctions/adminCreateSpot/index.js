const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {
    name: event.name,
    town: event.town,
    category: event.category || '',
    address: event.address || '',
    lat: event.latitude,
    lng: event.longitude,
    openTime: event.openTime || '',
    phone: event.phone || '',
    description: event.description || '',
    img: event.cover || '',
    images: event.images || [],
    video: event.video || '',
    checkIns: 0,
    status: 'active',
    createdAt: new Date(),
    createdBy: OPENID
  }

  try {
    const res = await db.collection('scenic').add({ data })
    return { success: true, id: res._id }
  } catch (error) {
    return { success: false, message: error.message }
  }
}
