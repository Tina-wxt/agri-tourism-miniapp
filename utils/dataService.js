/**
 * 数据服务工具类
 * 统一管理所有数据接口调用
 */

/**
 * 调用getData云函数
 * @param {Object} params - 请求参数
 * @returns {Promise}
 */
function callGetData(params) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'getData',
      data: params,
      success: (res) => {
        if (res.result && res.result.success) {
          resolve(res.result)
        } else {
          reject(new Error(res.result?.error || '数据获取失败'))
        }
      },
      fail: (err) => {
        console.error('云函数调用失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 数据服务类
 */
class DataService {
  
  // ========== 农产品相关 ==========
  
  /**
   * 获取农产品列表
   * @param {Object} options - 查询选项
   * @param {Object} options.filter - 筛选条件 {category: 'fruits'}
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   */
  static async getProducts(options = {}) {
    return callGetData({
      collection: 'products',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  /**
   * 获取农产品详情
   */
  static async getProductDetail(id) {
    return callGetData({
      collection: 'products',
      action: 'detail',
      id
    })
  }

  /**
   * 搜索农产品
   */
  static async searchProducts(keyword, options = {}) {
    return callGetData({
      collection: 'products',
      action: 'search',
      keyword,
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  // ========== 景点相关 ==========
  
  /**
   * 获取景点列表
   */
  static async getScenic(options = {}) {
    return callGetData({
      collection: 'scenic',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  /**
   * 获取景点详情
   */
  static async getScenicDetail(id) {
    return callGetData({
      collection: 'scenic',
      action: 'detail',
      id
    })
  }

  // ========== 住宿相关 ==========
  
  /**
   * 获取住宿列表
   */
  static async getHotels(options = {}) {
    return callGetData({
      collection: 'hotels',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  /**
   * 获取住宿详情
   */
  static async getHotelDetail(id) {
    return callGetData({
      collection: 'hotels',
      action: 'detail',
      id
    })
  }

  // ========== 活动相关 ==========
  
  /**
   * 获取农场列表
   */
  static async getFarms(options = {}) {
    return callGetData({
      collection: 'farms',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  /**
   * 获取活动列表
   */
  static async getActivities(options = {}) {
    return callGetData({
      collection: 'activities',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  /**
   * 获取活动详情
   */
  static async getActivityDetail(id) {
    return callGetData({
      collection: 'activities',
      action: 'detail',
      id
    })
  }

  // ========== 美食相关 ==========
  
  /**
   * 获取美食列表
   */
  static async getFoods(options = {}) {
    return callGetData({
      collection: 'foods',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  // ========== 非遗相关 ==========
  
  /**
   * 获取非遗列表
   */
  static async getHeritage(options = {}) {
    return callGetData({
      collection: 'heritage',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  // ========== 文化知识库 ==========
  
  /**
   * 获取知识库列表
   */
  static async getKnowledge(options = {}) {
    return callGetData({
      collection: 'knowledge',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 50
    })
  }

  // ========== 动态/笔记 ==========

  /**
   * 获取动态列表
   */
  static async getPosts(options = {}) {
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: 'getPosts',
        data: {
          type: options.type || 'latest',
          relatedType: options.relatedType,
          relatedId: options.relatedId,
          page: options.page || 1,
          pageSize: options.pageSize || 20
        },
        success: (res) => {
          if (res.result && res.result.success) {
            resolve(res.result)
          } else {
            reject(new Error(res.result?.message || '动态获取失败'))
          }
        },
        fail: (err) => {
          console.error('云函数getPosts调用失败:', err)
          reject(err)
        }
      })
    })
  }

  // ========== 其他 ==========
  
  /**
   * 获取商品分类
   */
  static async getCategories() {
    return callGetData({
      collection: 'categories',
      action: 'list',
      pageSize: 100
    })
  }

  /**
   * 获取轮播图
   */
  static async getBanners() {
    return callGetData({
      collection: 'banners',
      action: 'list',
      pageSize: 10
    })
  }

  /**
   * 获取优惠券
   */
  static async getCoupons(options = {}) {
    return callGetData({
      collection: 'coupons',
      action: 'list',
      filter: options.filter || {},
      page: options.page || 1,
      pageSize: options.pageSize || 20
    })
  }

  // ========== 通用搜索 ==========
  
  /**
   * 全局搜索
   */
  static async globalSearch(keyword, options = {}) {
    const collections = ['products', 'scenic', 'hotels', 'activities', 'foods', 'heritage', 'knowledge']
    const searchPromises = collections.map(collection => 
      callGetData({
        collection,
        action: 'search',
        keyword,
        pageSize: 10
      }).catch(err => {
        console.warn(`搜索${collection}失败:`, err)
        return { success: true, data: [] }
      })
    )

    const results = await Promise.all(searchPromises)
    
    return {
      success: true,
      data: {
        products: results[0].data || [],
        scenic: results[1].data || [],
        hotels: results[2].data || [],
        activities: results[3].data || [],
        foods: results[4].data || [],
        heritage: results[5].data || [],
        knowledge: results[6].data || []
      }
    }
  }
}

module.exports = DataService
