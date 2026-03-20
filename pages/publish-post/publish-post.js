// pages/publish-post/publish-post.js
Page({
  data: {
    // 关联信息
    relatedType: '',      // 'spot' | 'product'
    relatedId: '',
    relatedName: '',
    relatedImage: '',
    
    // 打卡信息
    checkInId: '',        // 打卡记录ID
    
    // 内容
    content: '',
    fileList: [],         // 图片列表
    rating: 5,            // 评分
    
    submitting: false
  },

  onLoad(options) {
    // 从URL获取参数
    const {
      type,           // spot | product
      id,
      name,
      image,
      checkInId
    } = options

    if (type && id && name) {
      this.setData({
        relatedType: type,
        relatedId: id,
        relatedName: decodeURIComponent(name),
        relatedImage: image ? decodeURIComponent(image) : '',
        checkInId: checkInId || ''
      })
    }
  },

  // 输入内容
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    })
  },

  // 上传图片
  async afterRead(event) {
    const { file } = event.detail
    const files = Array.isArray(file) ? file : [file]

    wx.showLoading({ title: '上传中...' })

    try {
      const uploadPromises = files.map(async (item) => {
        const result = await wx.cloud.uploadFile({
          cloudPath: `posts/${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`,
          filePath: item.url
        })
        return {
          url: result.fileID,
          name: result.fileID
        }
      })

      const uploadedFiles = await Promise.all(uploadPromises)
      
      this.setData({
        fileList: [...this.data.fileList, ...uploadedFiles]
      })

      wx.hideLoading()
      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '上传失败', icon: 'error' })
      console.error('上传失败:', error)
    }
  },

  // 删除图片
  deleteImage(event) {
    const { index } = event.detail
    const fileList = this.data.fileList
    fileList.splice(index, 1)
    this.setData({ fileList })
  },

  // 评分变化
  onRatingChange(event) {
    this.setData({
      rating: event.detail
    })
  },

  // 移除关联
  removeRelated() {
    wx.showModal({
      title: '提示',
      content: '确定要移除关联吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            relatedType: '',
            relatedId: '',
            relatedName: '',
            relatedImage: ''
          })
        }
      }
    })
  },

  // 提交发布
  async onSubmit() {
    const { content, fileList, rating, relatedType, relatedId, relatedName, relatedImage, checkInId } = this.data

    // 验证
    if (!content || content.trim().length < 10) {
      wx.showToast({
        title: '内容至少需要10个字哦～',
        icon: 'none'
      })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '发布中...' })

    try {
      // 未关联景点/商品时：仅保存到本地，供首页与社区展示（不依赖云函数）
      if (!relatedType || !relatedId) {
        const imgUrls = fileList.map((item) => item.url).filter(Boolean)
        const newPost = {
          id: `local_${Date.now()}`,
          title:
            content.trim().substring(0, 20) +
            (content.trim().length > 20 ? '…' : ''),
          content: content.trim(),
          image: imgUrls[0] || '',
          images: imgUrls,
          location: relatedName || '南溪水乡',
          likes: 0,
          time: '刚刚',
          userName: '我',
          userAvatar: '/images/default-avatar.png',
          rating
        }
        let myPosts = wx.getStorageSync('myPosts') || []
        myPosts.unshift(newPost)
        wx.setStorageSync('myPosts', myPosts)
        let communityPosts = wx.getStorageSync('communityPosts') || []
        communityPosts.unshift(newPost)
        wx.setStorageSync('communityPosts', communityPosts)
        wx.hideLoading()
        wx.showToast({ title: '发布成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack({
            delta: 1,
            success: () => {
              const pages = getCurrentPages()
              const prev = pages[pages.length - 1]
              if (prev && typeof prev.refreshCommunityHotList === 'function') {
                prev.refreshCommunityHotList()
              }
              if (prev && prev.loadPosts) prev.loadPosts(true)
            }
          })
        }, 800)
        return
      }

      if (fileList.length === 0) {
        wx.hideLoading()
        wx.showToast({
          title: '关联景点/商品发布需至少1张图',
          icon: 'none'
        })
        this.setData({ submitting: false })
        return
      }

      const res = await wx.cloud.callFunction({
        name: 'createPost',
        data: {
          content: content.trim(),
          images: fileList.map(item => item.url),
          rating: rating,
          relatedType: relatedType,
          relatedId: relatedId,
          relatedName: relatedName,
          relatedImage: relatedImage,
          checkInId: checkInId
        }
      })

      wx.hideLoading()

      if (res.result.success) {
        wx.showToast({
          title: '发布成功！获得5积分',
          icon: 'success'
        })

        setTimeout(() => {
          wx.navigateBack({
            delta: 1,
            success: () => {
              const pages = getCurrentPages()
              const prevPage = pages[pages.length - 1]
              if (prevPage && prevPage.loadPosts) {
                prevPage.loadPosts(true)
              }
            }
          })
        }, 1500)
      } else {
        wx.showToast({
          title: res.result.message,
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '发布失败',
        icon: 'error'
      })
      console.error('发布失败:', error)
    } finally {
      this.setData({ submitting: false })
    }
  },

  onBack() {
    // 检查是否有未保存的内容
    if (this.data.content || this.data.fileList.length > 0) {
      wx.showModal({
        title: '提示',
        content: '确定要放弃编辑吗？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateBack()
          }
        }
      })
    } else {
      wx.navigateBack()
    }
  }
})
