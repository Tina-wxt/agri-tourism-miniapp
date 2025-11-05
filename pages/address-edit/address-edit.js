// pages/address-edit/address-edit.js
const app = getApp()
// 导入省市区数据（优先使用本地文件，避免 npm 构建问题）
let areaList = {}
try {
  // 优先尝试从 npm 包导入（如果已构建 npm）
  const npmData = require('@vant/area-data')
  areaList = npmData.areaList || npmData.default || npmData
} catch (e) {
  // 如果 npm 包导入失败，使用本地数据文件
  try {
    const areaData = require('../../utils/area-data.js')
    areaList = areaData.areaList || areaData.default || areaData
    console.log('使用本地省市区数据文件')
  } catch (e2) {
    console.error('无法加载省市区数据', e2)
    // 如果都失败，使用空数据
    areaList = {
      province_list: {},
      city_list: {},
      county_list: {}
    }
  }
}

Page({
  data: {
    showAIFloat: false,
    addressId: '', // 地址ID，空表示新增
    showAreaPopup: false, // 控制地区选择器弹窗
    areaCode: '', // 当前选中的地区编码
    areaList: areaList, // 省市区数据
    from: '', // 来源页面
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
    // 记录来源页面
    this.setData({ from: options.from || '' })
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
        // 用户取消操作，不需要处理
        if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
          return
        }
        
        // 权限拒绝等错误才需要处理
        if (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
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
          // 其他错误才记录日志
          console.error('选择地址失败:', err)
        }
      }
    })
  },

  // 打开地区选择器（使用 Vant 三级联动选择器）
  showAreaPicker() {
    // 如果有已选中的地区，设置默认值
    let areaCode = ''
    if (this.data.form.province && this.data.form.city && this.data.form.district) {
      // 尝试根据已选中的地区名称查找对应的编码
      areaCode = this.findAreaCode(this.data.form.province, this.data.form.city, this.data.form.district)
    }
    
    this.setData({
      showAreaPopup: true,
      areaCode: areaCode
    })
  },

  // 根据省市区名称查找对应的编码
  findAreaCode(province, city, district) {
    const { province_list, city_list, county_list } = this.data.areaList
    
    // 查找省份编码
    let provinceCode = ''
    for (let code in province_list) {
      if (province_list[code] === province) {
        provinceCode = code
        break
      }
    }
    
    if (!provinceCode) return ''
    
    // 查找城市编码（需要匹配省份下的城市）
    let cityCode = ''
    for (let code in city_list) {
      if (code.startsWith(provinceCode.substring(0, 2)) && city_list[code] === city) {
        cityCode = code
        break
      }
    }
    
    if (!cityCode) return provinceCode
    
    // 查找区县编码（需要匹配城市下的区县）
    for (let code in county_list) {
      if (code.startsWith(cityCode.substring(0, 4)) && county_list[code] === district) {
        return code
      }
    }
    
    return cityCode
  },

  // 地区选择器确认
  onAreaConfirm(e) {
    const { values } = e.detail
    if (values && values.length >= 3) {
      this.setData({
        'form.province': values[0].name,
        'form.city': values[1].name,
        'form.district': values[2].name,
        showAreaPopup: false
      })
      wx.showToast({
        title: '已选择地区',
        icon: 'success'
      })
    }
  },

  // 关闭地区选择器
  closeAreaPicker() {
    this.setData({
      showAreaPopup: false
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
          // 如果是从订单确认页跳转过来的，保存地址到本地供订单确认页读取
          if (this.data.from === 'order') {
            const savedAddress = {
              _id: addressId,
              name: form.name,
              phone: form.phone,
              province: form.province,
              city: form.city,
              district: form.district,
              detail: form.detail,
              isDefault: form.isDefault
            }
            wx.setStorageSync('selectedAddress', savedAddress)
          }
          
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
          // 如果是从订单确认页跳转过来的，保存地址到本地供订单确认页读取
          if (this.data.from === 'order') {
            const savedAddress = {
              _id: res.result.data._id,
              name: form.name,
              phone: form.phone,
              province: form.province,
              city: form.city,
              district: form.district,
              detail: form.detail,
              isDefault: form.isDefault
            }
            wx.setStorageSync('selectedAddress', savedAddress)
          }
          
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
