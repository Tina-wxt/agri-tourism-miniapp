// pages/image-viewer/image-viewer.js
Page({
  data: {
    imageUrl: '',
    scale: 1, // 缩放比例
    translateX: 0, // X轴平移
    translateY: 0, // Y轴平移
    transition: 'none', // CSS过渡效果
    showHint: true, // 显示提示
    
    // 触摸相关
    touchStartDistance: 0, // 双指初始距离
    touchStartScale: 1, // 触摸开始时的缩放比例
    touchStartX: 0, // 单指触摸起始X坐标
    touchStartY: 0, // 单指触摸起始Y坐标
    lastTranslateX: 0, // 上次平移X
    lastTranslateY: 0, // 上次平移Y
    isDoubleTouch: false, // 是否双指触摸
    imageWidth: 0, // 图片宽度
    imageHeight: 0, // 图片高度
    screenWidth: 0, // 屏幕宽度
    screenHeight: 0 // 屏幕高度
  },

  onLoad(options) {
    console.log('图片查看页面加载，接收到的参数:', options)
    let imageUrl = decodeURIComponent(options.url || '')
    console.log('解码后的图片URL:', imageUrl)
    
    if (!imageUrl) {
      wx.showToast({
        title: '图片地址无效',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    // 获取屏幕尺寸（使用新的 API）
    const windowInfo = wx.getWindowInfo()
    
    // 如果是云存储路径，需要转换为临时URL
    if (imageUrl.startsWith('cloud://')) {
      console.log('检测到云存储路径，开始转换...')
      this.convertCloudImage(imageUrl)
    } else {
      console.log('使用普通URL，直接设置:', imageUrl)
      // 确保URL正确编码（处理中文字符）
      const encodedUrl = imageUrl.includes('?') ? imageUrl : imageUrl
      this.setData({
        imageUrl: encodedUrl,
        screenWidth: windowInfo.windowWidth,
        screenHeight: windowInfo.windowHeight
      })
      console.log('图片URL已设置，等待加载...')
    }

    // 3秒后隐藏提示
    setTimeout(() => {
      this.setData({
        showHint: false
      })
    }, 3000)
  },

  // 转换云存储图片为临时URL
  convertCloudImage(cloudPath) {
    console.log('开始转换云存储路径:', cloudPath)
    wx.showLoading({
      title: '加载中...',
      mask: true
    })

    wx.cloud.getTempFileURL({
      fileList: [cloudPath],
      success: (res) => {
        console.log('云存储转换结果:', res)
        wx.hideLoading()
        if (res.fileList && res.fileList.length > 0) {
          const file = res.fileList[0]
          console.log('文件信息:', file)
          if (file.status === 0 && file.tempFileURL) {
            console.log('转换成功，临时URL:', file.tempFileURL)
            const windowInfo = wx.getWindowInfo()
            this.setData({
              imageUrl: file.tempFileURL,
              screenWidth: windowInfo.windowWidth,
              screenHeight: windowInfo.windowHeight
            })
          } else {
            console.error('文件状态异常:', file)
            wx.showToast({
              title: `图片加载失败: ${file.errMsg || '未知错误'}`,
              icon: 'none',
              duration: 3000
            })
            setTimeout(() => {
              wx.navigateBack()
            }, 2000)
          }
        } else {
          console.error('文件列表为空')
          wx.showToast({
            title: '图片加载失败',
            icon: 'none'
          })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('转换云存储路径失败:', err)
        wx.showToast({
          title: `加载失败: ${err.errMsg || '网络错误'}`,
          icon: 'none',
          duration: 3000
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 2000)
      }
    })
  },

  // 图片加载完成
  onImageLoad(e) {
    console.log('图片加载成功:', e)
    const { width, height } = e.detail
    console.log('图片尺寸:', width, 'x', height)
    this.setData({
      imageWidth: width,
      imageHeight: height
    })
  },

  // 图片加载错误
  onImageError(e) {
    console.error('图片加载错误:', e)
    console.error('当前图片URL:', this.data.imageUrl)
    wx.showToast({
      title: '图片加载失败，请检查网络',
      icon: 'none',
      duration: 3000
    })
  },

  // 触摸开始
  onTouchStart(e) {
    const touches = e.touches
    
    if (touches.length === 1) {
      // 单指触摸 - 平移
      this.setData({
        isDoubleTouch: false,
        touchStartX: touches[0].clientX,
        touchStartY: touches[0].clientY,
        lastTranslateX: this.data.translateX,
        lastTranslateY: this.data.translateY,
        transition: 'none',
        touchStartDistance: 0
      })
    } else if (touches.length === 2) {
      // 双指触摸 - 缩放
      const touch1 = touches[0]
      const touch2 = touches[1]
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
      
      this.setData({
        isDoubleTouch: true,
        touchStartDistance: distance,
        touchStartScale: this.data.scale,
        lastTranslateX: this.data.translateX,
        lastTranslateY: this.data.translateY,
        transition: 'none'
      })
    }
  },

  // 触摸移动
  onTouchMove(e) {
    const touches = e.touches
    
    if (touches.length === 1 && !this.data.isDoubleTouch) {
      // 单指移动 - 平移
      const deltaX = touches[0].clientX - this.data.touchStartX
      const deltaY = touches[0].clientY - this.data.touchStartY
      
      // 只有在缩放大于1时才允许平移
      if (this.data.scale > 1) {
        // 计算边界限制
        const scaledWidth = this.data.imageWidth * this.data.scale
        const scaledHeight = this.data.imageHeight * this.data.scale
        const maxTranslateX = Math.max(0, (scaledWidth - this.data.screenWidth) / 2)
        const maxTranslateY = Math.max(0, (scaledHeight - this.data.screenHeight) / 2)
        
        let newTranslateX = this.data.lastTranslateX + deltaX
        let newTranslateY = this.data.lastTranslateY + deltaY
        
        // 限制平移范围
        newTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, newTranslateX))
        newTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, newTranslateY))
        
        this.setData({
          translateX: newTranslateX,
          translateY: newTranslateY
        })
      }
    } else if (touches.length === 2) {
      // 双指移动 - 缩放
      const touch1 = touches[0]
      const touch2 = touches[1]
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
      
      if (this.data.touchStartDistance === 0) {
        this.setData({
          touchStartDistance: distance
        })
        return
      }
      
      // 计算缩放比例
      const scaleRatio = distance / this.data.touchStartDistance
      let newScale = this.data.touchStartScale * scaleRatio
      
      // 限制缩放范围：0.5倍到5倍
      newScale = Math.max(0.5, Math.min(5, newScale))
      
      // 计算双指中心点（屏幕坐标）
      const centerX = (touch1.clientX + touch2.clientX) / 2
      const centerY = (touch1.clientY + touch2.clientY) / 2
      
      // 计算缩放中心相对于屏幕中心的位置
      const screenCenterX = this.data.screenWidth / 2
      const screenCenterY = this.data.screenHeight / 2
      
      // 计算缩放中心相对于当前图片的位置（考虑当前平移）
      const imageCenterX = screenCenterX + this.data.lastTranslateX
      const imageCenterY = screenCenterY + this.data.lastTranslateY
      
      // 计算缩放中心相对于图片中心的偏移
      const offsetFromImageCenterX = centerX - imageCenterX
      const offsetFromImageCenterY = centerY - imageCenterY
      
      // 计算缩放后的新偏移（缩放会改变偏移量）
      const newOffsetX = offsetFromImageCenterX * (newScale / this.data.touchStartScale)
      const newOffsetY = offsetFromImageCenterY * (newScale / this.data.touchStartScale)
      
      // 计算新的平移量，使缩放中心保持在原位置
      let newTranslateX = this.data.lastTranslateX - (newOffsetX - offsetFromImageCenterX)
      let newTranslateY = this.data.lastTranslateY - (newOffsetY - offsetFromImageCenterY)
      
      // 限制平移范围（只在缩放大于1时限制）
      if (newScale > 1) {
        const scaledWidth = this.data.imageWidth * newScale
        const scaledHeight = this.data.imageHeight * newScale
        const maxTranslateX = Math.max(0, (scaledWidth - this.data.screenWidth) / 2)
        const maxTranslateY = Math.max(0, (scaledHeight - this.data.screenHeight) / 2)
        
        newTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, newTranslateX))
        newTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, newTranslateY))
      } else {
        // 缩放小于等于1时，重置到中心
        newTranslateX = 0
        newTranslateY = 0
      }
      
      this.setData({
        scale: newScale,
        translateX: newTranslateX,
        translateY: newTranslateY
      })
    }
  },

  // 触摸结束
  onTouchEnd(e) {
    // 如果缩放小于1，重置为1
    if (this.data.scale < 1) {
      this.setData({
        scale: 1,
        translateX: 0,
        translateY: 0,
        transition: 'transform 0.3s ease-out'
      })
      
      // 清除过渡效果
      setTimeout(() => {
        this.setData({
          transition: 'none'
        })
      }, 300)
    } else if (this.data.scale > 1) {
      // 限制平移范围
      const scaledWidth = this.data.imageWidth * this.data.scale
      const scaledHeight = this.data.imageHeight * this.data.scale
      const maxTranslateX = Math.max(0, (scaledWidth - this.data.screenWidth) / 2)
      const maxTranslateY = Math.max(0, (scaledHeight - this.data.screenHeight) / 2)
      
      let newTranslateX = this.data.translateX
      let newTranslateY = this.data.translateY
      
      newTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, newTranslateX))
      newTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, newTranslateY))
      
      if (newTranslateX !== this.data.translateX || newTranslateY !== this.data.translateY) {
        this.setData({
          translateX: newTranslateX,
          translateY: newTranslateY,
          transition: 'transform 0.3s ease-out'
        })
        
        setTimeout(() => {
          this.setData({
            transition: 'none'
          })
        }, 300)
      }
    }
    
    this.setData({
      isDoubleTouch: false
    })
  },

  // 关闭页面
  onClose() {
    wx.navigateBack()
  }
})

