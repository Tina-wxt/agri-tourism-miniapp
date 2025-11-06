// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { id } = event
  
  try {
    const result = await db.collection('culture_knowledge')
      .doc(id)
      .get()
    
    if (result.data) {
      // 增加阅读数
      await db.collection('culture_knowledge')
        .doc(id)
        .update({
          data: {
            readCount: (result.data.readCount || 0) + 1
          }
        })
      
      return {
        success: true,
        data: {
          ...result.data,
          readCount: (result.data.readCount || 0) + 1
        }
      }
    } else {
      return {
        success: false,
        error: '知识内容不存在'
      }
    }
  } catch (error) {
    console.error('getCultureKnowledgeDetail error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

