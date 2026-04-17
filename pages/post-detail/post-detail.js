// pages/post-detail/post-detail.js
const localNotes = require('../../utils/localNotes')

const LOCAL_STATS_KEY = 'postLocalStats'
const LOCAL_COMMENTS_KEY = 'postLocalComments'
const DEFAULT_AVATAR = '/images/用户.png'
const LOCATION_FALLBACK_MAP = {
  '南溪古镇': { latitude: 23.1455, longitude: 111.5612, name: '南溪古镇', address: '广东省普宁市南溪镇' },
  '水上杉林': { latitude: 23.152, longitude: 111.568, name: '水上杉林', address: '广东省普宁市南溪镇' },
  '德溪园农庄': { latitude: 23.14, longitude: 111.56, name: '德溪园农庄', address: '广东省普宁市' },
  '里湖镇': { latitude: 23.173, longitude: 111.487, name: '里湖镇', address: '广东省普宁市里湖镇' }
}

Page({
  data: {
    postId: '',
    post: {},
    comments: [],
    commentContent: '',
    submitting: false,
    postTime: '',
    isLocalNote: false,
    canManagePost: false,
    currentImage: 0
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

  getLocalStatsMap() {
    return wx.getStorageSync(LOCAL_STATS_KEY) || {}
  },

  setLocalStatsMap(map) {
    wx.setStorageSync(LOCAL_STATS_KEY, map || {})
  },

  getLocalCommentsMap() {
    return wx.getStorageSync(LOCAL_COMMENTS_KEY) || {}
  },

  setLocalCommentsMap(map) {
    wx.setStorageSync(LOCAL_COMMENTS_KEY, map || {})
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
    const postId = String(post._id || this.data.postId)
    const statsMap = this.getLocalStatsMap()
    const commentsMap = this.getLocalCommentsMap()
    const localComments = commentsMap[postId] || []
    const baseStats = statsMap[postId] || {}

    const mergedPost = {
      ...post,
      likes: baseStats.likes != null ? baseStats.likes : (post.likes || 0),
      isLiked: baseStats.isLiked != null ? baseStats.isLiked : !!post.isLiked,
      favorites: baseStats.favorites != null ? baseStats.favorites : (post.favorites || 0),
      isFavorited: baseStats.isFavorited != null ? baseStats.isFavorited : !!post.isFavorited,
      views: (baseStats.views != null ? baseStats.views : (post.views || 0)) + 1,
      comments: localComments.length
    }

    statsMap[postId] = {
      likes: mergedPost.likes,
      isLiked: mergedPost.isLiked,
      favorites: mergedPost.favorites,
      isFavorited: mergedPost.isFavorited,
      views: mergedPost.views,
      comments: mergedPost.comments
    }
    this.setLocalStatsMap(statsMap)

    const images = mergedPost.images || []
    const cloudPaths = images.filter((u) => u && u.startsWith('cloud://'))

    const applyData = (finalPost) => {
      const myPostIds = (wx.getStorageSync('myPosts') || []).map((item) => String(item.id))
      const canManagePost = myPostIds.includes(String(finalPost.id || finalPost._id || this.data.postId))
      this.setData({
        post: finalPost,
        comments: localComments,
        postTime: this.formatTime(finalPost.createTime),
        isLocalNote: true,
        canManagePost,
        currentImage: 0
      })
    }

    if (cloudPaths.length === 0) {
      applyData(mergedPost)
      return
    }

    wx.cloud.getTempFileURL({
      fileList: cloudPaths,
      success: (res) => {
        const map = {}
        res.fileList.forEach((f) => {
          if (f.status === 0 && f.tempFileURL) map[f.fileID] = f.tempFileURL
        })
        mergedPost.images = images.map((u) => map[u] || u)
        applyData(mergedPost)
      },
      fail: () => applyData(mergedPost)
    })
  },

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
          post.userName = post.userNickname || post.nickName || post.authorName || '用户'
        }
        if (!post.userAvatar) {
          post.userAvatar = post.avatarUrl || DEFAULT_AVATAR
        }
        if (post.images && !Array.isArray(post.images)) {
          post.images = [post.images]
        }
        if (!post.images) post.images = []

        const comments = (res.result.data.comments || []).map((c) => ({
          ...c,
          timeText: this.formatTime(c.createTime)
        }))

        const statsMap = this.getLocalStatsMap()
        const key = String(post._id || this.data.postId)
        const baseStats = statsMap[key] || {}

        this.setData({
          post: {
            ...post,
            comments: comments.length,
            favorites: baseStats.favorites != null ? baseStats.favorites : (post.favorites || 0),
            isFavorited: baseStats.isFavorited != null ? baseStats.isFavorited : !!post.isFavorited
          },
          comments,
          postTime: this.formatTime(post.createTime),
          isLocalNote: false,
          canManagePost: false,
          currentImage: 0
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

  onSwiperChange(e) {
    this.setData({ currentImage: e.detail.current || 0 })
  },

  async toggleLike() {
    const { post, isLocalNote, postId } = this.data

    if (isLocalNote) {
      const liked = !post.isLiked
      const likes = Math.max(0, (post.likes || 0) + (liked ? 1 : -1))

      const statsMap = this.getLocalStatsMap()
      const key = String(post._id || postId)
      statsMap[key] = {
        ...(statsMap[key] || {}),
        likes,
        isLiked: liked,
        favorites: post.favorites || 0,
        isFavorited: !!post.isFavorited,
        views: post.views || 0,
        comments: this.data.comments.length
      }
      this.setLocalStatsMap(statsMap)

      this.setData({
        'post.isLiked': liked,
        'post.likes': likes
      })
      wx.showToast({ title: liked ? '已点赞' : '已取消点赞', icon: 'none' })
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
        const nextLike = res.result.data.likes
        const nextIsLiked = res.result.data.isLiked
        const key = String(post._id || postId)
        const statsMap = this.getLocalStatsMap()
        statsMap[key] = {
          ...(statsMap[key] || {}),
          likes: nextLike,
          isLiked: nextIsLiked,
          favorites: this.data.post.favorites || 0,
          isFavorited: !!this.data.post.isFavorited,
          views: this.data.post.views || 0,
          comments: this.data.comments.length
        }
        this.setLocalStatsMap(statsMap)

        this.setData({
          'post.likes': nextLike,
          'post.isLiked': nextIsLiked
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

  toggleFavorite() {
    const { post, postId } = this.data
    const nextFavorited = !post.isFavorited
    const nextFavorites = Math.max(0, (post.favorites || 0) + (nextFavorited ? 1 : -1))

    const statsMap = this.getLocalStatsMap()
    const key = String(post._id || postId)
    statsMap[key] = {
      ...(statsMap[key] || {}),
      likes: post.likes || 0,
      isLiked: !!post.isLiked,
      favorites: nextFavorites,
      isFavorited: nextFavorited,
      views: post.views || 0,
      comments: this.data.comments.length
    }
    this.setLocalStatsMap(statsMap)

    this.setData({
      'post.isFavorited': nextFavorited,
      'post.favorites': nextFavorites
    })

    wx.showToast({
      title: nextFavorited ? '已收藏' : '已取消收藏',
      icon: 'none'
    })
  },

  previewImage(e) {
    const { current, images } = e.currentTarget.dataset
    wx.previewImage({
      current,
      urls: images
    })
  },

  openPostLocation() {
    const { locationDetail, location } = this.data.post || {}

    // 优先使用精确坐标（兼容 latitude/longitude 与 lat/lng 两种字段）
    if (locationDetail) {
      const rawLat = locationDetail.latitude != null ? locationDetail.latitude : locationDetail.lat
      const rawLng = locationDetail.longitude != null ? locationDetail.longitude : locationDetail.lng
      const latitude = Number(rawLat)
      const longitude = Number(rawLng)
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        wx.openLocation({
          latitude,
          longitude,
          name: locationDetail.name || location || '发布位置',
          address: locationDetail.address || location || '',
          scale: 16,
          fail: () => {
            wx.showToast({ title: '打开地图失败', icon: 'none' })
          }
        })
        return
      }
    }

    // 无精确坐标时按地点名兜底
    const fallback = LOCATION_FALLBACK_MAP[String(location || '').trim()]
    if (fallback) {
      wx.openLocation({
        latitude: fallback.latitude,
        longitude: fallback.longitude,
        name: fallback.name,
        address: fallback.address,
        scale: 14,
        fail: () => {
          wx.showToast({ title: '打开地图失败', icon: 'none' })
        }
      })
      return
    }

    wx.showToast({
      title: '该笔记暂无可用坐标',
      icon: 'none'
    })
  },

  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    })
  },

  async submitComment() {
    const { commentContent, postId, isLocalNote, post } = this.data

    if (!commentContent || commentContent.trim().length === 0) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      })
      return
    }

    if (isLocalNote) {
      const newComment = {
        _id: `local_comment_${Date.now()}`,
        userName: '我',
        userAvatar: DEFAULT_AVATAR,
        content: commentContent.trim(),
        createTime: new Date().toISOString(),
        timeText: '刚刚'
      }

      const nextComments = [...this.data.comments, newComment]
      const commentsMap = this.getLocalCommentsMap()
      const key = String(post._id || postId)
      commentsMap[key] = nextComments
      this.setLocalCommentsMap(commentsMap)

      const statsMap = this.getLocalStatsMap()
      statsMap[key] = {
        ...(statsMap[key] || {}),
        likes: post.likes || 0,
        isLiked: !!post.isLiked,
        favorites: post.favorites || 0,
        isFavorited: !!post.isFavorited,
        views: post.views || 0,
        comments: nextComments.length
      }
      this.setLocalStatsMap(statsMap)

      this.setData({
        comments: nextComments,
        commentContent: '',
        'post.comments': nextComments.length
      })

      wx.showToast({
        title: '评论成功',
        icon: 'success'
      })
      return
    }

    this.setData({ submitting: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'commentPost',
        data: {
          postId,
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

  openPostActions() {
    if (!this.data.canManagePost) return
    wx.showActionSheet({
      itemList: ['修改内容', '删除笔记'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.editLocalPost()
        }
        if (res.tapIndex === 1) {
          this.deleteLocalPost()
        }
      }
    })
  },

  editLocalPost() {
    const postId = String(this.data.postId || '')
    if (!postId) return
    wx.redirectTo({
      url: `/pages/forum/forum?mineOnly=1&editId=${postId}`
    })
  },

  deleteLocalPost() {
    wx.showModal({
      title: '删除笔记',
      content: '确认删除这条笔记吗？',
      success: (res) => {
        if (!res.confirm) return

        const key = String(this.data.postId)
        const filterList = (arr = []) => arr.filter((item) => String(item.id) !== key)

        wx.setStorageSync('myPosts', filterList(wx.getStorageSync('myPosts') || []))
        wx.setStorageSync('communityPosts', filterList(wx.getStorageSync('communityPosts') || []))

        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 400)
      }
    })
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

    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分钟前`
    if (hours < 24) return `${hours}小时前`
    if (days < 30) return `${days}天前`
    return date.toLocaleDateString()
  }
})
