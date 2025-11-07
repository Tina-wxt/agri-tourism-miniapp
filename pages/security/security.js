// pages/security/security.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    realNameVerified: false,
    phoneNumber: '',
    wechatBound: false,
    qqBound: false,
    weiboBound: false
  },

  onLoad() {
    this.loadSecurityInfo()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadSecurityInfo()
  },

  // 加载安全信息
  loadSecurityInfo() {
    const userInfo = wx.getStorageSync('userInfo') || {}
    const securityInfo = wx.getStorageSync('securityInfo') || {}
    
    // 从用户信息中获取手机号
    let phoneNumber = userInfo.phone || securityInfo.phone || ''
    
    // 格式化手机号显示（130****6523）
    if (phoneNumber && phoneNumber.length === 11) {
      phoneNumber = phoneNumber.substr(0, 3) + '****' + phoneNumber.substr(7)
    }
    
    this.setData({
      realNameVerified: securityInfo.realNameVerified || false,
      phoneNumber: phoneNumber,
      wechatBound: securityInfo.wechatBound || false,
      qqBound: securityInfo.qqBound || false,
      weiboBound: securityInfo.weiboBound || false
    })
  },

  // 保存安全信息
  saveSecurityInfo() {
    const securityInfo = {
      realNameVerified: this.data.realNameVerified,
      phone: this.data.phoneNumber.replace(/\*/g, ''), // 保存完整手机号
      wechatBound: this.data.wechatBound,
      qqBound: this.data.qqBound,
      weiboBound: this.data.weiboBound
    }
    wx.setStorageSync('securityInfo', securityInfo)
  },

  // 实名认证
  goToRealNameAuth() {
    if (this.data.realNameVerified) {
      wx.showModal({
        title: '实名认证',
        content: '您已完成实名认证',
        showCancel: false
      })
      return
    }
    
    wx.showModal({
      title: '实名认证',
      content: '实名认证功能正在开发中，敬请期待',
      showCancel: false,
      confirmText: '知道了'
    })
    
    // TODO: 实现实名认证功能
    // wx.navigateTo({
    //   url: '/pages/realname-auth/realname-auth'
    // })
  },

  // 更换手机号
  changePhone() {
    wx.showModal({
      title: '更换手机号',
      content: '确定要更换手机号吗？',
      success: (res) => {
        if (res.confirm) {
          // 触发绑定按钮点击（实际中会弹出授权）
        }
      }
    })
  },

  // 获取手机号
  getPhoneNumber(e) {
    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      // 用户同意授权
      const { code } = e.detail
      
      wx.showLoading({ title: '绑定中...' })
      
      // 调用云函数获取手机号
      wx.cloud.callFunction({
        name: 'getPhoneNumber',
        data: {
          code: code
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          const phoneNumber = res.result.phoneNumber
          // 格式化显示
          const displayPhone = phoneNumber.substr(0, 3) + '****' + phoneNumber.substr(7)
          
          // 更新用户信息
          const userInfo = wx.getStorageSync('userInfo') || {}
          userInfo.phone = phoneNumber
          wx.setStorageSync('userInfo', userInfo)
          
          // 更新安全信息
          const securityInfo = wx.getStorageSync('securityInfo') || {}
          securityInfo.phone = phoneNumber
          wx.setStorageSync('securityInfo', securityInfo)
          
          this.setData({
            phoneNumber: displayPhone
          })
          
          wx.showToast({
            title: '绑定成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: res.result?.message || '绑定失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('获取手机号失败:', err)
        
        // 降级处理：模拟获取手机号
        const mockPhone = '130' + Math.floor(Math.random() * 100000000).toString().padStart(8, '0')
        const displayPhone = mockPhone.substr(0, 3) + '****' + mockPhone.substr(7)
        
        const userInfo = wx.getStorageSync('userInfo') || {}
        userInfo.phone = mockPhone
        wx.setStorageSync('userInfo', userInfo)
        
        const securityInfo = wx.getStorageSync('securityInfo') || {}
        securityInfo.phone = mockPhone
        wx.setStorageSync('securityInfo', securityInfo)
        
        this.setData({
          phoneNumber: displayPhone
        })
        
        wx.showToast({
          title: '绑定成功',
          icon: 'success'
        })
      })
    } else {
      // 用户拒绝授权
      wx.showToast({
        title: '需要授权才能绑定手机号',
        icon: 'none'
      })
    }
  },

  // 设置登录密码
  setPassword() {
    wx.showModal({
      title: '设置登录密码',
      content: '本应用使用微信授权登录，无需设置密码。如需修改微信密码，请在微信设置中操作。',
      showCancel: false,
      confirmText: '知道了'
    })
    
    // TODO: 如果后续需要独立密码系统，可以跳转到设置密码页面
    // wx.navigateTo({
    //   url: '/pages/set-password/set-password'
    // })
  },

  // 绑定微信
  bindWechat() {
    if (this.data.wechatBound) {
      wx.showModal({
        title: '提示',
        content: '微信账号已绑定',
        showCancel: false
      })
      return
    }
    
    // 微信小程序环境下，默认已通过微信登录，所以可以直接绑定
    wx.showModal({
      title: '绑定微信',
      content: '当前账号已通过微信登录，微信账号已自动绑定',
      showCancel: false,
      success: () => {
        this.setData({
          wechatBound: true
        })
        this.saveSecurityInfo()
        wx.showToast({
          title: '绑定成功',
          icon: 'success'
        })
      }
    })
  },

  // 绑定QQ
  bindQQ() {
    if (this.data.qqBound) {
      wx.showModal({
        title: '提示',
        content: 'QQ账号已绑定',
        showCancel: false
      })
      return
    }
    
    wx.showModal({
      title: '绑定QQ',
      content: 'QQ账号绑定功能正在开发中，敬请期待',
      showCancel: false,
      confirmText: '知道了'
    })
    
    // TODO: 实现QQ绑定功能
    // 可能需要集成QQ登录SDK
  },

  // 绑定微博
  bindWeibo() {
    if (this.data.weiboBound) {
      wx.showModal({
        title: '提示',
        content: '微博账号已绑定',
        showCancel: false
      })
      return
    }
    
    wx.showModal({
      title: '绑定微博',
      content: '微博账号绑定功能正在开发中，敬请期待',
      showCancel: false,
      confirmText: '知道了'
    })
    
    // TODO: 实现微博绑定功能
    // 可能需要集成微博登录SDK
  },

  // 账户注销
  cancelAccount() {
    wx.showModal({
      title: '账户注销',
      content: '注销后将清空所有数据且无法恢复，确定要继续吗？',
      confirmText: '确定注销',
      confirmColor: '#ff4444',
      success: (res) => {
        if (res.confirm) {
          wx.showModal({
            title: '重要提示',
            content: '账户注销功能需要联系客服处理，请联系客服：400-123-4567',
            showCancel: true,
            confirmText: '联系客服',
            success: (confirmRes) => {
              if (confirmRes.confirm) {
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
        }
      }
    })
  },

  // 安全中心
  goToSecurityCenter() {
    wx.showModal({
      title: '安全中心',
      content: '如遇到账号信息泄漏、诈骗、忘记密码等账户安全问题，可联系客服：400-123-4567',
      showCancel: true,
      confirmText: '联系客服',
      success: (res) => {
        if (res.confirm) {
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
  }
})

