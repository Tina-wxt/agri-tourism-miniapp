// pages/owned-item-detail/owned-item-detail.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    item: {},
    itemId: '',
    showReviewPopup: false,
    reviewData: {
      taste: '',
      packaging: '',
      content: '',
      images: [],
      rating: 0
    }
  },

  onLoad(options) {
    const id = options.id
    if (id) {
      this.setData({ itemId: id })
      this.loadItemDetail(id)
    }
    
    // 显示AI悬浮按钮
    const app = getApp()
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
    
    // 启用分享功能
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  // 加载物品详情
  loadItemDetail(id) {
    // 从本地存储获取拥有的物品
    const ownedItems = wx.getStorageSync('ownedItems') || []
    const item = ownedItems.find(item => item.id === id)
    
    if (item) {
      // 先设置基本数据
      this.setData({
        item: item
      })
      
      // 如果有productId，尝试获取商品详细信息
      if (item.productId) {
        this.getProductDetail(item.productId, (product) => {
          if (product) {
            this.setData({
              item: {
                ...item,
                description: product.description || item.name,
                details: product.details || {}
              }
            })
          }
        })
      }
    } else {
      wx.showToast({
        title: '物品不存在',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  // 获取商品详情
  getProductDetail(productId, callback) {
    // 这里可以从商品详情页获取数据，或者从云数据库获取
    // 暂时使用本地存储的商品数据
    const products = wx.getStorageSync('products') || {}
    const product = products[productId]
    
    if (product) {
      callback(product)
    } else {
      // 如果没有，尝试从商品详情页的mock数据获取
      // 这里简化处理，直接调用callback
      callback(null)
    }
  },

  // 查看商品详情
  viewProductDetail() {
    if (this.data.item.productId) {
      wx.navigateTo({
        url: `/pages/product-detail/product-detail?id=${this.data.item.productId}`
      })
    }
  },

  // 记录心情
  recordMood() {
    wx.showModal({
      title: '记录心情',
      editable: true,
      placeholderText: '分享一下你拥有这件好物时的心情...',
      success: (res) => {
        if (res.confirm && res.content) {
          // 保存心情记录
          const ownedItems = wx.getStorageSync('ownedItems') || []
          const index = ownedItems.findIndex(item => item.id === this.data.itemId)
          if (index !== -1) {
            ownedItems[index].mood = res.content
            ownedItems[index].moodTime = new Date().toISOString()
            wx.setStorageSync('ownedItems', ownedItems)
            
            wx.showToast({
              title: '记录成功',
              icon: 'success'
            })
          }
        }
      }
    })
  },

  // 分享到微信 - 实现 onShareAppMessage
  onShareAppMessage(res) {
    const item = this.data.item
    const shareTitle = item.name 
      ? `我拥有的好物：${item.name} - 南溪水乡文旅`
      : '我拥有的好物 - 南溪水乡文旅'
    
    return {
      title: shareTitle,
      path: `/pages/owned-item-detail/owned-item-detail?id=${this.data.itemId}`,
      imageUrl: item.image || '/images/logo.png'
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    const item = this.data.item
    return {
      title: item.name 
        ? `我拥有的好物：${item.name} - 南溪水乡文旅`
        : '我拥有的好物 - 南溪水乡文旅',
      imageUrl: item.image || '/images/logo.png'
    }
  },

  // 发布动态
  publishPost() {
    // 跳转到论坛页面，可以传递物品信息作为参数
    const item = this.data.item
    let url = '/pages/forum/forum'
    
    // 如果有物品信息，可以传递参数（论坛页面可以根据参数预填充内容）
    if (item.id) {
      url += `?itemId=${item.id}&itemName=${encodeURIComponent(item.name || '')}&itemImage=${encodeURIComponent(item.image || '')}`
    }
    
    wx.navigateTo({
      url: url,
      fail: (err) => {
        console.error('跳转论坛失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 去评价
  goToReview() {
    this.setData({
      showReviewPopup: true
    })
  },

  // 关闭评价弹窗
  closeReviewPopup() {
    this.setData({
      showReviewPopup: false
    })
  },

  // 评价设置
  reviewSettings() {
    wx.showToast({
      title: '设置功能开发中',
      icon: 'none'
    })
  },

  // 选择口味感受
  selectTaste(e) {
    const value = e.currentTarget.dataset.value
    this.setData({
      'reviewData.taste': this.data.reviewData.taste === value ? '' : value
    })
  },

  // 选择包装感受
  selectPackaging(e) {
    const value = e.currentTarget.dataset.value
    this.setData({
      'reviewData.packaging': this.data.reviewData.packaging === value ? '' : value
    })
  },

  // 输入评价内容
  onContentInput(e) {
    this.setData({
      'reviewData.content': e.detail.value
    })
  },

  // 选择图片
  chooseImage() {
    wx.chooseMedia({
      count: 9 - this.data.reviewData.images.length,
      mediaType: ['image', 'video'],
      sourceType: ['album'],
      success: (res) => {
        const tempFiles = res.tempFiles.map(file => file.tempFilePath)
        this.setData({
          'reviewData.images': [...this.data.reviewData.images, ...tempFiles]
        })
      }
    })
  },

  // 拍摄照片
  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: (res) => {
        const tempFile = res.tempFiles[0].tempFilePath
        this.setData({
          'reviewData.images': [...this.data.reviewData.images, tempFile]
        })
      }
    })
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.reviewData.images
    images.splice(index, 1)
    this.setData({
      'reviewData.images': images
    })
  },

  // 选择评分
  selectRating(e) {
    const rating = e.currentTarget.dataset.rating
    this.setData({
      'reviewData.rating': rating
    })
  },

  // 提交评价
  submitReview() {
    const { reviewData } = this.data
    
    if (reviewData.rating === 0) {
      wx.showToast({
        title: '请选择评分',
        icon: 'none'
      })
      return
    }

    if (!reviewData.content.trim()) {
      wx.showToast({
        title: '请输入评价内容',
        icon: 'none'
      })
      return
    }

    // 保存评价数据
    const review = {
      itemId: this.data.itemId,
      itemName: this.data.item.name,
      ...reviewData,
      createTime: new Date().toISOString()
    }

    // 保存到本地存储
    let reviews = wx.getStorageSync('reviews') || []
    reviews.push(review)
    wx.setStorageSync('reviews', reviews)

    // 更新物品的评价状态
    const ownedItems = wx.getStorageSync('ownedItems') || []
    const index = ownedItems.findIndex(item => item.id === this.data.itemId)
    if (index !== -1) {
      ownedItems[index].hasReview = true
      ownedItems[index].reviewTime = new Date().toISOString()
      wx.setStorageSync('ownedItems', ownedItems)
    }

    wx.showToast({
      title: '评价发布成功',
      icon: 'success'
    })

    // 重置评价数据
    this.setData({
      showReviewPopup: false,
      reviewData: {
        taste: '',
        packaging: '',
        content: '',
        images: [],
        rating: 0
      }
    })
  },

  // 保存图片
  saveImage() {
    wx.showLoading({
      title: '生成图片中...',
      mask: true
    })

    // 先检查权限
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.writePhotosAlbum']) {
          // 已授权，直接生成图片
          this.generateCardImage()
        } else if (res.authSetting['scope.writePhotosAlbum'] === false) {
          // 已拒绝，需要引导用户开启
          wx.showModal({
            title: '提示',
            content: '需要您授权保存图片到相册',
            confirmText: '去设置',
            success: (modalRes) => {
              if (modalRes.confirm) {
                wx.openSetting({
                  success: (settingRes) => {
                    if (settingRes.authSetting['scope.writePhotosAlbum']) {
                      this.generateCardImage()
                    }
                  }
                })
              } else {
                wx.hideLoading()
              }
            }
          })
        } else {
          // 未授权，请求授权
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              this.generateCardImage()
            },
            fail: () => {
              wx.hideLoading()
              wx.showToast({
                title: '需要授权才能保存',
                icon: 'none'
              })
            }
          })
        }
      }
    })
  },

  // 生成卡片图片
  generateCardImage() {
    const item = this.data.item
    const ctx = wx.createCanvasContext('shareCanvas', this)
    const canvasWidth = 750
    // 计算卡片高度：图片600 + 间距40 + 商品名称60 + 规格60 + 购买信息180 + 心情区域100 + 底部间距30
    const cardHeight = 600 + 40 + 60 + 60 + 180 + 100 + 30
    const canvasHeight = 30 + cardHeight + 30 // 上下各30的边距

    // 先绘制背景和卡片框架
    this.drawCardBackground(ctx, canvasWidth, canvasHeight, cardHeight)

    // 如果有图片，先加载图片
    if (item.image) {
      wx.getImageInfo({
        src: item.image,
        success: (res) => {
          this.drawCardWithImage(ctx, canvasWidth, canvasHeight, item, res.path, cardHeight)
        },
        fail: () => {
          // 图片加载失败，使用占位
          this.drawCardContent(ctx, canvasWidth, canvasHeight, item, null, cardHeight)
        }
      })
    } else {
      // 没有图片，直接绘制内容
      this.drawCardContent(ctx, canvasWidth, canvasHeight, item, null, cardHeight)
    }
  },

  // 绘制卡片背景
  drawCardBackground(ctx, canvasWidth, canvasHeight, cardHeight) {
    // 背景色（深绿色，模拟页面背景）
    ctx.setFillStyle('#2D5B27')
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    // 白色卡片背景
    ctx.setFillStyle('#FFFFFF')
    ctx.fillRect(30, 30, 690, cardHeight)
    
    // 图片区域背景
    ctx.setFillStyle('#F5F5F5')
    ctx.fillRect(30, 30, 690, 600)
  },

  // 绘制带图片的卡片
  drawCardWithImage(ctx, canvasWidth, canvasHeight, item, imagePath, cardHeight) {
    // 重新绘制背景（因为ctx可能被重置）
    this.drawCardBackground(ctx, canvasWidth, canvasHeight, cardHeight)

    // 绘制商品图片
    const imgWidth = 690
    const imgHeight = 600
    ctx.drawImage(imagePath, 30, 30, imgWidth, imgHeight)

    // 绘制其他内容
    this.drawCardContent(ctx, canvasWidth, canvasHeight, item, imagePath, cardHeight)
  },

  // 绘制卡片内容
  drawCardContent(ctx, canvasWidth, canvasHeight, item, imagePath, cardHeight) {
    // 如果没有图片，绘制占位
    if (!imagePath) {
      ctx.setFillStyle('#E0E0E0')
      ctx.fillRect(30, 30, 690, 600)
    }

    // 认证印章
    ctx.setFillStyle('rgba(45, 91, 39, 0.9)')
    ctx.beginPath()
    ctx.arc(650, 100, 80, 0, 2 * Math.PI)
    ctx.fill()

    ctx.setFillStyle('#FFFFFF')
    ctx.setFontSize(20)
    ctx.setTextAlign('center')
    ctx.fillText('南溪水乡文旅', 650, 85)
    ctx.setFontSize(24)
    ctx.fillText('正品保障', 650, 110)
    ctx.setFontSize(18)
    ctx.fillText('品质认证', 650, 130)

    // 商品名称（图片下方40rpx开始）
    let currentY = 30 + 600 + 40
    ctx.setFillStyle('#333333')
    ctx.setFontSize(36)
    ctx.setTextAlign('left')
    const name = item.name || '南溪特产'
    ctx.fillText(name.length > 15 ? name.substring(0, 15) + '...' : name, 60, currentY)
    currentY += 60

    // 规格
    ctx.setFillStyle('#666666')
    ctx.setFontSize(28)
    ctx.fillText(`规格 ${item.spec || ''}`, 60, currentY)
    currentY += 60

    // 购买信息背景
    ctx.setFillStyle('#F5F5F5')
    ctx.fillRect(60, currentY, 630, 180)
    
    // 购买信息
    ctx.setFillStyle('#999999')
    ctx.setFontSize(24)
    ctx.fillText('收货人', 80, currentY + 40)
    ctx.setFillStyle('#333333')
    const recipient = `${item.recipient || ''} ${item.phone || ''}`
    ctx.fillText(recipient.length > 20 ? recipient.substring(0, 20) + '...' : recipient, 200, currentY + 40)

    ctx.setFillStyle('#999999')
    ctx.fillText('购入金额', 80, currentY + 90)
    ctx.setFillStyle('#2D5B27')
    ctx.setFontSize(32)
    ctx.fillText(`¥ ${item.price || 0}`, 200, currentY + 90)

    ctx.setFillStyle('#999999')
    ctx.setFontSize(24)
    ctx.fillText('下单时间', 80, currentY + 140)
    ctx.setFillStyle('#333333')
    ctx.fillText(item.orderTime || item.purchaseDate || '', 200, currentY + 140)
    currentY += 180

    // 心情记录区域
    const moodY = currentY + 20
    ctx.setFillStyle('#F9F9F9')
    ctx.fillRect(60, moodY, 630, 100)
    
    // 绘制铅笔图标（用文字代替）
    ctx.setFillStyle('#999999')
    ctx.setFontSize(24)
    ctx.fillText('✏️', 80, moodY + 60)
    
    // 绘制提示文字
    ctx.setFillStyle('#999999')
    ctx.setFontSize(24)
    ctx.fillText('记录一下你拥有Ta时的心情吧~', 120, moodY + 60)

    // 绘制完成
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'shareCanvas',
          width: canvasWidth,
          height: canvasHeight,
          destWidth: canvasWidth * 2, // 提高清晰度
          destHeight: canvasHeight * 2,
          success: (res) => {
            wx.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => {
                wx.hideLoading()
                wx.showToast({
                  title: '保存成功',
                  icon: 'success'
                })
              },
              fail: (err) => {
                wx.hideLoading()
                console.error('保存失败:', err)
                wx.showToast({
                  title: '保存失败',
                  icon: 'none'
                })
              }
            })
          },
          fail: (err) => {
            wx.hideLoading()
            console.error('生成图片失败:', err)
            wx.showToast({
              title: '生成图片失败',
              icon: 'none'
            })
          }
        }, this)
      }, 500)
    })
  }
})

