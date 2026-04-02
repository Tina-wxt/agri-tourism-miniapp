// pages/forum/forum.js
const localNotes = require('../../utils/localNotes')

Page({
  data: {
    activeTab: 0,
    mineOnly: false,
    posts: [],
    feedLeft: [],
    feedRight: [],
    loading: false,
    finished: false,
    page: 1,
    pageSize: 20,
    showPublishModal: false,
    publishMode: 'create',
    editingDraft: null,
    pendingEditId: ''
  },

  onLoad(options) {
    const tab = options && options.tab
    const mineOnly = options && String(options.mineOnly) === '1'
    const editId = options && options.editId ? String(options.editId) : ''
    const activeTab = mineOnly ? 2 : tab === 'my' ? 2 : tab === 'hot' ? 1 : 0
    this.setData({ activeTab, mineOnly, pendingEditId: editId })
    this.loadPosts(true)
  },

  onShow() {
    wx.setNavigationBarTitle({
      title: this.data.mineOnly ? '我发布的笔记' : '社区'
    })
  },

  mapStoredToForumItem(list) {
    return (list || []).map((n) => ({
      id: n.id,
      _id: n._id,
      user: {
        avatar: n.userAvatar || '/images/default-avatar.png',
        nickname: n.userName || '游客'
      },
      title: n.title || '',
      content: n.content || n.title || '',
      images:
        n.images && n.images.length
          ? n.images
          : n.image
            ? [n.image]
            : [],
      tags: n.tags || [],
      location: n.location || '',
      locationDetail: n.locationDetail || null,
      time: n.time || '刚刚',
      likes: n.likes != null ? n.likes : 0,
      comments: n.comments != null ? n.comments : 0,
      shares: n.shares != null ? n.shares : 0,
      isLiked: !!n.isLiked,
      favorites: n.favorites || 0,
      views: n.views || 0,
      userName: n.userName || '游客',
      userAvatar: n.userAvatar || '/images/default-avatar.png'
    }))
  },

  normalizeCloudPost(p) {
    return {
      ...p,
      id: p._id || p.id,
      _id: p._id,
      user: p.user || {
        nickname: p.userNickname || p.userName || '用户',
        avatar: p.userAvatar || '/images/default-avatar.png'
      },
      images: p.images || [],
      content: p.content || '',
      location: p.location || '',
      time: p.createTime
        ? this.formatTime(p.createTime)
        : p.time || '',
      likes: p.likes != null ? p.likes : 0,
      comments: p.commentsCount != null ? p.commentsCount : p.comments || 0,
      shares: p.shares != null ? p.shares : 0,
      isLiked: !!p.isLiked
    }
  },

  mergeLocalWithRemote(remoteList) {
    const local = this.mapStoredToForumItem(
      wx.getStorageSync('communityPosts') || []
    )
    const seen = new Set((remoteList || []).map((p) => String(p._id || p.id)))
    const extra = local.filter((l) => !seen.has(String(l.id)))
    return [...extra, ...(remoteList || [])]
  },

  buildWaterfall(posts) {
    const left = []
    const right = []
    ;(posts || []).forEach((p, i) => {
      ;(i % 2 === 0 ? left : right).push(p)
    })
    this.setData({ feedLeft: left, feedRight: right })
  },

  async loadPosts(refresh = false) {
    if (this.data.loading) return
    if (this.data.finished && !refresh) return

    this.setData({ loading: true })

    const page = refresh ? 1 : this.data.page
    const type =
      this.data.activeTab === 0
        ? 'latest'
        : this.data.activeTab === 1
          ? 'hot'
          : 'my'

    if (type === 'my') {
      this.loadMyPosts()
      return
    }

    try {
      const res = await wx.cloud.callFunction({
        name: 'getPosts',
        data: {
          type,
          page,
          pageSize: this.data.pageSize
        }
      })

      if (res.result && res.result.success) {
        const rawList = (res.result.data.list || []).map((p) =>
          this.normalizeCloudPost(p)
        )
        const newPosts = refresh
          ? this.mergeLocalWithRemote(rawList)
          : [...this.data.posts, ...rawList]

        this.setData({
          posts: newPosts,
          page: page + 1,
          loading: false,
          finished: !res.result.data.hasMore
        })
        this.buildWaterfall(newPosts)
      } else {
        this.loadSamplePosts(type)
      }
    } catch (error) {
      console.error('加载失败:', error)
      this.loadSamplePosts(type)
    }
  },

  loadSamplePosts(type) {
    const samplePosts = [
      {
        id: 'sample1',
        user: { avatar: '/images/default-avatar.png', nickname: '南溪游客' },
        content: '南溪水乡真的太美了！古镇的石桥、流水、人家，每一处都是风景。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png'
        ],
        location: '南溪古镇',
        time: type === 'hot' ? '3天前' : '1小时前',
        likes: type === 'hot' ? 128 : 25,
        comments: type === 'hot' ? 32 : 8,
        shares: type === 'hot' ? 15 : 3,
        isLiked: false
      },
      {
        id: 'sample2',
        user: { avatar: '/images/default-avatar.png', nickname: '摄影爱好者' },
        content: '水上杉林的倒影太震撼了，早上的光线特别柔和，拍出来的照片像画一样。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg'
        ],
        location: '水上杉林',
        time: type === 'hot' ? '1周前' : '3小时前',
        likes: type === 'hot' ? 96 : 18,
        comments: type === 'hot' ? 24 : 5,
        shares: type === 'hot' ? 8 : 2,
        isLiked: false
      },
      {
        id: 'sample3',
        user: { avatar: '/images/default-avatar.png', nickname: '美食达人' },
        content: '德溪园农庄的农产品超级新鲜！现摘现吃的感觉太棒了，孩子们玩得很开心。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg'
        ],
        location: '德溪园农庄',
        time: type === 'hot' ? '5天前' : '6小时前',
        likes: type === 'hot' ? 84 : 12,
        comments: type === 'hot' ? 18 : 4,
        shares: type === 'hot' ? 6 : 1,
        isLiked: false
      }
    ]

    const local = this.mapStoredToForumItem(wx.getStorageSync('communityPosts') || [])
    const merged = [...local, ...samplePosts]

    this.setData({ posts: merged, loading: false, finished: true })
    this.buildWaterfall(merged)
  },

  loadMyPosts() {
    const myMapped = this.mapStoredToForumItem(wx.getStorageSync('myPosts') || [])

    this.setData({
      posts: myMapped,
      loading: false,
      finished: true,
      feedLeft: [],
      feedRight: []
    })

    if (this.data.pendingEditId) {
      this.openEditModalById(this.data.pendingEditId)
      this.setData({ pendingEditId: '' })
    }
  },

  openEditModalById(editId) {
    const post = (this.data.posts || []).find((item) => String(item.id) === String(editId))
    if (!post) return
    this.setData({
      showPublishModal: true,
      publishMode: 'edit',
      editingDraft: {
        ...post,
        id: post.id,
        title: post.title || post.content || '',
        content: post.content || '',
        images: post.images || [],
        tags: post.tags || [],
        location: post.location || '',
        locationDetail: post.locationDetail || null,
        image: post.image || (post.images && post.images[0]) || '',
        userName: post.userName || '我',
        userAvatar: post.userAvatar || '/images/default-avatar.png'
      }
    })
  },

  onTabChange(e) {
    if (this.data.mineOnly) return
    this.setData({
      activeTab: e.detail.index,
      posts: [],
      page: 1,
      finished: false,
      feedLeft: [],
      feedRight: []
    })
    this.loadPosts(true)
  },

  async toggleLike(e) {
    const { id, index } = e.currentTarget.dataset
    const postId = id
    const posts = this.data.posts
    const idx =
      index !== undefined && index !== ''
        ? Number(index)
        : posts.findIndex((p) => String(p.id) === String(postId))

    if (idx < 0 || !posts[idx]) return

    const post = posts[idx]
    const mongoId = post._id || post.id

    if (!localNotes.isLikelyCloudPostId(mongoId)) {
      const next = [...posts]
      const p = { ...next[idx] }
      p.isLiked = !p.isLiked
      p.likes = Math.max(0, (p.likes || 0) + (p.isLiked ? 1 : -1))
      next[idx] = p
      this.setData({ posts: next })
      if (this.data.activeTab === 0 || this.data.activeTab === 1) {
        this.buildWaterfall(next)
      }
      return
    }

    try {
      const res = await wx.cloud.callFunction({
        name: 'likePost',
        data: {
          postId: mongoId,
          action: post.isLiked ? 'unlike' : 'like'
        }
      })

      if (res.result && res.result.success) {
        const next = [...posts]
        next[idx] = {
          ...next[idx],
          likes: res.result.data.likes,
          isLiked: res.result.data.isLiked
        }
        this.setData({ posts: next })
        if (this.data.activeTab === 0 || this.data.activeTab === 1) {
          this.buildWaterfall(next)
        }
      } else {
        wx.showToast({ title: (res.result && res.result.message) || '操作失败', icon: 'none' })
      }
    } catch (error) {
      console.error('点赞失败:', error)
      wx.showToast({ title: '操作失败', icon: 'error' })
    }
  },

  viewPostDetail(e) {
    const id = e.currentTarget.dataset.id || e.currentTarget.dataset.postid
    if (!id) return
    wx.navigateTo({ url: `/pages/post-detail/post-detail?id=${id}` })
  },

  previewImage(e) {
    const { current, images } = e.currentTarget.dataset
    wx.previewImage({ current, urls: images })
  },

  showPublishModal() {
    this.setData({
      showPublishModal: true,
      publishMode: 'create',
      editingDraft: null
    })
  },

  hidePublishModal() {
    this.setData({
      showPublishModal: false,
      publishMode: 'create',
      editingDraft: null
    })
  },

  onPublishSuccess() {
    this.setData({
      showPublishModal: false,
      publishMode: 'create',
      editingDraft: null
    })
    this.loadPosts(true)
  },

  sharePost() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  onPullDownRefresh() {
    this.loadPosts(true)
    wx.stopPullDownRefresh()
  },

  onReachBottom() {
    this.loadPosts()
  },

  formatTime(dateString) {
    if (!dateString) return ''
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return String(dateString)

    const now = new Date()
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
