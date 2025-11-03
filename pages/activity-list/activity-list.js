// pages/activity-list/activity-list.js
// 页面名称：活动列表（activity-list）
// 页面定位：南溪活动展示和报名入口

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 视图模式：list / calendar
    viewMode: 'list',
    
    // Tab标签配置
    tabs: [
      { type: 'all', name: '全部活动' },
      { type: 'folk', name: '民俗体验' },
      { type: 'study', name: '研学活动' },
      { type: 'performance', name: '演出活动' }
    ],
    activeTab: 'all',
    
    // 活动列表数据
    activityList: [],
    isLoading: false,
    
    // 日历数据
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth() + 1,
    calendarDays: [],
    selectedDate: '',
    activitiesByDate: {},
    
    // 推荐活动（轮播）
    recommendList: [
      { 
        id: 'r1', 
        name: '龙舟竞渡体验日', 
        img: 'https://via.placeholder.com/710x300/2D5B27/FFFFFF?text=龙舟竞渡',
        link: '/pages/activity-detail/activity-detail?id=r1'
      },
      { 
        id: 'r2', 
        name: '荔枝采摘节', 
        img: 'https://via.placeholder.com/710x300/DC143C/FFFFFF?text=荔枝采摘节',
        link: '/pages/activity-detail/activity-detail?id=r2'
      }
    ]
  },
  
  onLoad(options) {
    const type = options.type || 'all';
    this.setData({ activeTab: type });
    this.loadActivities(type);
    this.generateCalendar();
  },
  
  onShow() {
    // 显示AI悬浮按钮
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
  },
  
  // 切换视图模式
  toggleView() {
    const newMode = this.data.viewMode === 'list' ? 'calendar' : 'list';
    this.setData({ viewMode: newMode });
    
    if (newMode === 'calendar') {
      this.generateCalendar();
    }
  },
  
  // Tab切换
  tabChange(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeTab: type });
    this.loadActivities(type);
    // 确保轮播图数据一直存在
    this.ensureRecommendList();
    
    // 如果是日历视图，重新生成日历
    if (this.data.viewMode === 'calendar') {
      this.generateCalendar();
    }
  },
  
  // 生成日历
  generateCalendar() {
    const { currentYear, currentMonth, activityList } = this.data;
    const firstDay = new Date(currentYear, currentMonth - 1, 1);
    const lastDay = new Date(currentYear, currentMonth, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();
    
    // 生成日历数组
    const calendarDays = [];
    
    // 填充上月日期（空白）
    for (let i = 0; i < startDayOfWeek; i++) {
      calendarDays.push({ day: '', isEmpty: true });
    }
    
    // 填充本月日期
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayActivities = activityList.filter(activity => {
        if (!activity.date) return false;
        // 假设 activity.date 格式为 "YYYY-MM-DD"
        return activity.date.startsWith(dateStr);
      });
      
      const isToday = this.isToday(currentYear, currentMonth, day);
      
      calendarDays.push({
        day,
        dateStr,
        isToday,
        hasActivity: dayActivities.length > 0,
        activityCount: dayActivities.length,
        isEmpty: false
      });
    }
    
    // 按日期组织活动数据
    const activitiesByDate = {};
    activityList.forEach(activity => {
      if (activity.date) {
        const dateKey = activity.date.substring(0, 10);
        if (!activitiesByDate[dateKey]) {
          activitiesByDate[dateKey] = [];
        }
        activitiesByDate[dateKey].push(activity);
      }
    });
    
    this.setData({
      calendarDays,
      activitiesByDate
    });
  },
  
  // 判断是否是今天
  isToday(year, month, day) {
    const today = new Date();
    return year === today.getFullYear() && 
           month === today.getMonth() + 1 && 
           day === today.getDate();
  },
  
  // 上一个月
  prevMonth() {
    let { currentYear, currentMonth } = this.data;
    currentMonth--;
    if (currentMonth < 1) {
      currentMonth = 12;
      currentYear--;
    }
    this.setData({ currentYear, currentMonth });
    this.generateCalendar();
  },
  
  // 下一个月
  nextMonth() {
    let { currentYear, currentMonth } = this.data;
    currentMonth++;
    if (currentMonth > 12) {
      currentMonth = 1;
      currentYear++;
    }
    this.setData({ currentYear, currentMonth });
    this.generateCalendar();
  },
  
  // 选择日期
  selectDate(e) {
    const { date } = e.currentTarget.dataset;
    if (!date) return;
    
    this.setData({ selectedDate: date });
    
    // 显示该日期的活动
    const activities = this.data.activitiesByDate[date] || [];
    if (activities.length > 0) {
      wx.showModal({
        title: `${date} 的活动`,
        content: activities.map(a => a.name).join('\n'),
        showCancel: true,
        cancelText: '关闭',
        confirmText: '查看',
        success: (res) => {
          if (res.confirm && activities.length === 1) {
            wx.navigateTo({
              url: `/pages/activity-detail/activity-detail?id=${activities[0].id}`
            });
          } else if (res.confirm && activities.length > 1) {
            // 切换到列表视图并筛选该日期的活动
            this.setData({
              viewMode: 'list',
              activityList: activities
            });
          }
        }
      });
    }
  },
  
  // 确保推荐列表数据存在
  ensureRecommendList() {
    if (!this.data.recommendList || this.data.recommendList.length === 0) {
      this.setData({
        recommendList: [
          { 
            id: 'r1', 
            name: '龙舟竞渡体验日', 
            img: 'https://via.placeholder.com/710x300/2D5B27/FFFFFF?text=龙舟竞渡',
            link: '/pages/activity-detail/activity-detail?id=r1'
          },
          { 
            id: 'r2', 
            name: '荔枝采摘节', 
            img: 'https://via.placeholder.com/710x300/DC143C/FFFFFF?text=荔枝采摘节',
            link: '/pages/activity-detail/activity-detail?id=r2'
          }
        ]
      });
    }
  },
  
  // 加载活动列表
  loadActivities(type) {
    this.setData({ isLoading: true });
    
    setTimeout(() => {
      let list = [];
      
      switch (type) {
        case 'folk': // 民俗体验
          list = [
            {
              id: 'f1',
              name: '客家糍粑制作体验',
              img: 'https://via.placeholder.com/400x300/8B4513/FFFFFF?text=糍粑制作',
              time: '2025-05-10 09:00-16:00',
              place: '新溪村文化活动中心',
              price: 68,
              tags: ['亲子', '手工'],
              participants: 23,
              maxParticipants: 30,
              status: 'enrolling' // enrolling报名中 | full已满 | ended已结束
            },
            {
              id: 'f2',
              name: '潮汕英歌舞表演',
              img: 'https://via.placeholder.com/400x300/FF6347/FFFFFF?text=英歌舞',
              time: '2025-05-15 14:00-15:30',
              place: '南溪文化广场',
              price: 0,
              tags: ['免费', '传统'],
              participants: 0,
              maxParticipants: 200,
              status: 'enrolling'
            }
          ];
          break;
          
        case 'study': // 研学活动
          list = [
            {
              id: 's1',
              name: '农耕文化研学一日营',
              img: 'https://via.placeholder.com/400x300/90EE90/FFFFFF?text=农耕研学',
              time: '2025-05-18 08:00-17:00',
              place: '登峰村生态农场',
              price: 128,
              tags: ['研学', '儿童'],
              participants: 45,
              maxParticipants: 50,
              status: 'enrolling'
            },
            {
              id: 's2',
              name: '红色教育基地参观',
              img: 'https://via.placeholder.com/400x300/DC143C/FFFFFF?text=红色教育',
              time: '2025-05-20 09:00-12:00',
              place: '南溪革命纪念馆',
              price: 0,
              tags: ['免费', '爱国'],
              participants: 60,
              maxParticipants: 100,
              status: 'enrolling'
            }
          ];
          break;
          
        case 'performance': // 演出活动
          list = [
            {
              id: 'p1',
              name: '潮剧经典剧目《陈三五娘》',
              img: 'https://via.placeholder.com/400x300/FFD700/FFFFFF?text=潮剧演出',
              time: '2025-05-25 19:30-21:00',
              place: '南溪镇文化戏院',
              price: 50,
              tags: ['演出', '传统'],
              participants: 120,
              maxParticipants: 150,
              status: 'enrolling'
            }
          ];
          break;
          
        default: // 全部活动
          list = [
            { id: 'f1', name: '客家糍粑制作体验', img: 'https://via.placeholder.com/400x300/8B4513/FFFFFF?text=糍粑制作', time: '2025-05-10 09:00-16:00', place: '新溪村文化活动中心', price: 68, tags: ['亲子', '手工'], participants: 23, maxParticipants: 30, status: 'enrolling' },
            { id: 's1', name: '农耕文化研学一日营', img: 'https://via.placeholder.com/400x300/90EE90/FFFFFF?text=农耕研学', time: '2025-05-18 08:00-17:00', place: '登峰村生态农场', price: 128, tags: ['研学', '儿童'], participants: 45, maxParticipants: 50, status: 'enrolling' },
            { id: 'f2', name: '潮汕英歌舞表演', img: 'https://via.placeholder.com/400x300/FF6347/FFFFFF?text=英歌舞', time: '2025-05-15 14:00-15:30', place: '南溪文化广场', price: 0, tags: ['免费', '传统'], participants: 0, maxParticipants: 200, status: 'enrolling' },
            { id: 'p1', name: '潮剧经典剧目《陈三五娘》', img: 'https://via.placeholder.com/400x300/FFD700/FFFFFF?text=潮剧演出', time: '2025-05-25 19:30-21:00', place: '南溪镇文化戏院', price: 50, tags: ['演出', '传统'], participants: 120, maxParticipants: 150, status: 'enrolling' },
            { id: 's2', name: '红色教育基地参观', img: 'https://via.placeholder.com/400x300/DC143C/FFFFFF?text=红色教育', time: '2025-05-20 09:00-12:00', place: '南溪革命纪念馆', price: 0, tags: ['免费', '爱国'], participants: 60, maxParticipants: 100, status: 'enrolling' }
          ];
      }
      
      this.setData({ 
        activityList: list,
        isLoading: false 
      });
    }, 300);
  },
  
  // 轮播图点击
  bannerClick(e) {
    const { link } = e.currentTarget.dataset;
    wx.navigateTo({ 
      url: link,
      fail: () => {
        wx.showToast({
          title: '活动详情开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 活动卡片点击
  activityClick(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/activity-detail/activity-detail?id=${id}`,
      fail: () => {
        wx.showToast({
          title: '活动详情开发中',
          icon: 'none'
        });
      }
    });
  },
  
  // 快速报名
  quickEnroll(e) {
    e.stopPropagation();
    const { id, status } = e.currentTarget.dataset;
    
    if (status === 'full') {
      wx.showToast({
        title: '活动已满员',
        icon: 'none'
      });
      return;
    }
    
    if (status === 'ended') {
      wx.showToast({
        title: '活动已结束',
        icon: 'none'
      });
      return;
    }
    
    // 跳转到活动详情页进行报名
    wx.navigateTo({
      url: `/pages/activity-detail/activity-detail?id=${id}&quickEnroll=1`,
      fail: () => {
        wx.showToast({
          title: '活动报名开发中',
          icon: 'none'
        });
      }
    });
  }
});

