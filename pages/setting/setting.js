// pages/setting/setting.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    isLogin: false,
    language: '简体中文',
    cacheSize: '0MB',
    locationEnabled: false,
    notificationEnabled: true,
    autoPlayVideo: true
  },

  onLoad() {
    this.checkLoginStatus()
    this.loadSettings()
    this.calculateCacheSize()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.checkLoginStatus()
    this.calculateCacheSize()
  },

  // 检查登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    this.setData({
      isLogin: !!userInfo
    })
  },

  // 加载设置
  loadSettings() {
    const settings = wx.getStorageSync('appSettings') || {}
    this.setData({
      language: settings.language || '简体中文',
      locationEnabled: settings.locationEnabled !== undefined ? settings.locationEnabled : false,
      notificationEnabled: settings.notificationEnabled !== undefined ? settings.notificationEnabled : true,
      autoPlayVideo: settings.autoPlayVideo !== undefined ? settings.autoPlayVideo : true
    })
  },

  // 保存设置
  saveSettings() {
    const settings = {
      language: this.data.language,
      locationEnabled: this.data.locationEnabled,
      notificationEnabled: this.data.notificationEnabled,
      autoPlayVideo: this.data.autoPlayVideo
    }
    wx.setStorageSync('appSettings', settings)
  },

  // 计算缓存大小
  calculateCacheSize() {
    try {
      const info = wx.getStorageInfoSync()
      // 简单估算，实际应该计算具体大小
      const size = (info.keys.length * 2).toFixed(1) // 粗略估算
      this.setData({
        cacheSize: `${size}MB`
      })
    } catch (e) {
      this.setData({
        cacheSize: '0MB'
      })
    }
  },

  // 跳转到收货地址
  goToAddress() {
    wx.navigateTo({
      url: '/pages/address-list/address-list'
    })
  },

  // 跳转到账户安全
  goToSecurity() {
    if (!this.data.isLogin) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        showCancel: false
      })
      return
    }
    wx.navigateTo({
      url: '/pages/security/security'
    })
  },

  // 跳转到消息通知设置
  goToNotification() {
    wx.showModal({
      title: '消息通知',
      content: '您可以在微信设置中管理消息通知权限',
      showCancel: false
    })
  },

  // 跳转到隐私设置
  goToPrivacy() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  // 切换语言
  changeLanguage() {
    wx.showActionSheet({
      itemList: ['简体中文', '繁体中文', 'English'],
      success: (res) => {
        const languages = ['简体中文', '繁体中文', 'English']
        this.setData({
          language: languages[res.tapIndex]
        })
        this.saveSettings()
        wx.showToast({
          title: '已切换',
          icon: 'success'
        })
      }
    })
  },

  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '提示',
      content: '确定要清除缓存吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清除中...' })
          
          // 清除部分缓存（保留重要数据）
          try {
            const keysToKeep = ['userInfo', 'appSettings', 'cart']
            const allKeys = wx.getStorageInfoSync().keys
            
            allKeys.forEach(key => {
              if (!keysToKeep.includes(key)) {
                wx.removeStorageSync(key)
              }
            })
            
            wx.hideLoading()
            this.calculateCacheSize()
            wx.showToast({
              title: '清除成功',
              icon: 'success'
            })
          } catch (e) {
            wx.hideLoading()
            wx.showToast({
              title: '清除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  // 定位服务开关变化
  onLocationChange(e) {
    const checked = e.detail
    if (checked) {
      // 开启定位
      wx.getSetting({
        success: (res) => {
          if (res.authSetting['scope.userLocation']) {
            // 已授权
            this.setData({
              locationEnabled: true
            })
            this.saveSettings()
          } else {
            // 未授权，请求授权
            wx.authorize({
              scope: 'scope.userLocation',
              success: () => {
                this.setData({
                  locationEnabled: true
                })
                this.saveSettings()
              },
              fail: () => {
                // 授权失败，恢复开关状态
                this.setData({
                  locationEnabled: false
                })
                wx.showModal({
                  title: '提示',
                  content: '需要在设置中开启定位权限',
                  showCancel: false
                })
              }
            })
          }
        }
      })
    } else {
      // 关闭定位
      this.setData({
        locationEnabled: false
      })
      this.saveSettings()
    }
  },

  // 推送通知开关变化
  onNotificationChange(e) {
    const checked = e.detail
    this.setData({
      notificationEnabled: checked
    })
    this.saveSettings()
  },

  // 自动播放视频开关变化
  onAutoPlayChange(e) {
    const checked = e.detail
    this.setData({
      autoPlayVideo: checked
    })
    this.saveSettings()
  },

  // 查看隐私政策
  viewPrivacyPolicy() {
    wx.navigateTo({
      url: '/pages/privacy-policy/privacy-policy'
    })
  },

  // 意见反馈
  goToFeedback() {
    wx.showModal({
      title: '意见反馈',
      content: '您可以通过以下方式反馈意见：\n1. 联系客服\n2. 在帮助中心提交反馈',
      showCancel: true,
      confirmText: '去反馈',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/help/help'
          })
        }
      }
    })
  },

  // 联系客服
  contactService() {
    wx.showActionSheet({
      itemList: ['在线客服', '客服电话：400-123-4567'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showToast({
            title: '在线客服功能开发中',
            icon: 'none'
          })
        } else if (res.tapIndex === 1) {
          wx.makePhoneCall({
            phoneNumber: '400-123-4567',
            fail: () => {
              wx.showToast({
                title: '拨号失败',
                icon: 'none'
              })
            }
          })
        }
      }
    })
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除用户信息
          wx.removeStorageSync('userInfo')
          app.globalData.userInfo = null
          
          this.setData({
            isLogin: false
          })
          
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          })
          
          // 延迟返回上一页
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      }
    })
  }
})
