// pages/address-edit/address-edit.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    addressId: '', // 地址ID，空表示新增
    form: {
      name: '',
      phone: '',
      province: '',
      city: '',
      district: '',
      detail: '',
      isDefault: false
    }
  },

  onLoad(options) {
    if (options.id) {
      // 编辑模式：加载地址详情
      this.loadAddressDetail(options.id)
    }
  },
  
  loadAddressDetail(addressId) {
    wx.showLoading({ title: '加载中...' })
    
    wx.cloud.callFunction({
      name: 'getAddresses'
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        const address = res.result.data.find(a => a._id === addressId)
        if (address) {
          this.setData({
            addressId: addressId,
            form: {
              name: address.name,
              phone: address.phone,
              province: address.province || '',
              city: address.city || '',
              district: address.district || '',
              detail: address.detail,
              isDefault: address.isDefault || false
            }
          })
        }
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载地址失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    })
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`form.${field}`]: e.detail.value || e.detail
    })
  },

  toggleDefault(e) {
    this.setData({
      'form.isDefault': e.detail
    })
  },

  // 使用微信官方地址选择器
  useWechatAddress() {
    wx.chooseAddress({
      success: (res) => {
        console.log('微信地址数据:', res)
        this.setData({
          'form.name': res.userName,
          'form.phone': res.telNumber,
          'form.province': res.provinceName,
          'form.city': res.cityName,
          'form.district': res.countyName,
          'form.detail': res.detailInfo
        })
        wx.showToast({
          title: '导入成功',
          icon: 'success'
        })
      },
      fail: (err) => {
        console.error('选择地址失败:', err)
        if (err.errMsg.indexOf('auth deny') !== -1) {
          wx.showModal({
            title: '需要授权',
            content: '请在小程序设置中开启"通讯地址"权限',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting()
              }
            }
          })
        } else {
          wx.showToast({
            title: '取消选择',
            icon: 'none'
          })
        }
      }
    })
  },

  // 打开地区选择（使用微信官方地址选择器）
  showAreaPicker() {
    wx.chooseAddress({
      success: (res) => {
        console.log('微信地址数据:', res)
        // 只填充省市区，不覆盖其他已填写的信息
        this.setData({
          'form.province': res.provinceName,
          'form.city': res.cityName,
          'form.district': res.countyName
        })
        wx.showToast({
          title: '已选择地区',
          icon: 'success'
        })
      },
      fail: (err) => {
        console.error('选择地址失败:', err)
        if (err.errMsg.indexOf('auth deny') !== -1 || err.errMsg.indexOf('cancel') !== -1) {
          // 用户取消或拒绝授权，提示手动输入
          wx.showModal({
            title: '提示',
            content: '请点击上方"从微信地址导入"按钮，或手动输入省市区信息',
            showCancel: false
          })
        }
      }
    })
  },

  save() {
    const { form, addressId } = this.data
    
    // 验证
    if (!form.name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }
    if (!/^1[3-9]\d{9}$/.test(form.phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!form.province || !form.city || !form.district) {
      wx.showToast({ title: '请选择省市区', icon: 'none' })
      return
    }
    if (!form.detail) {
      wx.showToast({ title: '请输入详细地址', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '保存中...' })
    
    if (addressId) {
      // 编辑地址
      wx.cloud.callFunction({
        name: 'updateAddress',
        data: {
          addressId: addressId,
          name: form.name,
          phone: form.phone,
          province: form.province,
          city: form.city,
          district: form.district,
          detail: form.detail,
          isDefault: form.isDefault
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '保存成功',
            icon: 'success',
            success: () => {
              setTimeout(() => {
                wx.navigateBack()
              }, 1000)
            }
          })
        } else {
          wx.showToast({
            title: res.result?.message || '保存失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('更新地址失败:', err)
        wx.showToast({
          title: '保存失败，请重试',
          icon: 'none'
        })
      })
    } else {
      // 添加新地址
      wx.cloud.callFunction({
        name: 'addAddress',
        data: {
          name: form.name,
          phone: form.phone,
          province: form.province,
          city: form.city,
          district: form.district,
          detail: form.detail,
          isDefault: form.isDefault
        }
      }).then(res => {
        wx.hideLoading()
        
        if (res.result && res.result.success) {
          wx.showToast({
            title: '添加成功',
            icon: 'success',
            success: () => {
              setTimeout(() => {
                wx.navigateBack()
              }, 1000)
            }
          })
        } else {
          wx.showToast({
            title: res.result?.message || '添加失败',
            icon: 'none'
          })
        }
      }).catch(err => {
        wx.hideLoading()
        console.error('添加地址失败:', err)
        wx.showToast({
          title: '添加失败，请重试',
          icon: 'none'
        })
      })
    }
  }
})
