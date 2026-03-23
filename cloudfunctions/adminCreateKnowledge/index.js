const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  try {
    const data = {
      ...event,
      createdAt: event.createdAt || Date.now(),
      updatedAt: event.updatedAt || Date.now()
    }
    const res = await db.collection('knowledge').add({ data })
    return {
      success: true,
      id: res._id
    }
  } catch (error) {
    return {
      success: false,
      message: error.message
    }
  }
}
