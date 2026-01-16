// pages/forum/forum.js
Page({
  data: {
    activeTab: 0, // 0-最新, 1-热门
    tabs: ['最新', '热门'],
    
    // 帖子列表
    posts: [],
    loading: false,
    finished: false,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    // 加载帖子列表
    this.loadPosts(true)
  },

  // 加载动态列表
  async loadPosts(refresh = false) {
    if (this.data.loading) return
    if (this.data.finished && !refresh) return

    this.setData({ loading: true })

    const page = refresh ? 1 : this.data.page
    const type = this.data.activeTab === 0 ? 'latest' : 'hot'

    try {
      const res = await wx.cloud.callFunction({
        name: 'getPosts',
        data: {
          type: type,
          page: page,
          pageSize: this.data.pageSize
        }
      })

      if (res.result.success) {
        const newPosts = res.result.data.list
        const posts = refresh ? newPosts : [...this.data.posts, ...newPosts]

        this.setData({
          posts: posts,
          page: page + 1,
          loading: false,
          finished: !res.result.data.hasMore
        })
      } else {
        wx.showToast({
          title: res.result.message || '加载失败',
          icon: 'none'
        })
        this.setData({ loading: false })
      }
    } catch (error) {
      console.error('加载失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      })
      this.setData({ loading: false })
    }
  },

  // 切换tab
  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index,
      posts: [],
      page: 1,
      finished: false
    })
    this.loadPosts(true)
  },

  // 点赞
  async toggleLike(e) {
    const { index, postid, isliked } = e.currentTarget.dataset
    
    try {
      const res = await wx.cloud.callFunction({
        name: 'likePost',
        data: {
          postId: postid,
          action: isliked ? 'unlike' : 'like'
        }
      })

      if (res.result.success) {
        const posts = this.data.posts
        posts[index].likes = res.result.data.likes
        posts[index].isLiked = res.result.data.isLiked
        this.setData({ posts })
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

  // 查看帖子详情
  viewPostDetail(e) {
    const { postid } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${postid}`
    })
  },

  // 跳转到关联的景点或商品
  goToRelated(e) {
    const { type, id } = e.currentTarget.dataset
    
    if (type === 'spot') {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${id}`
      })
    } else if (type === 'product') {
      wx.navigateTo({
        url: `/pages/product-detail/product-detail?id=${id}`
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

  // 发布帖子
  publishPost() {
    wx.navigateTo({
      url: '/pages/publish-post/publish-post'
    })
  },

  // 分享帖子
  sharePost(e) {
    const { postid } = e.currentTarget.dataset
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadPosts(true)
    wx.stopPullDownRefresh()
  },

  // 上拉加载
  onReachBottom() {
    this.loadPosts()
  },

  // 格式化时间
  formatTime(dateString) {
    const now = new Date()
    const date = new Date(dateString)
    const diff = now - date
    
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    
    if (minutes < 60) {
      return `${minutes}分钟前`
    } else if (hours < 24) {
      return `${hours}小时前`
    } else if (days < 30) {
      return `${days}天前`
    } else {
      return date.toLocaleDateString()
    }
  }
})

