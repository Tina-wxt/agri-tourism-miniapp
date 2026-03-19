// pages/forum/forum.js
Page({
  data: {
    activeTab: 2, // 默认显示"我的"标签
    tabs: ['最新', '热门', '我的'],
    
    // 帖子列表
    posts: [],
    loading: false,
    finished: false,
    page: 1,
    pageSize: 20,

    // 发布弹窗显示状态
    showPublishModal: false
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
    const type = this.data.activeTab === 0 ? 'latest' : this.data.activeTab === 1 ? 'hot' : 'my'

    // 如果是"我的"标签，使用本地数据
    if (type === 'my') {
      this.loadMyPosts()
      return
    }

    try {
      const res = await wx.cloud.callFunction({
        name: 'getPosts',
        data: {
          type: type,
          page: page,
          pageSize: this.data.pageSize
        }
      })

      if (res.result && res.result.success) {
        const newPosts = res.result.data.list
        const posts = refresh ? newPosts : [...this.data.posts, ...newPosts]

        this.setData({
          posts: posts,
          page: page + 1,
          loading: false,
          finished: !res.result.data.hasMore
        })
      } else {
        // 云函数失败，使用本地示例数据
        this.loadSamplePosts(type)
      }
    } catch (error) {
      console.error('加载失败:', error)
      // 云函数调用失败，使用本地示例数据
      this.loadSamplePosts(type)
    }
  },

  // 加载示例数据（当云函数不可用时）
  loadSamplePosts(type) {
    const samplePosts = [
      {
        id: 'sample1',
        user: {
          avatar: '/images/default-avatar.png',
          nickname: '南溪游客'
        },
        content: '南溪水乡真的太美了！古镇的石桥、流水、人家，每一处都是风景。',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png'],
        location: '南溪古镇',
        time: type === 'hot' ? '3天前' : '1小时前',
        likes: type === 'hot' ? 128 : 25,
        comments: type === 'hot' ? 32 : 8,
        shares: type === 'hot' ? 15 : 3,
        isLiked: false
      },
      {
        id: 'sample2',
        user: {
          avatar: '/images/default-avatar.png',
          nickname: '摄影爱好者'
        },
        content: '水上杉林的倒影太震撼了，早上的光线特别柔和，拍出来的照片像画一样。',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg'],
        location: '水上杉林',
        time: type === 'hot' ? '1周前' : '3小时前',
        likes: type === 'hot' ? 96 : 18,
        comments: type === 'hot' ? 24 : 5,
        shares: type === 'hot' ? 8 : 2,
        isLiked: false
      },
      {
        id: 'sample3',
        user: {
          avatar: '/images/default-avatar.png',
          nickname: '美食达人'
        },
        content: '德溪园农庄的农产品超级新鲜！现摘现吃的感觉太棒了，孩子们玩得很开心。',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg'],
        location: '德溪园农庄',
        time: type === 'hot' ? '5天前' : '6小时前',
        likes: type === 'hot' ? 84 : 12,
        comments: type === 'hot' ? 18 : 4,
        shares: type === 'hot' ? 6 : 1,
        isLiked: false
      }
    ]

    this.setData({
      posts: samplePosts,
      loading: false,
      finished: true
    })
  },

  // 加载我的帖子
  loadMyPosts() {
    // 从本地存储获取我发布的帖子
    const myPosts = wx.getStorageSync('myPosts') || []
    
    // 模拟一些示例数据
    const samplePosts = [
      {
        id: 'my1',
        user: {
          avatar: '/images/default-avatar.png',
          nickname: '我'
        },
        content: '今天在南溪古镇拍了很多美照，水乡风景真的太美了！',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png'],
        location: '南溪古镇',
        time: '2小时前',
        likes: 15,
        comments: 3,
        shares: 1,
        isLiked: false
      },
      {
        id: 'my2',
        user: {
          avatar: '/images/default-avatar.png',
          nickname: '我'
        },
        content: '德溪园农庄的农产品真新鲜，推荐大家来体验采摘！',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg'],
        location: '德溪园农庄',
        time: '1天前',
        likes: 8,
        comments: 2,
        shares: 0,
        isLiked: false
      }
    ]

    // 合并本地数据和示例数据
    const allMyPosts = [...myPosts, ...samplePosts]

    this.setData({
      posts: allMyPosts,
      loading: false,
      finished: true
    })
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
  // 显示发布弹窗（替换原来的跳转方法）
  publishPost() {
    this.setData({ showPublishModal: true })
  },

  // 显示发布弹窗
  showPublishModal() {
    this.setData({ showPublishModal: true })
  },

  // 隐藏发布弹窗
  hidePublishModal() {
    this.setData({ showPublishModal: false })
  },

  // 发布成功回调
  onPublishSuccess(e) {
    // 如果当前在"我的"标签，刷新列表
    if (this.data.activeTab === 2) {
      this.loadMyPosts()
    }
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

