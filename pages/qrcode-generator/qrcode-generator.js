// pages/qrcode-generator/qrcode-generator.js
// 小程序码生成器（管理员工具）- 使用云函数生成真正的小程序码

const appData = require('../../utils/appData')

Page({
  data: {
    qrcodeTypes: [
      { name: '景点打卡', value: 'spot' },
      { name: '商品详情', value: 'product' }
    ],
    selectedType: 'spot',
    
    // 景点列表（从appData获取）
    spots: [],
    
    // 生成的小程序码列表
    generatedQRCodes: [],
    
    // 生成进度
    generating: false,
    currentProgress: 0,
    totalCount: 0
  },

  onLoad() {
    // 加载景点列表
    this.loadSpots()
  },

  // 加载景点列表
  loadSpots() {
    const spots = appData.scenic.map(item => ({
      id: String(item.id),
      name: item.name
    }))
    
    this.setData({
      spots: spots,
      totalCount: spots.length
    })
  },

  // 类型切换
  onTypeChange(e) {
    this.setData({
      selectedType: e.detail.value
    })
  },

  // 生成单个景点的小程序码
  async generateSingleQRCode(spot) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'generateQRCode',
        data: {
          spotId: spot.id,
          spotName: spot.name,
          type: 'spot'
        }
      })

      if (res.result && res.result.success) {
        return {
          name: spot.name,
          fileID: res.result.data.fileID,
          cloudPath: res.result.data.cloudPath,
          spotId: spot.id,
          success: true
        }
      } else {
        return {
          name: spot.name,
          spotId: spot.id,
          success: false,
          error: res.result.message || '生成失败'
        }
      }
    } catch (error) {
      console.error(`生成${spot.name}小程序码失败:`, error)
      return {
        name: spot.name,
        spotId: spot.id,
        success: false,
        error: error.message || '生成失败'
      }
    }
  },

  // 批量生成所有景点小程序码
  async generateAllSpotQRCodes() {
    const { spots } = this.data

    if (spots.length === 0) {
      wx.showToast({
        title: '没有景点数据',
        icon: 'none'
      })
      return
    }

    this.setData({
      generating: true,
      currentProgress: 0,
      generatedQRCodes: []
    })

    wx.showLoading({ title: '生成中 0/' + spots.length })

    const results = []

    // 逐个生成（避免并发太多）
    for (let i = 0; i < spots.length; i++) {
      const result = await this.generateSingleQRCode(spots[i])
      results.push(result)

      this.setData({
        currentProgress: i + 1,
        generatedQRCodes: results
      })

      wx.showLoading({ 
        title: `生成中 ${i + 1}/${spots.length}`
      })

      // 避免请求过快
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    wx.hideLoading()

    this.setData({
      generating: false
    })

    const successCount = results.filter(r => r.success).length
    const failCount = results.length - successCount

    wx.showModal({
      title: '生成完成',
      content: `成功：${successCount}个\n失败：${failCount}个`,
      showCancel: false,
      confirmText: '确定'
    })
  },

  // 下载单个小程序码
  async downloadQRCode(e) {
    const { fileid, name } = e.currentTarget.dataset

    if (!fileid) {
      wx.showToast({
        title: '小程序码不存在',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '下载中...' })

    try {
      // 下载文件到临时路径
      const downloadRes = await wx.cloud.downloadFile({
        fileID: fileid
      })

      // 保存到相册
      const saveRes = await wx.saveImageToPhotosAlbum({
        filePath: downloadRes.tempFilePath
      })

      wx.hideLoading()
      wx.showToast({
        title: '已保存到相册',
        icon: 'success'
      })
    } catch (error) {
      wx.hideLoading()
      
      if (error.errMsg && error.errMsg.includes('auth')) {
        wx.showModal({
          title: '需要授权',
          content: '需要您授权保存图片到相册',
          confirmText: '去授权',
          success: (res) => {
            if (res.confirm) {
              wx.openSetting()
            }
          }
        })
      } else {
        wx.showToast({
          title: '下载失败',
          icon: 'error'
        })
      }
      console.error('下载小程序码失败:', error)
    }
  },

  // 预览小程序码
  previewQRCode(e) {
    const { fileid } = e.currentTarget.dataset

    if (!fileid) {
      wx.showToast({
        title: '小程序码不存在',
        icon: 'none'
      })
      return
    }

    wx.cloud.downloadFile({
      fileID: fileid
    }).then(res => {
      wx.previewImage({
        urls: [res.tempFilePath],
        current: res.tempFilePath
      })
    }).catch(error => {
      wx.showToast({
        title: '预览失败',
        icon: 'error'
      })
      console.error('预览失败:', error)
    })
  },

  // 使用说明
  showGuide() {
    wx.showModal({
      title: '小程序码使用说明',
      content: '1. 点击"生成所有景点小程序码"\n2. 等待生成完成\n3. 点击小程序码可预览\n4. 点击"下载"保存到相册\n5. 打印并放置在对应景点\n6. 用户扫码即可自动打卡',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})

