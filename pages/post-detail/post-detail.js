// pages/post-detail/post-detail.js
Page({
  data: {
    postId: '',
    post: {},
    comments: [],
    commentContent: '',
    submitting: false
  },

  onLoad(options) {
    const { id } = options
    if (id) {
      this.setData({ postId: id })
      this.loadPostDetail()
    }
  },

  // 加载动态详情
  async loadPostDetail() {
    wx.showLoading({ title: '加载中...' })

    try {
      const res = await wx.cloud.callFunction({
        name: 'getPostDetail',
        data: {
          postId: this.data.postId
        }
      })

      wx.hideLoading()

      if (res.result.success) {
        this.setData({
          post: res.result.data.post,
          comments: res.result.data.comments
        })
      } else {
        wx.showToast({
          title: res.result.message,
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('加载失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      })
    }
  },

  // 点赞
  async toggleLike() {
    const { post } = this.data

    try {
      const res = await wx.cloud.callFunction({
        name: 'likePost',
        data: {
          postId: post._id,
          action: post.isLiked ? 'unlike' : 'like'
        }
      })

      if (res.result.success) {
        this.setData({
          'post.likes': res.result.data.likes,
          'post.isLiked': res.result.data.isLiked
        })
      } else {
        wx.showToast({
          title: res.result.message,
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('点赞失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'error'
      })
    }
  },

  // 跳转到关联的景点或商品
  goToRelated() {
    const { post } = this.data
    
    if (post.relatedType === 'spot') {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${post.relatedId}`
      })
    } else if (post.relatedType === 'product') {
      wx.navigateTo({
        url: `/pages/product-detail/product-detail?id=${post.relatedId}`
      })
    }
  },

  // 预览图片
  previewImage(e) {
    const { current, images } = e.currentTarget.dataset
    wx.previewImage({
      current: current,
      urls: images
    })
  },

  // 输入评论
  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    })
  },

  // 提交评论
  async submitComment() {
    const { commentContent, postId } = this.data

    if (!commentContent || commentContent.trim().length === 0) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      })
      return
    }

    this.setData({ submitting: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'commentPost',
        data: {
          postId: postId,
          content: commentContent.trim()
        }
      })

      if (res.result.success) {
        wx.showToast({
          title: '评论成功',
          icon: 'success'
        })

        // 清空输入框
        this.setData({
          commentContent: ''
        })

        // 重新加载评论
        this.loadPostDetail()
      } else {
        wx.showToast({
          title: res.result.message,
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('评论失败:', error)
      wx.showToast({
        title: '评论失败',
        icon: 'error'
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  // 格式化时间
  formatTime(dateString) {
    if (!dateString) return ''
    
    const now = new Date()
    const date = new Date(dateString)
    const diff = now - date
    
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    
    if (minutes < 1) {
      return '刚刚'
    } else if (minutes < 60) {
      return `${minutes}分钟前`
    } else if (hours < 24) {
      return `${hours}小时前`
    } else if (days < 30) {
      return `${days}天前`
    } else {
      return date.toLocaleDateString()
    }
  },

  onBack() {
    wx.navigateBack()
  }
})
