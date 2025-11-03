// pages/leaderboard/leaderboard.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    activeTab: 0,
    tabs: ['打卡达人榜', '积分排行榜'],
    checkinRank: [],
    pointsRank: [],
    myRank: {
      checkin: 0,
      points: 0
    }
  },

  onLoad() {
    this.loadRankData()
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 切换标签
  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index
    })
  },

  // 加载排行榜数据
  loadRankData() {
    // 模拟排行榜数据
    const mockCheckinRank = [
      { id: 1, nickname: '水乡探索者', avatar: 'https://via.placeholder.com/100', checkinCount: 10, points: 150 },
      { id: 2, nickname: '南溪达人', avatar: 'https://via.placeholder.com/100', checkinCount: 10, points: 145 },
      { id: 3, nickname: '旅行爱好者', avatar: 'https://via.placeholder.com/100', checkinCount: 9, points: 130 },
      { id: 4, nickname: '打卡小能手', avatar: 'https://via.placeholder.com/100', checkinCount: 8, points: 120 },
      { id: 5, nickname: '寻宝猎人', avatar: 'https://via.placeholder.com/100', checkinCount: 7, points: 110 },
      { id: 6, nickname: '南溪之友', avatar: 'https://via.placeholder.com/100', checkinCount: 7, points: 105 },
      { id: 7, nickname: '文化使者', avatar: 'https://via.placeholder.com/100', checkinCount: 6, points: 100 },
      { id: 8, nickname: '乡村振兴者', avatar: 'https://via.placeholder.com/100', checkinCount: 5, points: 90 },
      { id: 9, nickname: '绿色出行', avatar: 'https://via.placeholder.com/100', checkinCount: 5, points: 85 },
      { id: 10, nickname: '农文旅爱好者', avatar: 'https://via.placeholder.com/100', checkinCount: 4, points: 80 }
    ]

    const mockPointsRank = [
      { id: 1, nickname: '积分之王', avatar: 'https://via.placeholder.com/100', checkinCount: 10, points: 520 },
      { id: 2, nickname: '水乡探索者', avatar: 'https://via.placeholder.com/100', checkinCount: 10, points: 480 },
      { id: 3, nickname: '南溪达人', avatar: 'https://via.placeholder.com/100', checkinCount: 9, points: 450 },
      { id: 4, nickname: '打卡小能手', avatar: 'https://via.placeholder.com/100', checkinCount: 8, points: 420 },
      { id: 5, nickname: '寻宝猎人', avatar: 'https://via.placeholder.com/100', checkinCount: 7, points: 380 },
      { id: 6, nickname: '南溪之友', avatar: 'https://via.placeholder.com/100', checkinCount: 7, points: 350 },
      { id: 7, nickname: '文化使者', avatar: 'https://via.placeholder.com/100', checkinCount: 6, points: 320 },
      { id: 8, nickname: '乡村振兴者', avatar: 'https://via.placeholder.com/100', checkinCount: 5, points: 280 },
      { id: 9, nickname: '绿色出行', avatar: 'https://via.placeholder.com/100', checkinCount: 5, points: 250 },
      { id: 10, nickname: '农文旅爱好者', avatar: 'https://via.placeholder.com/100', checkinCount: 4, points: 220 }
    ]

    // 计算用户自己的排名
    const userInfo = wx.getStorageSync('userInfo')
    const checkinList = wx.getStorageSync('checkinList') || []
    const myCheckinCount = checkinList.length
    const myPoints = userInfo && userInfo.points || 0

    // 计算排名
    const myCheckinRank = mockCheckinRank.filter(item => item.checkinCount > myCheckinCount).length + 1
    const myPointsRank = mockPointsRank.filter(item => item.points > myPoints).length + 1

    this.setData({
      checkinRank: mockCheckinRank,
      pointsRank: mockPointsRank,
      myRank: {
        checkin: myCheckinRank,
        points: myPointsRank
      }
    })
  },

  // 查看用户详情
  viewUserDetail(e) {
    const { userid } = e.currentTarget.dataset
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  }
})

