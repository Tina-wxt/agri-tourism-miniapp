// pages/culture-knowledge/culture-knowledge.js
// 页面名称：文化知识库
// 页面定位：潮汕文化、龙舟文化等文化知识展示，图文+音频形式

Page({
  data: {
    // AI悬浮按钮
    showAIFloat: false,
    
    // 当前选中的分类
    activeColumn: 'all', // all-全部, official-官方文件, history-历史沿革, custom-民俗文化, heritage-古迹遗产, celebrity-名人故事
    
    // 搜索相关
    showSearchPopup: false,
    searchKeyword: '',
    
    // 分类列表
    columns: [
      {
        id: 'all',
        name: '全部',
        icon: '📚',
        desc: '所有内容',
        color: '#2D5B27'
      },
      {
        id: 'official',
        name: '官方文件',
        icon: '📁',
        desc: '政策、规划、公告',
        color: '#DC143C'
      },
      {
        id: 'history',
        name: '历史沿革',
        icon: '🏯',
        desc: '镇史、村落起源',
        color: '#2D5B27'
      },
      {
        id: 'custom',
        name: '民俗文化',
        icon: '🏮',
        desc: '节庆、传统技艺',
        color: '#FF6347'
      },
      {
        id: 'heritage',
        name: '古迹遗产',
        icon: '🏛️',
        desc: '古村落、历史建筑',
        color: '#8B4513'
      },
      {
        id: 'celebrity',
        name: '名人故事',
        icon: '👤',
        desc: '历史人物、代表人物',
        color: '#4169E1'
      }
    ],
    
    // 文化知识列表
    knowledgeList: [],
    isLoading: false,
    
    // 当前播放的音频
    currentAudio: null,
    audioContext: null,
    isPlaying: false,
    currentAudioId: null
  },
  
  onLoad(options) {
    const column = options.column || 'all';
    this.setData({ activeColumn: column });
    this.loadKnowledge(column);
  },
  
  onShow() {
    const app = getApp();
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    });
  },
  
  onUnload() {
    // 页面卸载时停止音频播放
    if (this.data.audioContext) {
      this.data.audioContext.stop();
      this.data.audioContext.destroy();
    }
  },
  
  // 切换分类
  switchColumn(e) {
    const column = e.currentTarget.dataset.column;
    this.setData({ activeColumn: column });
    this.loadKnowledge(column);
    // 停止当前播放的音频
    this.stopAudio();
  },
  
  // 显示搜索弹窗
  showSearch() {
    this.setData({ showSearchPopup: true });
  },
  
  // 关闭搜索弹窗
  closeSearchPopup() {
    this.setData({ showSearchPopup: false });
  },
  
  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail });
  },
  
  // 执行搜索
  onSearch() {
    const keyword = this.data.searchKeyword.trim();
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      });
      return;
    }
    
    this.setData({ showSearchPopup: false });
    this.searchKnowledge(keyword);
  },
  
  // 清除搜索
  onClearSearch() {
    this.setData({ searchKeyword: '' });
    this.loadKnowledge(this.data.activeColumn);
  },
  
  // 搜索文化知识
  searchKnowledge(keyword) {
    this.setData({ isLoading: true });
    
    wx.cloud.callFunction({
      name: 'getCultureKnowledge',
      data: {
        category: this.data.activeColumn,
        keyword: keyword
      },
      success: (res) => {
        if (res.result && res.result.success) {
          this.setData({
            knowledgeList: res.result.data.list || [],
            isLoading: false
          });
        } else {
          // 本地搜索
          this.localSearch(keyword);
        }
      },
      fail: (err) => {
        console.error('搜索失败:', err);
        this.localSearch(keyword);
      }
    });
  },
  
  // 本地搜索（降级方案）
  localSearch(keyword) {
    const allList = this.getAllKnowledgeList();
    const filtered = allList.filter(item => {
      return item.title.includes(keyword) || 
             item.summary.includes(keyword) ||
             (item.tags && item.tags.some(tag => tag.includes(keyword)));
    });
    
    this.setData({
      knowledgeList: filtered,
      isLoading: false
    });
  },
  
  // 获取所有知识列表（用于搜索）
  getAllKnowledgeList() {
    // 这里应该从云数据库获取，暂时返回空数组
    return [];
  },
  
  // 加载文化知识数据
  loadKnowledge(column) {
    this.setData({ isLoading: true });
    
    // 调用云函数获取文化知识数据
    wx.cloud.callFunction({
      name: 'getCultureKnowledge',
      data: {
        category: column
      },
      success: (res) => {
        if (res.result && res.result.success) {
          this.setData({
            knowledgeList: res.result.data.list || [],
            isLoading: false
          });
        } else {
          // 云函数失败，使用本地数据
          this.loadLocalKnowledge(column);
        }
      },
      fail: (err) => {
        console.error('加载文化知识失败:', err);
        // 云函数失败，使用本地数据
        this.loadLocalKnowledge(column);
      }
    });
  },
  
  // 加载本地文化知识数据（降级方案）
  loadLocalKnowledge(column) {
    let list = [];
    
    if (column === 'chaoshan') {
      // 潮汕文化知识
      list = [
        {
          id: 'cs1',
          title: '潮汕文化的起源与发展',
          cover: 'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=潮汕文化',
          summary: '潮汕文化是中华文化的重要组成部分，具有深厚的历史底蕴和独特的文化特色...',
          content: '潮汕文化源远流长，可以追溯到新石器时代。潮汕地区位于广东省东部，包括汕头、潮州、揭阳等地。这里的人们创造了独特的潮汕文化，包括潮汕话、潮汕菜、潮剧、英歌舞等丰富的文化形式。',
          images: [
            'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=潮汕建筑',
            'https://via.placeholder.com/710x400/FF6347/FFFFFF?text=潮汕民俗'
          ],
          audioUrl: '', // 音频URL，需要从云存储获取
          audioDuration: 0, // 音频时长（秒）
          readCount: 1234,
          likeCount: 89,
          publishDate: '2025-01-15',
          tags: ['历史', '文化', '传承']
        },
        {
          id: 'cs2',
          title: '潮汕英歌舞的传承与创新',
          cover: 'https://via.placeholder.com/710x400/FF6347/FFFFFF?text=英歌舞',
          summary: '英歌舞是潮汕地区最具代表性的传统舞蹈之一，具有强烈的节奏感和视觉冲击力...',
          content: '英歌舞起源于古代祭祀活动，经过数百年的发展，已经成为潮汕地区重要的文化符号。舞者们手持短棒，配合鼓点节奏，展现出威武雄壮的气势。如今，英歌舞不仅在传统节日中表演，也在各种文化活动中展示，成为潮汕文化的重要载体。',
          images: [
            'https://via.placeholder.com/710x400/FF6347/FFFFFF?text=英歌舞表演'
          ],
          audioUrl: '',
          audioDuration: 0,
          readCount: 856,
          likeCount: 67,
          publishDate: '2025-01-10',
          tags: ['舞蹈', '传统', '表演']
        },
        {
          id: 'cs3',
          title: '潮汕美食文化的独特魅力',
          cover: 'https://via.placeholder.com/710x400/FFD700/FFFFFF?text=潮汕美食',
          summary: '潮汕菜以其精细的制作工艺和独特的口味而闻名，是中华美食文化中的瑰宝...',
          content: '潮汕菜注重食材的新鲜和原味，制作工艺精细，口味清淡鲜美。从潮汕牛肉火锅到潮汕卤味，从潮汕肠粉到潮汕粿条，每一道菜都体现了潮汕人对美食的追求和对生活的热爱。',
          images: [
            'https://via.placeholder.com/710x400/FFD700/FFFFFF?text=潮汕牛肉火锅',
            'https://via.placeholder.com/710x400/FFA500/FFFFFF?text=潮汕卤味'
          ],
          audioUrl: '',
          audioDuration: 0,
          readCount: 2345,
          likeCount: 156,
          publishDate: '2025-01-05',
          tags: ['美食', '文化', '生活']
        }
      ];
    } else if (column === 'dragonboat') {
      // 龙舟文化知识
      list = [
        {
          id: 'db1',
          title: '龙舟竞渡的历史渊源',
          cover: 'https://via.placeholder.com/710x400/2D5B27/FFFFFF?text=龙舟竞渡',
          summary: '龙舟竞渡起源于中国古代，是端午节的重要传统活动，承载着深厚的文化内涵...',
          content: '龙舟竞渡的历史可以追溯到两千多年前的战国时期。传说屈原投江后，人们划船寻找他的遗体，后来演变成龙舟竞渡的传统。龙舟不仅是一种体育竞技，更是对传统文化的传承和对先贤的纪念。',
          images: [
            'https://via.placeholder.com/710x400/2D5B27/FFFFFF?text=龙舟比赛',
            'https://via.placeholder.com/710x400/228B22/FFFFFF?text=龙舟制作'
          ],
          audioUrl: '',
          audioDuration: 0,
          readCount: 1890,
          likeCount: 112,
          publishDate: '2025-01-20',
          tags: ['历史', '传统', '体育']
        },
        {
          id: 'db2',
          title: '南溪龙舟文化的传承与发展',
          cover: 'https://via.placeholder.com/710x400/228B22/FFFFFF?text=南溪龙舟',
          summary: '南溪地区的龙舟文化有着独特的特色，在传承中不断创新，焕发新的活力...',
          content: '南溪水乡的龙舟文化源远流长，每年端午节期间，各村都会组织龙舟竞渡活动。南溪的龙舟制作工艺精湛，龙舟造型优美，竞渡场面壮观。近年来，南溪还举办了龙舟文化节，吸引了众多游客前来观看和体验。',
          images: [
            'https://via.placeholder.com/710x400/228B22/FFFFFF?text=南溪龙舟节'
          ],
          audioUrl: '',
          audioDuration: 0,
          readCount: 1456,
          likeCount: 98,
          publishDate: '2025-01-12',
          tags: ['传承', '发展', '文化节']
        },
        {
          id: 'db3',
          title: '龙舟制作工艺的匠心传承',
          cover: 'https://via.placeholder.com/710x400/32CD32/FFFFFF?text=龙舟制作',
          summary: '龙舟制作是一门传统手工艺，需要精湛的技艺和丰富的经验，体现了匠人的智慧...',
          content: '龙舟制作工艺复杂，从选材到雕刻，从上漆到装饰，每一个环节都需要精心制作。传统的龙舟制作师傅们传承着这门古老的手艺，他们制作的龙舟不仅美观，而且坚固耐用，能够在激烈的竞渡中经受考验。',
          images: [
            'https://via.placeholder.com/710x400/32CD32/FFFFFF?text=龙舟雕刻',
            'https://via.placeholder.com/710x400/90EE90/FFFFFF?text=龙舟上漆'
          ],
          audioUrl: '',
          audioDuration: 0,
          readCount: 987,
          likeCount: 76,
          publishDate: '2025-01-08',
          tags: ['工艺', '传承', '匠心']
        }
      ];
    }
    
    this.setData({
      knowledgeList: list,
      isLoading: false
    });
  },
  
  // 查看知识详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${id}&category=${this.data.activeColumn}`
    });
  },
  
  // 播放/暂停音频
  toggleAudio(e) {
    const { id, url } = e.currentTarget.dataset;
    
    if (!url) {
      wx.showToast({
        title: '音频暂未上传',
        icon: 'none'
      });
      return;
    }
    
    // 如果点击的是当前播放的音频，则暂停/继续
    if (this.data.currentAudioId === id && this.data.audioContext) {
      if (this.data.isPlaying) {
        this.data.audioContext.pause();
        this.setData({ isPlaying: false });
      } else {
        this.data.audioContext.play();
        this.setData({ isPlaying: true });
      }
      return;
    }
    
    // 停止之前的音频
    this.stopAudio();
    
    // 播放新音频
    const audioContext = wx.createInnerAudioContext();
    audioContext.src = url;
    audioContext.autoplay = true;
    
    audioContext.onPlay(() => {
      this.setData({
        isPlaying: true,
        currentAudioId: id,
        audioContext: audioContext
      });
    });
    
    audioContext.onPause(() => {
      this.setData({ isPlaying: false });
    });
    
    audioContext.onEnded(() => {
      this.setData({
        isPlaying: false,
        currentAudioId: null
      });
      audioContext.destroy();
    });
    
    audioContext.onError((err) => {
      console.error('音频播放失败:', err);
      wx.showToast({
        title: '音频播放失败',
        icon: 'none'
      });
      this.setData({
        isPlaying: false,
        currentAudioId: null
      });
    });
  },
  
  // 停止音频播放
  stopAudio() {
    if (this.data.audioContext) {
      this.data.audioContext.stop();
      this.data.audioContext.destroy();
    }
    this.setData({
      isPlaying: false,
      currentAudioId: null,
      audioContext: null
    });
  },
  
  // 点赞
  toggleLike(e) {
    e.stopPropagation();
    const { id } = e.currentTarget.dataset;
    const list = this.data.knowledgeList;
    const index = list.findIndex(item => item.id === id);
    
    if (index > -1) {
      const item = list[index];
      item.isLiked = !item.isLiked;
      item.likeCount += item.isLiked ? 1 : -1;
      
      this.setData({
        [`knowledgeList[${index}]`]: item
      });
      
      // 这里可以调用云函数保存点赞状态
    }
  },
  
  // 返回上一页
  navBack() {
    wx.navigateBack();
  },
  
  // 分享
  onShareAppMessage() {
    const column = this.data.columns.find(c => c.id === this.data.activeColumn);
    return {
      title: `探索${column ? column.name : '南溪镇'}文化知识库`,
      path: `/pages/culture-knowledge/culture-knowledge?column=${this.data.activeColumn}`,
      imageUrl: ''
    };
  }
});

