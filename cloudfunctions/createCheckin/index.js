// 云函数：创建打卡记录
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { pointId, pointName, pointType, location, image, lat, lng } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  try {
    // 检查是否已打卡
    const existingCheckin = await db.collection('checkins')
      .where({
        userId: userId,
        pointId: pointId
      })
      .count()

    if (existingCheckin.total > 0) {
      return {
        success: false,
        message: '您已打卡过该地点'
      }
    }

    // 创建打卡记录
    const checkinData = {
      userId: userId,
      pointId: pointId,
      pointName: pointName,
      pointType: pointType || 'spot',
      location: location,
      image: image,
      lat: lat,
      lng: lng,
      points: 10, // 打卡奖励10积分
      createTime: new Date()
    }

    await db.collection('checkins').add({
      data: checkinData
    })

    // 更新用户积分
    const userResult = await db.collection('userProfiles')
      .where({ _openid: userId })
      .get()

    if (userResult.data.length > 0) {
      await db.collection('userProfiles')
        .where({ _openid: userId })
        .update({
          data: {
            points: _.inc(10),
            updateTime: new Date()
          }
        })
    }

    // 记录积分历史
    await db.collection('points_history').add({
      data: {
        userId: userId,
        type: 'checkin',
        points: 10,
        description: `打卡${pointName}`,
        relatedId: pointId,
        createTime: new Date()
      }
    })

    // 更新景点打卡次数
    if (pointType === 'spot') {
      await db.collection('scenic')
        .doc(pointId)
        .update({
          data: {
            checkIns: _.inc(1)
          }
        })
    }

    return {
      success: true,
      data: {
        points: 10,
        message: '打卡成功，获得10积分'
      }
    }
  } catch (error) {
    console.error('打卡失败:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

