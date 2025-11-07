// pages/weather/weather.js
const app = getApp()

// 天气API配置（可替换为真实API）
const WEATHER_CONFIG = {
  // 和风天气API配置（需要注册获取key）
  // key: 'YOUR_HEFENG_API_KEY',
  // baseUrl: 'https://devapi.qweather.com/v7',
  
  // 或者使用OpenWeatherMap
  // key: 'YOUR_OPENWEATHER_API_KEY',
  // baseUrl: 'https://api.openweathermap.org/data/2.5',
  
  // 当前使用模拟数据，实际部署时请替换为真实API
  useMockData: true
}

Page({
  data: {
    showAIFloat: false,
    loading: false,
    cityName: '普宁',
    currentTime: '10:46',
    currentWeather: {
      temp: 26,
      weather: '多云',
      tempMin: 20,
      tempMax: 29,
      aqi: 52
    },
    hourlyForecast: [],
    dailyForecast: [],
    weatherMetrics: [],
    sunTimes: {
      sunrise: '06:24',
      sunset: '17:34'
    },
    aqiIndicatorPosition: 10, // AQI指示器位置百分比
    sunPosition: 30, // 太阳位置百分比（根据当前时间计算）
    lifeSuggestions: []
  },

  onLoad() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.updateTime()
    this.getLocation()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.updateTime()
    // 每日自动更新天气数据
    this.checkAndUpdateWeather()
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadWeatherData()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 更新当前时间
  updateTime() {
    const now = new Date()
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    this.setData({
      currentTime: `${hours}:${minutes}`
    })
    
    // 计算太阳位置
    this.calculateSunPosition()
    
    // 每分钟更新一次时间
    if (this.timeInterval) {
      clearInterval(this.timeInterval)
    }
    this.timeInterval = setInterval(() => {
      this.updateTime()
    }, 60000)
  },

  // 计算太阳位置（根据当前时间在日出日落之间的位置）
  calculateSunPosition() {
    const now = new Date()
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentMinutes = currentHour * 60 + currentMinute
    
    const sunrise = this.data.sunTimes.sunrise.split(':')
    const sunset = this.data.sunTimes.sunset.split(':')
    const sunriseMinutes = parseInt(sunrise[0]) * 60 + parseInt(sunrise[1])
    const sunsetMinutes = parseInt(sunset[0]) * 60 + parseInt(sunset[1])
    
    let position = 0
    if (currentMinutes < sunriseMinutes) {
      position = 0
    } else if (currentMinutes > sunsetMinutes) {
      position = 100
    } else {
      position = ((currentMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)) * 100
    }
    
    this.setData({
      sunPosition: position
    })
  },

  // 获取位置信息
  getLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        // 根据经纬度获取城市名称（可调用逆地理编码API）
        this.loadWeatherData(res.latitude, res.longitude)
      },
      fail: () => {
        // 使用默认位置
        this.loadWeatherData(23.3, 116.2) // 普宁大致坐标
      }
    })
  },

  // 检查并更新天气数据（每日自动更新）
  checkAndUpdateWeather() {
    const lastUpdateDate = wx.getStorageSync('weatherLastUpdateDate')
    const today = new Date().toDateString()
    
    // 如果今天还没更新，或者没有缓存数据，则加载数据
    if (lastUpdateDate !== today || !this.data.currentWeather.temp) {
      this.loadWeatherData()
      wx.setStorageSync('weatherLastUpdateDate', today)
    } else {
      // 如果有缓存数据，直接使用（但更新时间）
      this.setData({ loading: false })
    }
  },

  // 加载天气数据
  loadWeatherData(lat = null, lon = null) {
    this.setData({ loading: true })

    if (WEATHER_CONFIG.useMockData) {
      // 使用模拟数据
      this.loadMockWeatherData()
    } else {
      // 调用真实天气API
      this.loadRealWeatherData(lat, lon)
    }
  },

  // 加载真实天气数据（需要配置API key）
  async loadRealWeatherData(lat, lon) {
    try {
      // 示例：和风天气API调用
      // const locationRes = await this.callAPI(`${WEATHER_CONFIG.baseUrl}/city/lookup?location=${lon},${lat}&key=${WEATHER_CONFIG.key}`)
      // const cityId = locationRes.location[0].id
      
      // const weatherRes = await this.callAPI(`${WEATHER_CONFIG.baseUrl}/weather/now?location=${cityId}&key=${WEATHER_CONFIG.key}`)
      // const forecastRes = await this.callAPI(`${WEATHER_CONFIG.baseUrl}/weather/7d?location=${cityId}&key=${WEATHER_CONFIG.key}`)
      // const hourlyRes = await this.callAPI(`${WEATHER_CONFIG.baseUrl}/weather/24h?location=${cityId}&key=${WEATHER_CONFIG.key}`)
      // const airRes = await this.callAPI(`${WEATHER_CONFIG.baseUrl}/air/now?location=${cityId}&key=${WEATHER_CONFIG.key}`)
      
      // 处理真实数据...
      
      // 暂时使用模拟数据
      this.loadMockWeatherData()
    } catch (error) {
      console.error('加载天气数据失败:', error)
      wx.showToast({
        title: '加载失败，使用缓存数据',
        icon: 'none'
      })
      this.loadMockWeatherData()
    }
  },

  // 加载模拟天气数据
  loadMockWeatherData() {
    const now = new Date()
    
    // 当前天气
    const currentWeather = {
      temp: 26,
      weather: '多云',
      tempMin: 20,
      tempMax: 29,
      aqi: 52,
      feelsLike: 29,
      humidity: 63,
      wind: '北风',
      windLevel: '1级',
      pressure: 1009,
      visibility: 26,
      uv: 3
    }

    // 逐时天气预报（24小时完整数据）
    const hourlyForecast = []
    const currentHour = now.getHours()
    
    // 添加"现在"
    hourlyForecast.push({
      time: '现在',
      icon: '⛅',
      temp: 26
    })
    
    // 生成接下来24小时的天气预报
    // 根据时间段设置不同的温度和天气
    for (let i = 1; i <= 24; i++) {
      const targetHour = (currentHour + i) % 24
      
      // 根据时间段确定温度和天气图标
      let temp, icon
      
      if (targetHour >= 6 && targetHour < 12) {
        // 早晨：温度逐渐上升 20-26度
        temp = 20 + Math.floor((targetHour - 6) * 1.0)
        icon = targetHour < 8 ? '🌅' : '☀️'
      } else if (targetHour >= 12 && targetHour < 18) {
        // 下午：温度较高 28-31度
        temp = 28 + Math.floor((targetHour - 12) * 0.5)
        if (temp > 31) temp = 31
        icon = '☀️'
      } else if (targetHour >= 18 && targetHour < 22) {
        // 傍晚：温度逐渐下降 26-22度
        temp = 28 - Math.floor((targetHour - 18) * 1.5)
        if (temp < 22) temp = 22
        icon = '🌇'
      } else {
        // 夜间：温度较低 18-20度
        if (targetHour >= 22 || targetHour < 6) {
          temp = 20 - Math.floor((targetHour >= 22 ? targetHour - 22 : targetHour + 2) * 0.3)
          if (temp < 18) temp = 18
          icon = '🌙'
        } else {
          temp = 20
          icon = '⛅'
        }
      }
      
      // 特殊时间段调整（匹配参考图）
      if (targetHour === 12) {
        temp = 29
        icon = '☀️'
      } else if (targetHour === 13) {
        temp = 29
        icon = '☀️'
      } else if (targetHour === 14) {
        temp = 29
        icon = '☀️'
      } else if (targetHour === 15) {
        temp = 26
        icon = '⛅'
      } else if (targetHour === 16) {
        temp = 26
        icon = '⛅'
      }
      
      hourlyForecast.push({
        time: `${String(targetHour).padStart(2, '0')}:00`,
        icon: icon,
        temp: temp
      })
    }

    // 多日天气预报
    const dailyForecast = []
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const labels = ['昨天', '今天', '明天']
    
    for (let i = -1; i < 6; i++) {
      const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000)
      const month = date.getMonth() + 1
      const day = date.getDate()
      const weekDay = weekDays[date.getDay()]
      
      let label = ''
      if (i === -1) label = '昨天'
      else if (i === 0) label = '今天'
      else if (i === 1) label = '明天'
      else label = weekDay
      
      let icon = '⛅'
      let precipitation = ''
      if (i === 4) {
        icon = '🌧️'
        precipitation = '70%'
      } else if (i === 5) {
        icon = '🌧️'
        precipitation = '60%'
      } else if (i === 3) {
        icon = '☁️'
      }
      
      // 根据参考图调整温度：昨天(25°/19°)、今天(29°/20°)、明天(31°/21°)、周日(32°/23°)、周一(28°/22°)
      const tempMax = i === -1 ? 25 : (i === 0 ? 29 : (i === 1 ? 31 : (i === 2 ? 32 : (i === 3 ? 28 : (i === 4 ? 26 : 25)))))
      const tempMin = i === -1 ? 19 : (i === 0 ? 20 : (i === 1 ? 21 : (i === 2 ? 23 : (i === 3 ? 22 : (i === 4 ? 21 : 19)))))
      
      dailyForecast.push({
        date: `${month}月${day}日`,
        label: label,
        icon: icon,
        tempMax: tempMax,
        tempMin: tempMin,
        precipitation: precipitation
      })
    }

    // 气象指标
    const weatherMetrics = [
      { name: '紫外线', icon: '☀️', value: '3弱' },
      { name: '体感温度', icon: '🌡️', value: '29°' },
      { name: '湿度', icon: '💧', value: '63%' },
      { name: '北风', icon: '💨', value: '1级' },
      { name: '气压', icon: '📊', value: '1009百帕' },
      { name: '能见度', icon: '👁️', value: '26千米' }
    ]

    // 生活建议
    const lifeSuggestions = [
      { name: '宜穿短袖', icon: '👕' },
      { name: '适当防晒', icon: '☂️' },
      { name: '脸部控油', icon: '😷' },
      { name: '感冒易发', icon: '🤧' },
      { name: '适宜洗车', icon: '🚗' },
      { name: '适宜室内运动', icon: '🏃' },
      { name: '交通条件良好', icon: '🚌' },
      { name: '适宜旅游', icon: '🏝️' },
      { name: '较适宜钓鱼', icon: '🎣' }
    ]

    // 计算AQI指示器位置（52在0-300范围内，约17%）
    const aqiPosition = (52 / 300) * 100

    this.setData({
      currentWeather: currentWeather,
      hourlyForecast: hourlyForecast,
      dailyForecast: dailyForecast,
      weatherMetrics: weatherMetrics,
      lifeSuggestions: lifeSuggestions,
      aqiIndicatorPosition: aqiPosition,
      loading: false
    })
  },

  // 调用API（云函数或HTTP请求）
  callAPI(url) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: url,
        method: 'GET',
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data)
          } else {
            reject(new Error(`API请求失败: ${res.statusCode}`))
          }
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  },

  // 刷新天气
  refreshWeather() {
    this.loadWeatherData()
    wx.showToast({
      title: '已更新',
      icon: 'success',
      duration: 1500
    })
  },

  // 跳转到15天天气预报页面
  goTo15DayForecast() {
    wx.navigateTo({
      url: '/pages/weather-15day/weather-15day'
    })
  },

  onUnload() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval)
    }
  }
})
