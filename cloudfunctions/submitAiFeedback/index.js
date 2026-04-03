const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event) => {
  const db = cloud.database()
  const wxContext = cloud.getWXContext()
  const {
    rating = '',
    funcVersion = '',
    guide = '',
    structuredPlan = null,
    fromPage = 'tour-planner'
  } = event || {}

  if (rating !== 'like' && rating !== 'dislike') {
    return { success: false, error: 'invalid rating' }
  }

  try {
    const res = await db.collection('ai_feedback').add({
      data: {
        rating,
        funcVersion: String(funcVersion || ''),
        guide: String(guide || '').slice(0, 4000),
        structuredPlan: structuredPlan || null,
        fromPage: String(fromPage || 'tour-planner'),
        openid: wxContext.OPENID || '',
        createdAt: new Date()
      }
    })

    return { success: true, id: res._id }
  } catch (err) {
    return { success: false, error: err && err.message ? err.message : 'db add failed' }
  }
}
