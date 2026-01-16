// 云函数：打卡功能
// 处理用户打卡请求，验证地理位置，保存到云数据库

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { OPENID } = wxContext
  
  const {
    pointId,      // 打卡点ID
    pointName,    // 打卡点名称
    userLat,      // 用户纬度
    userLng,      // 用户经度
    pointLat,     // 打卡点纬度
    pointLng      // 打卡点经度
  } = event
  
  try {
    // 1. 验证地理位置
    const distance = calculateDistance(userLat, userLng, pointLat, pointLng)
    
    if (distance > 500) {
      return {
        success: false,
        error: 'distance_too_far',
        message: `您距离打卡点还有${Math.round(distance)}米，请到达打卡点附近再扫码`,
        distance: Math.round(distance)
      }
    }
    
    // 2. 检查是否已打卡
    const existingCheckin = await db.collection('checkins')
      .where({
        _openid: OPENID,
        pointId: pointId
      })
      .get()
    
    if (existingCheckin.data.length > 0) {
      return {
        success: false,
        error: 'already_checked_in',
        message: '该点已打卡过了'
      }
    }
    
    // 3. 保存打卡记录
    const checkinRecord = {
      pointId: pointId,
      pointName: pointName,
      location: {
        latitude: userLat,
        longitude: userLng
      },
      distance: Math.round(distance),
      checkinTime: new Date(),
      points: 10  // 奖励积分
    }
    
    await db.collection('checkins').add({
      data: checkinRecord
    })
    
    // 4. 更新用户积分
    const userCollection = db.collection('userProfiles')
    const userDoc = await userCollection.where({
      _openid: OPENID
    }).get()
    
    if (userDoc.data.length > 0) {
      // 用户存在，更新积分和打卡数
      const userId = userDoc.data[0]._id
      const currentPoints = userDoc.data[0].points || 0
      const currentCheckinCount = userDoc.data[0].checkinCount || 0
      
      await userCollection.doc(userId).update({
        data: {
          points: currentPoints + 10,
          checkinCount: currentCheckinCount + 1,
          lastCheckinTime: new Date()
        }
      })
    } else {
      // 用户不存在，创建用户记录
      await userCollection.add({
        data: {
          points: 10,
          checkinCount: 1,
          lastCheckinTime: new Date()
        }
      })
    }
    
    // 5. 查询用户总打卡数
    const totalCheckins = await db.collection('checkins')
      .where({
        _openid: OPENID
      })
      .count()
    
    const checkedInCount = totalCheckins.total
    
    // 6. 检查是否集齐所有打卡点（10个）
    let reward = null
    if (checkedInCount === 10) {
      reward = {
        type: 'coupon',
        name: '寻宝大师奖励券',
        amount: 50,
        extraPoints: 100
      }
      
      // 发放优惠券（保存到用户优惠券表）
      await db.collection('user_coupons').add({
        data: {
          couponId: 'CHECKIN_REWARD',
          name: '寻宝大师奖励券',
          amount: 50,
          condition: 0,
          status: 'available',
          expireDate: getExpireDate(30),
          source: 'checkin_complete'
        }
      })
      
      // 额外奖励100积分
      const userDoc = await userCollection.where({
        _openid: OPENID
      }).get()
      
      if (userDoc.data.length > 0) {
        const userId = userDoc.data[0]._id
        const currentPoints = userDoc.data[0].points || 0
        
        await userCollection.doc(userId).update({
          data: {
            points: currentPoints + 100
          }
        })
      }
    }
    
    return {
      success: true,
      message: '打卡成功！',
      data: {
        pointName: pointName,
        points: 10,
        checkedInCount: checkedInCount,
        totalPoints: 10,
        reward: reward
      }
    }
    
  } catch (err) {
    console.error('打卡失败:', err)
    return {
      success: false,
      error: 'system_error',
      message: '打卡失败，请重试',
      detail: err.message
    }
  }
}

// 计算两点距离（单位：米）
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000 // 地球半径（米）
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// 获取过期日期
function getExpireDate(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().split('T')[0]
}

