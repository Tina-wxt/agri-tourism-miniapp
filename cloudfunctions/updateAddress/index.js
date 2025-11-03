// 云函数：更新收货地址
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { addressId, name, phone, province, city, district, detail, isDefault } = event
  const wxContext = cloud.getWXContext()
  
  if (!addressId) {
    return {
      success: false,
      message: '地址ID不能为空'
    }
  }
  
  try {
    // 验证地址归属
    const addressRes = await db.collection('addresses').doc(addressId).get()
    
    if (!addressRes.data) {
      return {
        success: false,
        message: '地址不存在'
      }
    }
    
    if (addressRes.data.userId !== wxContext.OPENID) {
      return {
        success: false,
        message: '无权操作该地址'
      }
    }
    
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
    
    // 更新地址
    const updateData = {
      updateTime: new Date()
    }
    
    if (name !== undefined) updateData.name = name
    if (phone !== undefined) updateData.phone = phone
    if (province !== undefined) updateData.province = province
    if (city !== undefined) updateData.city = city
    if (district !== undefined) updateData.district = district
    if (detail !== undefined) updateData.detail = detail
    if (isDefault !== undefined) updateData.isDefault = isDefault
    
    await db.collection('addresses').doc(addressId).update({
      data: updateData
    })
    
    return {
      success: true,
      message: '更新成功'
    }
  } catch (err) {
    console.error('更新地址失败', err)
    return {
      success: false,
      message: '更新地址失败',
      error: err.toString()
    }
  }
}

