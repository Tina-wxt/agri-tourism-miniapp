// pages/address-list/address-list.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    addresses: [],
    from: '' // 来源：order-订单页，其他-地址管理
  },

  onLoad(options) {
    this.setData({ from: options.from || '' })
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    this.loadAddresses()
  },

  loadAddresses() {
    wx.showLoading({ title: '加载中...' })
    
    wx.cloud.callFunction({
      name: 'getAddresses'
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        this.setData({ addresses: res.result.data || [] })
      } else {
        wx.showToast({
          title: res.result?.message || '加载失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载地址列表失败:', err)
      // 降级到本地存储
      const addresses = wx.getStorageSync('addresses') || []
      this.setData({ addresses })
    })
  },

  stopPropagation(e) {
    // 阻止冒泡到父级的 selectAddress
  },

  selectAddress(e) {
    const { index } = e.currentTarget.dataset
    const address = this.data.addresses[index]
    
    if (this.data.from === 'order') {
      wx.setStorageSync('selectedAddress', address)
      wx.navigateBack()
    }
  },

  editAddress(e) {
    console.log('editAddress 被调用', e)
    const { index } = e.currentTarget.dataset
    console.log('index:', index)
    console.log('addresses:', this.data.addresses)
    
    if (index === undefined) {
      wx.showToast({
        title: '获取地址信息失败',
        icon: 'none'
      })
      return
    }
    
    const address = this.data.addresses[index]
    console.log('选中的地址:', address)
    
    if (!address || !address._id) {
      wx.showToast({
        title: '地址数据异常',
        icon: 'none'
      })
      return
    }
    
    wx.navigateTo({
      url: `/pages/address-edit/address-edit?id=${address._id}&from=${this.data.from || ''}`
    })
  },

  deleteAddress(e) {
    console.log('deleteAddress 被调用', e)
    const { index } = e.currentTarget.dataset
    console.log('delete index:', index)
    
    if (index === undefined) {
      wx.showToast({
        title: '获取地址信息失败',
        icon: 'none'
      })
      return
    }
    
    const address = this.data.addresses[index]
    
    if (!address || !address._id) {
      wx.showToast({
        title: '地址数据异常',
        icon: 'none'
      })
      return
    }
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该地址吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          
          wx.cloud.callFunction({
            name: 'deleteAddress',
            data: {
              addressId: address._id
            }
          }).then(res => {
            wx.hideLoading()
            
            if (res.result && res.result.success) {
              wx.showToast({ title: '已删除', icon: 'success' })
              // 重新加载地址列表
              this.loadAddresses()
            } else {
              wx.showToast({
                title: res.result?.message || '删除失败',
                icon: 'none'
              })
            }
          }).catch(err => {
            wx.hideLoading()
            console.error('删除地址失败:', err)
            wx.showToast({
              title: '删除失败，请重试',
              icon: 'none'
            })
          })
        }
      }
    })
  },

  setDefault(e) {
    console.log('setDefault 被调用', e)
    const { index } = e.currentTarget.dataset
    console.log('setDefault index:', index)
    
    if (index === undefined) {
      wx.showToast({
        title: '获取地址信息失败',
        icon: 'none'
      })
      return
    }
    
    const address = this.data.addresses[index]
    
    if (!address || !address._id) {
      wx.showToast({
        title: '地址数据异常',
        icon: 'none'
      })
      return
    }
    
    wx.showLoading({ title: '设置中...' })
    
    wx.cloud.callFunction({
      name: 'updateAddress',
      data: {
        addressId: address._id,
        isDefault: true
      }
    }).then(res => {
      wx.hideLoading()
      
      if (res.result && res.result.success) {
        wx.showToast({ title: '已设为默认', icon: 'success' })
        // 重新加载地址列表
        this.loadAddresses()
      } else {
        wx.showToast({
          title: res.result?.message || '设置失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('设置默认地址失败:', err)
      wx.showToast({
        title: '设置失败，请重试',
        icon: 'none'
      })
    })
  },

  addAddress() {
    wx.navigateTo({
      url: `/pages/address-edit/address-edit?from=${this.data.from || ''}`
    })
  }
})
