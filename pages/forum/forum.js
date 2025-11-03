// pages/forum/forum.js
Page({
  data: {
    activeTab: 0, // 0-最新, 1-热门
    tabs: ['最新', '热门'],
    
    // 帖子列表
    posts: [
      {
        id: 1,
        user: {
          nickname: '旅行达人小王',
          avatar: 'https://via.placeholder.com/100/4CAF50/FFFFFF?text=U'
        },
        content: '南溪古镇真的太美了！千年历史的建筑，岭南特色的骑楼街，每一处都值得细细品味。强烈推荐大家来打卡！',
        images: [
          'https://via.placeholder.com/600x400/4CAF50/FFFFFF?text=古镇1',
          'https://via.placeholder.com/600x400/8BC34A/FFFFFF?text=古镇2',
          'https://via.placeholder.com/600x400/CDDC39/FFFFFF?text=古镇3'
        ],
        location: '南溪古镇',
        likes: 256,
        comments: 45,
        shares: 12,
        time: '2小时前',
        isLiked: false
      },
      {
        id: 2,
        user: {
          nickname: '美食探索者',
          avatar: 'https://via.placeholder.com/100/FF9800/FFFFFF?text=F'
        },
        content: '今天吃到了南溪烧鹅，真的是太香了！皮脆肉嫩，汁水丰富，配上特制的酱料，绝了！',
        images: [
          'https://via.placeholder.com/600x400/FF9800/FFFFFF?text=烧鹅'
        ],
        location: '老字号烧鹅店',
        likes: 189,
        comments: 32,
        shares: 8,
        time: '5小时前',
        isLiked: true
      },
      {
        id: 3,
        user: {
          nickname: '摄影师阿杰',
          avatar: 'https://via.placeholder.com/100/2196F3/FFFFFF?text=P'
        },
        content: '竹海的日出太震撼了！万亩竹林在晨光中摇曳，空气中弥漫着竹叶的清香，这里真是天然氧吧！',
        images: [
          'https://via.placeholder.com/600x400/2196F3/FFFFFF?text=竹海日出',
          'https://via.placeholder.com/600x400/00BCD4/FFFFFF?text=竹林'
        ],
        location: '南溪竹海',
        likes: 412,
        comments: 67,
        shares: 23,
        time: '1天前',
        isLiked: false
      },
      {
        id: 4,
        user: {
          nickname: '文化爱好者',
          avatar: 'https://via.placeholder.com/100/E91E63/FFFFFF?text=C'
        },
        content: '参观了非遗文化馆，亲眼见到了蜀绣大师的现场表演，太精彩了！这些传统技艺一定要好好传承下去。',
        images: [
          'https://via.placeholder.com/600x400/E91E63/FFFFFF?text=蜀绣'
        ],
        location: '非遗文化馆',
        likes: 145,
        comments: 28,
        shares: 15,
        time: '2天前',
        isLiked: false
      }
    ]
  },

  onLoad() {
    // 加载帖子列表
  },

  // 切换tab
  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index
    })
    // TODO: 根据tab加载不同的数据
  },

  // 点赞
  toggleLike(e) {
    const { index } = e.currentTarget.dataset
    const posts = this.data.posts
    posts[index].isLiked = !posts[index].isLiked
    posts[index].likes += posts[index].isLiked ? 1 : -1
    
    this.setData({ posts })
  },

  // 查看帖子详情
  viewPostDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${id}`
    })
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
    const { id } = e.currentTarget.dataset
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  }
})

