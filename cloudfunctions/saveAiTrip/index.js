const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event) => {
  const db = cloud.database()
  const wxContext = cloud.getWXContext()
  const { payload } = event || {}

  if (!payload || typeof payload !== 'object') {
    return { success: false, error: 'invalid payload' }
  }

  try {
    const data = Object.assign({}, payload, {
      _openid: wxContext.OPENID || payload._openid || ''
    })
    const res = await db.collection('trips').add({ data })
    return { success: true, id: res._id }
  } catch (err) {
    return {
      success: false,
      error: err && err.message ? err.message : 'save trip failed'
    }
  }
}
