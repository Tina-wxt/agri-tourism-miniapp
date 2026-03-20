// 统一的云函数调用封装
const cloud = wx.cloud

/**
 * 云函数API封装类
 * 统一管理所有云函数调用
 */
class CloudAPI {
  /**
   * 调用云函数的通用方法
   */
  async call(functionName, data = {}) {
    try {
      const res = await cloud.callFunction({
        name: functionName,
        data: data
      })
      
      if (res.result && res.result.success === false) {
        throw new Error(res.result.message || '操作失败')
      }
      
      return res.result
    } catch (error) {
      console.error(`云函数 ${functionName} 调用失败:`, error)
      throw error
    }
  }

  // ==================== 景点相关 ====================
  
  /**
   * 获取景点列表
   * @param {Object} params - { category, pageSize, pageNum }
   */
  async getSpots(params = {}) {
    return await this.call('getSpots', params)
  }

  /**
   * 获取景点详情
   * @param {String} spotId - 景点ID
   */
  async getSpotDetail(spotId) {
    return await this.call('getSpotDetail', { spotId })
  }

  // ==================== 评价相关 ====================
  
  /**
   * 创建评价
   */
  async createReview(params) {
    return await this.call('createReview', params)
  }

  /**
   * 获取景点评价列表
   */
  async getSpotReviews(spotId, params = {}) {
    return await this.call('getSpotReviews', { spotId, ...params })
  }

  /**
   * 点赞/取消点赞
   */
  async likeReview(reviewId) {
    return await this.call('likeReview', { reviewId })
  }

  /**
   * 回复评价
   */
  async replyReview(reviewId, content) {
    return await this.call('replyReview', { reviewId, content })
  }

  // ==================== 打卡相关 ====================
  
  /**
   * 创建打卡记录
   */
  async createCheckin(params) {
    return await this.call('createCheckin', params)
  }

  /**
   * 获取打卡记录
   */
  async getCheckins(params = {}) {
    return await this.call('getCheckins', params)
  }

  /**
   * 获取打卡进度
   */
  async getCheckinProgress() {
    return await this.call('getCheckinProgress', {})
  }

  // ==================== 订单相关 ====================
  
  /**
   * 创建订单
   */
  async createOrder(params) {
    return await this.call('createOrder', params)
  }

  /**
   * 获取订单列表
   */
  async getOrders(params = {}) {
    return await this.call('getOrders', params)
  }

  /**
   * 获取订单详情
   */
  async getOrderDetail(orderId) {
    return await this.call('getOrderDetail', { orderId })
  }

  /**
   * 更新订单状态
   */
  async updateOrderStatus(orderId, status) {
    return await this.call('updateOrderStatus', { orderId, status })
  }

  /**
   * 取消订单
   */
  async cancelOrder(orderId) {
    return await this.call('cancelOrder', { orderId })
  }

  // ==================== 用户相关 ====================
  
  /**
   * 获取用户信息
   */
  async getUserInfo() {
    return await this.call('getUserInfo', {})
  }

  /**
   * 更新用户信息
   */
  async updateUserInfo(params) {
    return await this.call('updateUserInfo', params)
  }

  /**
   * 获取用户积分
   */
  async getUserPoints() {
    return await this.call('getUserPoints', {})
  }

  // ==================== 积分相关 ====================
  
  /**
   * 增加积分
   */
  async addPoints(points, type, description, relatedId) {
    return await this.call('addPoints', { 
      points, 
      type, 
      description, 
      relatedId 
    })
  }

  /**
   * 扣减积分
   */
  async deductPoints(points, type, description, relatedId) {
    return await this.call('deductPoints', { 
      points, 
      type, 
      description, 
      relatedId 
    })
  }

  /**
   * 获取积分历史
   */
  async getPointsHistory(params = {}) {
    return await this.call('getPointsHistory', params)
  }

  // ==================== 收藏相关 ====================
  
  /**
   * 添加收藏
   */
  async addFavorite(targetId, targetType) {
    return await this.call('addFavorite', { targetId, targetType })
  }

  /**
   * 取消收藏
   */
  async removeFavorite(targetId, targetType) {
    return await this.call('removeFavorite', { targetId, targetType })
  }

  /**
   * 获取收藏列表
   */
  async getFavorites(targetType) {
    return await this.call('getFavorites', { targetType })
  }

  // ==================== 优惠券相关 ====================
  
  /**
   * 获取优惠券列表
   */
  async getCoupons(params = {}) {
    return await this.call('getCoupons', params)
  }

  /**
   * 领取优惠券
   */
  async receiveCoupon(couponId) {
    return await this.call('receiveCoupon', { couponId })
  }

  /**
   * 获取用户优惠券
   */
  async getUserCoupons(status) {
    return await this.call('getUserCoupons', { status })
  }

  // ==================== 活动相关 ====================
  
  /**
   * 获取活动列表
   */
  async getActivities(params = {}) {
    return await this.call('getActivities', params)
  }

  /**
   * 获取活动详情
   */
  async getActivityDetail(activityId) {
    return await this.call('getActivityDetail', { activityId })
  }

  /**
   * 报名活动
   */
  async enrollActivity(params) {
    return await this.call('enrollActivity', params)
  }

  // ==================== 排行榜相关 ====================
  
  /**
   * 获取排行榜
   */
  async getLeaderboard(type) {
    return await this.call('getLeaderboard', { type })
  }
}

// 导出单例
module.exports = new CloudAPI()

