// 云函数：批量导入数据
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 镇级数据
const townsData = [
  {
    "_id": "chigang",
    "name": "赤岗镇",
    "center": { "lat": 23.43, "lng": 116.19 },
    "color": "#FF6B6B",
    "description": "乡土文化+生态休闲",
    "spotCount": 3,
    "status": "active"
  },
  {
    "_id": "daba",
    "name": "大坝镇",
    "center": { "lat": 23.36, "lng": 116.17 },
    "color": "#4ECDC4",
    "description": "古八景+自然湿地",
    "spotCount": 3,
    "status": "active"
  }
  // ... 其他镇数据
]

// 景点数据示例（你需要把所有景点数据放在这里）
const scenicData = [
  {
    "_id": "chigang_001",
    "name": "赤岗山文化公园",
    "townId": "chigang",
    "coordinates": { "lat": 23.43, "lng": 116.17 },
    "category": "文化公园",
    "type": "公园休闲",
    "description": "依托赤岗山打造的公益性公园，集乡土文化展示、健身步道、休闲绿化于一体",
    "features": ["乡土文化展示", "健身步道", "休闲绿化"],
    "openTime": "全天开放",
    "ticketPrice": 0,
    "ticketInfo": "免费开放",
    "rating": 4.2,
    "checkIns": 156,
    "status": "active"
  }
  // ... 其他景点数据
]

exports.main = async (event, context) => {
  const { type } = event // 'towns' 或 'scenic'
  
  try {
    if (type === 'towns') {
      // 导入镇级数据
      const promises = townsData.map(town => 
        db.collection('towns').add({
          data: town
        }).catch(err => {
          console.log(`导入镇 ${town.name} 失败:`, err)
          return { success: false, error: err }
        })
      )
      
      const results = await Promise.all(promises)
      return {
        success: true,
        message: `成功导入 ${results.filter(r => r._id).length} 个镇`,
        results
      }
      
    } else if (type === 'scenic') {
      // 导入景点数据
      const promises = scenicData.map(spot => 
        db.collection('scenic_new').add({
          data: spot
        }).catch(err => {
          console.log(`导入景点 ${spot.name} 失败:`, err)
          return { success: false, error: err }
        })
      )
      
      const results = await Promise.all(promises)
      return {
        success: true,
        message: `成功导入 ${results.filter(r => r._id).length} 个景点`,
        results
      }
    }
    
  } catch (error) {
    console.error('导入数据失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}