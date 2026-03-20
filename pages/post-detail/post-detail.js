// pages/post-detail/post-detail.js
const localNotes = require('../../utils/localNotes')

Page({
  data: {
    postId: '',
    post: {},
    comments: [],
    commentContent: '',
    submitting: false,
    postTime: '',
    isLocalNote: false
  },

  onLoad(options) {
    const { id } = options
    if (!id) {
      wx.showToast({ title: '参数错误', icon: 'none' })
      return
    }
    this.setData({ postId: id })
    if (localNotes.isLikelyCloudPostId(id)) {
      this.loadCloudPostDetail()
    } else {
      this.loadLocalDetail()
    }
  },

  tryLocalFallback() {
    const local = localNotes.getLocalDetail(this.data.postId)
    if (local) {
      this.applyLocalPost(local)
    } else {
      wx.showToast({
        title: '未找到该笔记',
        icon: 'none'
      })
    }
  },

  loadLocalDetail() {
    wx.showLoading({ title: '加载中...' })
    const local = localNotes.getLocalDetail(this.data.postId)
    wx.hideLoading()
    if (local) {
      this.applyLocalPost(local)
    } else {
      wx.showToast({
        title: '未找到该笔记',
        icon: 'none'
      })
    }
  },

  applyLocalPost(post) {
    const images = post.images || []
    const cloudPaths = images.filter((u) => u && u.startsWith('cloud://'))
    if (cloudPaths.length === 0) {
      this.setData({
        post,
        comments: [],
        postTime: this.formatTime(post.createTime),
        isLocalNote: true
      })
      return
    }
    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const map = {}
        res.fileList.forEach((f) => {
          if (f.status === 0 && f.tempFileURL) map[f.fileID] = f.tempFileURL
        })
        post.images = images.map((u) => map[u] || u)
        this.setData({
          post,
          comments: [],
          postTime: this.formatTime(post.createTime),
          isLocalNote: true
        })
      },
      fail: () => {
        this.setData({
          post,
          comments: [],
          postTime: this.formatTime(post.createTime),
          isLocalNote: true
        })
      }
    })
  },

  // 云数据库帖子详情
  async loadCloudPostDetail() {
    wx.showLoading({ title: '加载中...' })

    try {
      const res = await wx.cloud.callFunction({
        name: 'getPostDetail',
        data: {
          postId: this.data.postId
        }
      })

      wx.hideLoading()

      if (res.result && res.result.success) {
        const post = { ...res.result.data.post }
        if (!post.userName) {
          post.userName =
            post.userNickname || post.nickName || post.authorName || '用户'
        }
        if (!post.userAvatar) {
          post.userAvatar = post.avatarUrl || '/images/default-avatar.png'
        }
        if (post.images && !Array.isArray(post.images)) {
          post.images = [post.images]
        }
        if (!post.images) post.images = []

        const comments = (res.result.data.comments || []).map((c) => ({
          ...c,
          timeText: this.formatTime(c.createTime)
        }))
        this.setData({
          post,
          comments,
          postTime: this.formatTime(post.createTime),
          isLocalNote: false
        })
      } else {
        this.tryLocalFallback()
      }
    } catch (error) {
      wx.hideLoading()
      console.error('云详情失败，尝试本地:', error)
      this.tryLocalFallback()
    }
  },

  // 点赞
  async toggleLike() {
    const { post, isLocalNote } = this.data

    if (isLocalNote) {
      const liked = !post.isLiked
      const likes = Math.max(0, (post.likes || 0) + (liked ? 1 : -1))
      this.setData({
        'post.isLiked': liked,
        'post.likes': likes
      })
      wx.showToast({ title: liked ? '已点赞' : '已取消', icon: 'none' })
      return
    }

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

  previewImage(e) {
    const { current, images } = e.currentTarget.dataset
    wx.previewImage({
      current: current,
      urls: images
    })
  },

  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    })
  },

  async submitComment() {
    const { commentContent, postId, isLocalNote } = this.data

    if (isLocalNote) {
      wx.showToast({
        title: '本地笔记暂不支持评论',
        icon: 'none'
      })
      return
    }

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

        this.setData({
          commentContent: ''
        })

        this.loadCloudPostDetail()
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

  formatTime(dateString) {
    if (!dateString) return ''

    const now = new Date()
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return String(dateString)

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
