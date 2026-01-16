// 云函数：获取打卡排行榜
// 返回打卡数量和积分排行榜

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { OPENID } = wxContext
  
  try {
    // 1. 获取打卡排行榜（按打卡数量排序）
    const checkinRankResult = await db.collection('userProfiles')
      .field({
        _openid: true,
        nickName: true,
        avatarUrl: true,
        checkinCount: true,
        points: true
      })
      .orderBy('checkinCount', 'desc')
      .limit(50)
      .get()
    
    // 2. 获取积分排行榜（按积分排序）
    const pointsRankResult = await db.collection('userProfiles')
      .field({
        _openid: true,
        nickName: true,
        avatarUrl: true,
        checkinCount: true,
        points: true
      })
      .orderBy('points', 'desc')
      .limit(50)
      .get()
    
    // 3. 查询当前用户排名
    const userDoc = await db.collection('userProfiles')
      .where({
        _openid: OPENID
      })
      .get()
    
    let myRank = {
      checkin: 999,
      points: 999
    }
    
    if (userDoc.data.length > 0) {
      const myCheckinCount = userDoc.data[0].checkinCount || 0
      const myPoints = userDoc.data[0].points || 0
      
      // 计算打卡排名
      const higherCheckinCount = await db.collection('userProfiles')
        .where({
          checkinCount: _.gt(myCheckinCount)
        })
        .count()
      myRank.checkin = higherCheckinCount.total + 1
      
      // 计算积分排名
      const higherPointsCount = await db.collection('userProfiles')
        .where({
          points: _.gt(myPoints)
        })
        .count()
      myRank.points = higherPointsCount.total + 1
    }
    
    return {
      success: true,
      data: {
        checkinRank: checkinRankResult.data,
        pointsRank: pointsRankResult.data,
        myRank: myRank
      }
    }
    
  } catch (err) {
    console.error('获取排行榜失败:', err)
    return {
      success: false,
      error: err.message
    }
  }
}

