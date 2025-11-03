// 云函数：添加收货地址
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { name, phone, province, city, district, detail, isDefault } = event
  const wxContext = cloud.getWXContext()
  
  if (!name || !phone || !detail) {
    return {
      success: false,
      message: '参数不完整'
    }
  }
  
  try {
    // 如果设置为默认地址，先取消其他默认地址
    if (isDefault) {
      await db.collection('addresses')
        .where({
          userId: wxContext.OPENID,
          isDefault: true
        })
        .update({
          data: {
            isDefault: false
          }
        })
    }
    
    // 添加新地址
    const res = await db.collection('addresses').add({
      data: {
        userId: wxContext.OPENID,
        name: name,
        phone: phone,
        province: province || '',
        city: city || '',
        district: district || '',
        detail: detail,
        isDefault: isDefault || false,
        createTime: new Date(),
        updateTime: new Date()
      }
    })
    
    return {
      success: true,
      message: '添加成功',
      data: {
        _id: res._id
      }
    }
  } catch (err) {
    console.error('添加地址失败', err)
    return {
      success: false,
      message: '添加地址失败',
      error: err.toString()
    }
  }
}

