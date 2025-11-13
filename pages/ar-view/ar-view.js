// pages/ar-view/ar-view.js
// AR 景点导览页面

Page({
  data: {
    // 摄像头相关
    flashOn: false,
    cameraDevicePosition: 'back',
    
    // AR 识别相关
    arDetected: false,
    detectedSpot: null,
    
    // 弹窗相关
    showARInfoPopup: false,
    
    // 模拟景点数据（实际应从云端获取）
    nearbySpots: [
      {
        id: 1,
        name: '南溪古镇',
        description: '南溪古镇是一个保存完好的明清古镇，具有深厚的文化底蕴。',
        address: '南溪县南溪镇',
        distance: '约 200m',
        rating: '4.8',
        images: ['cloud://xxx/spot1.jpg']
      },
      {
        id: 2,
        name: '兰寨南江文化创意基地',
        description: '集文化创意、艺术展示、休闲体验于一体的文化基地。',
        address: '南溪县兰寨村',
        distance: '约 500m',
        rating: '4.6',
        images: ['cloud://xxx/spot2.jpg']
      },
      {
        id: 3,
        name: '大湾古村',
        description: '保存完整的古村落，展现了传统农业文明的特色。',
        address: '南溪县大湾村',
        distance: '约 1km',
        rating: '4.5',
        images: ['cloud://xxx/spot3.jpg']
      }
    ]
  },

  onLoad(options) {
    // 请求摄像头权限
    this.requestCameraPermission()
    
    // 模拟 AR 识别（实际应使用真实的 AR 识别服务）
    this.startARDetection()
  },

  onUnload() {
    // 页面卸载时停止识别
    if (this.arDetectionTimer) {
      clearInterval(this.arDetectionTimer)
    }
  },

  // ========== 权限相关 ==========

  // 请求摄像头权限
  requestCameraPermission() {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.camera']) {
          wx.authorize({
            scope: 'scope.camera',
            success: () => {
              console.log('摄像头权限已获取')
            },
            fail: () => {
              wx.showModal({
                title: '需要摄像头权限',
                content: '请在设置中允许使用摄像头',
                showCancel: false,
                success: () => {
                  wx.openSetting({
                    success: (res) => {
                      if (res.authSetting['scope.camera']) {
                        this.requestCameraPermission()
                      }
                    }
                  })
                }
              })
            }
          })
        }
      }
    })
  },

  // ========== 摄像头控制 ==========

  // 切换闪光灯
  toggleFlash() {
    this.setData({
      flashOn: !this.data.flashOn
    })
  },

  // 切换摄像头
  switchCamera() {
    const newPosition = this.data.cameraDevicePosition === 'back' ? 'front' : 'back'
    this.setData({
      cameraDevicePosition: newPosition
    })
  },

  // 摄像头错误处理
  onCameraError(e) {
    console.error('摄像头错误:', e.detail)
    wx.showToast({
      title: '摄像头错误',
      icon: 'none'
    })
  },

  // ========== AR 识别相关 ==========

  // 启动 AR 识别
  startARDetection() {
    // 模拟 AR 识别过程
    let detectionCount = 0
    this.arDetectionTimer = setInterval(() => {
      detectionCount++
      
      // 每 3 秒随机识别一个景点
      if (detectionCount % 3 === 0) {
        const randomSpot = this.data.nearbySpots[
          Math.floor(Math.random() * this.data.nearbySpots.length)
        ]
        
        this.setData({
          arDetected: true,
          detectedSpot: randomSpot
        })
        
        // 5 秒后自动隐藏
        setTimeout(() => {
          this.setData({
            arDetected: false,
            detectedSpot: null
          })
        }, 5000)
      }
    }, 1000)
  },

  // ========== 拍照相关 ==========

  // 拍照
  captureAR() {
    const cameraContext = wx.createCameraContext()
    
    cameraContext.takePhoto({
      quality: 'high',
      success: (res) => {
        // 保存到相册
        wx.saveImageToPhotosAlbum({
          filePath: res.tempImagePath,
          success: () => {
            // 显示成功弹窗
            const popup = this.selectComponent('#arCapturePopup')
            popup.show({
              image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_打卡成功庆祝.png',
              title: '拍照成功',
              subtitle: '已保存到相册',
              autoCloseDuration: 2000
            })
          },
          fail: () => {
            wx.showToast({
              title: '保存失败，请检查权限',
              icon: 'none'
            })
          }
        })
      },
      fail: () => {
        wx.showToast({
          title: '拍照失败',
          icon: 'none'
        })
      }
    })
  },

  // ========== 景点操作 ==========

  // 查看景点详情
  viewSpotDetail() {
    const { detectedSpot } = this.data
    if (detectedSpot) {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${detectedSpot.id}`
      })
    }
  },

  // 导航到景点
  navigateToSpot() {
    const { detectedSpot } = this.data
    if (detectedSpot) {
      // 调用腾讯位置服务进行导航
      wx.openLocation({
        latitude: 23.298,  // 实际应从景点数据获取
        longitude: 116.093,
        name: detectedSpot.name,
        address: detectedSpot.address,
        success: () => {
          console.log('打开导航成功')
        },
        fail: () => {
          wx.showToast({
            title: '打开导航失败',
            icon: 'none'
          })
        }
      })
    }
  },

  // ========== 弹窗相关 ==========

  // 显示 AR 信息
  showARInfo() {
    this.setData({
      showARInfoPopup: true
    })
  },

  // 关闭 AR 信息
  closeARInfo() {
    this.setData({
      showARInfoPopup: false
    })
  },

  // AR 拍照弹窗关闭回调
  onARCaptureClose() {
    // 弹窗关闭时的处理
  },

  // ========== 导航相关 ==========

  // 返回上一页
  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }
    })
  }
})
