// pages/weather-15day/weather-15day.js
Page({
  data: {
    cityName: '普宁',
    forecastSummary: '未来三天可能下雨',
    forecast15Days: []
  },

  onLoad() {
    this.load15DayForecast()
  },

  onPullDownRefresh() {
    this.load15DayForecast()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 加载15天天气预报
  load15DayForecast() {
    const now = new Date()
    const forecast15Days = []
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    
    for (let i = 0; i < 15; i++) {
      const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000)
      const month = date.getMonth() + 1
      const day = date.getDate()
      const weekDay = weekDays[date.getDay()]
      
      let label = ''
      if (i === 0) label = '今天'
      else if (i === 1) label = '明天'
      else label = weekDay
      
      // 根据日期生成天气数据
      let weather = '多云'
      let icon = '⛅'
      let tempMax = 28 + Math.floor(Math.random() * 5)
      let tempMin = 18 + Math.floor(Math.random() * 5)
      let precipitation = ''
      let airQuality = '良'
      let solarTerm = ''
      
      // 特殊日期处理
      if (i === 0) {
        tempMax = 29
        tempMin = 20
      } else if (i === 1) {
        tempMax = 31
        tempMin = 21
      } else if (i === 2) {
        tempMax = 32
        tempMin = 23
      } else if (i === 3) {
        tempMax = 28
        tempMin = 22
        weather = '阴'
        icon = '☁️'
      } else if (i === 4) {
        tempMax = 26
        tempMin = 21
        weather = '阵雨'
        icon = '🌧️'
        precipitation = '50%'
      } else if (i === 5) {
        tempMax = 25
        tempMin = 19
        weather = '阵雨'
        icon = '🌧️'
        precipitation = '60%'
      } else if (i === 6) {
        tempMax = 23
        tempMin = 18
        weather = '阴'
        icon = '☁️'
      }
      
      // 节气判断（示例：立冬）
      if (month === 11 && day === 7) {
        solarTerm = '立冬'
      }
      
      forecast15Days.push({
        date: `${month}月${day}日`,
        label: label,
        solarTerm: solarTerm,
        weather: weather,
        icon: icon,
        tempMax: tempMax,
        tempMin: tempMin,
        precipitation: precipitation,
        airQuality: airQuality
      })
    }
    
    this.setData({
      forecast15Days: forecast15Days
    })
  }
})

