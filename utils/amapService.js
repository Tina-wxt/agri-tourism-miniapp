/**
 * 高德地图服务封装
 * 提供路线规划、POI搜索等功能
 * 
 * 使用说明：
 * 1. 在高德开放平台注册并获取API Key
 * 2. 在app.json中配置合法域名：https://restapi.amap.com
 * 3. 在小程序后台配置request合法域名
 */

// 高德地图小程序ID
const AMAP_KEY = 'e80f42b8cfa255a9069b3f8dc6f2f721';

/**
 * 高德地图服务类
 */
class AmapService {
  constructor() {
    this.baseUrl = 'https://restapi.amap.com/v3';
    this.key = AMAP_KEY;
  }

  /**
   * 设置API Key
   */
  setKey(key) {
    this.key = key;
  }

  /**
   * 发送请求
   */
  request(url, data = {}) {
    return new Promise((resolve, reject) => {
      // 添加API Key和输出格式
      data.key = this.key;
      data.output = 'JSON';

      wx.request({
        url: `${this.baseUrl}${url}`,
        data: data,
        method: 'GET',
        success: (res) => {
          if (res.statusCode === 200) {
            if (res.data.status === '1') {
              resolve(res.data);
            } else {
              console.error('高德地图API错误:', res.data.info);
              reject(new Error(res.data.info || '请求失败'));
            }
          } else {
            reject(new Error('网络请求失败'));
          }
        },
        fail: (err) => {
          console.error('高德地图请求失败:', err);
          reject(err);
        }
      });
    });
  }

  /**
   * 路线规划 - 步行
   * @param {Number} originLng 起点经度
   * @param {Number} originLat 起点纬度
   * @param {Number} destinationLng 终点经度
   * @param {Number} destinationLat 终点纬度
   */
  async planWalkingRoute(originLng, originLat, destinationLng, destinationLat) {
    try {
      const result = await this.request('/direction/walking', {
        origin: `${originLng},${originLat}`,
        destination: `${destinationLng},${destinationLat}`
      });
      return this.parseRoute(result);
    } catch (error) {
      console.error('步行路线规划失败:', error);
      throw error;
    }
  }

  /**
   * 路线规划 - 驾车
   * @param {Number} originLng 起点经度
   * @param {Number} originLat 起点纬度
   * @param {Number} destinationLng 终点经度
   * @param {Number} destinationLat 终点纬度
   */
  async planDrivingRoute(originLng, originLat, destinationLng, destinationLat) {
    try {
      const result = await this.request('/direction/driving', {
        origin: `${originLng},${originLat}`,
        destination: `${destinationLng},${destinationLat}`
      });
      return this.parseRoute(result);
    } catch (error) {
      console.error('驾车路线规划失败:', error);
      throw error;
    }
  }

  /**
   * 路线规划 - 公交
   * @param {Number} originLng 起点经度
   * @param {Number} originLat 起点纬度
   * @param {Number} destinationLng 终点经度
   * @param {Number} destinationLat 终点纬度
   * @param {String} city 城市代码（如：'0754'）
   */
  async planTransitRoute(originLng, originLat, destinationLng, destinationLat, city = '0754') {
    try {
      const result = await this.request('/direction/transit/integrated', {
        origin: `${originLng},${originLat}`,
        destination: `${destinationLng},${destinationLat}`,
        city: city
      });
      return this.parseRoute(result);
    } catch (error) {
      console.error('公交路线规划失败:', error);
      throw error;
    }
  }

  /**
   * 解析路线数据
   */
  parseRoute(result) {
    if (!result.route || !result.route.paths || result.route.paths.length === 0) {
      throw new Error('未找到路线');
    }

    const route = result.route.paths[0];
    const steps = route.steps || [];
    const polyline = [];

    // 解析路径点
    steps.forEach(step => {
      if (step.polyline) {
        const points = step.polyline.split(';');
        points.forEach(point => {
          const [lng, lat] = point.split(',');
          polyline.push({
            longitude: parseFloat(lng),
            latitude: parseFloat(lat)
          });
        });
      }
    });

    return {
      distance: route.distance, // 距离（米）
      duration: route.duration, // 时间（秒）
      polyline: polyline, // 路径点数组
      steps: steps.map(step => ({
        instruction: step.instruction, // 指示信息
        road: step.road, // 道路名称
        distance: step.distance, // 距离
        duration: step.duration, // 时间
        polyline: step.polyline // 路径点
      }))
    };
  }

  /**
   * POI搜索
   * @param {String} keywords 关键字
   * @param {String} city 城市（可选）
   * @param {Number} page 页码
   * @param {Number} pageSize 每页数量
   */
  async searchPOI(keywords, city = '', page = 1, pageSize = 20) {
    try {
      const result = await this.request('/place/text', {
        keywords: keywords,
        city: city,
        page: page,
        offset: pageSize
      });
      return result.pois || [];
    } catch (error) {
      console.error('POI搜索失败:', error);
      throw error;
    }
  }

  /**
   * 周边POI搜索（基于坐标）
   * @param {Number} lng 经度
   * @param {Number} lat 纬度
   * @param {String} keywords 关键词（可选）
   * @param {Number} radius 半径米
   * @param {Number} page 页码
   * @param {Number} pageSize 每页数量
   */
  async searchNearbyPOI(lng, lat, keywords = '', radius = 3000, page = 1, pageSize = 20) {
    try {
      const result = await this.request('/place/around', {
        location: `${lng},${lat}`,
        keywords,
        radius,
        page,
        offset: pageSize,
        sortrule: 'distance'
      });
      return result.pois || [];
    } catch (error) {
      console.error('周边POI搜索失败:', error);
      throw error;
    }
  }

  /**
   * 地理编码（地址转坐标）
   * @param {String} address 地址
   * @param {String} city 城市
   */
  async geocode(address, city = '') {
    try {
      const result = await this.request('/geocode/geo', {
        address: address,
        city: city
      });
      if (result.geocodes && result.geocodes.length > 0) {
        const location = result.geocodes[0].location.split(',');
        return {
          longitude: parseFloat(location[0]),
          latitude: parseFloat(location[1])
        };
      }
      return null;
    } catch (error) {
      console.error('地理编码失败:', error);
      throw error;
    }
  }

  /**
   * 逆地理编码（坐标转地址）
   * @param {Number} lng 经度
   * @param {Number} lat 纬度
   */
  async reverseGeocode(lng, lat) {
    try {
      const result = await this.request('/geocode/regeo', {
        location: `${lng},${lat}`
      });
      if (result.regeocode) {
        return {
          address: result.regeocode.formatted_address,
          addressComponent: result.regeocode.addressComponent
        };
      }
      return null;
    } catch (error) {
      console.error('逆地理编码失败:', error);
      throw error;
    }
  }
}

// 创建单例
const amapService = new AmapService();

// 如果app.js中有配置，可以设置API Key
// amapService.setKey(getApp().globalData.amapKey);

module.exports = amapService;





