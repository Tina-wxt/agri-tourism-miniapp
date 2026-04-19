// pages/culture-knowledge/culture-knowledge.js
// 页面名称：文化知识库
// 页面定位：潮汕文化、龙舟文化等文化知识展示，图文+音频形式

const DataService = require('../../utils/dataService')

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
        icon: '../../images/全部.svg',
        desc: '所有内容',
        color: '#2D5B27'
      },
      {
        id: 'official',
        name: '官方文件',
        icon: '../../images/官方文件.svg',
        desc: '政策、规划、公告',
        color: '#DC143C'
      },
      {
        id: 'history',
        name: '历史沿革',
        icon: '../../images/历史.svg',
        desc: '镇史、村落起源',
        color: '#2D5B27'
      },
      {
        id: 'custom',
        name: '民俗文化',
        icon: '../../images/民俗.svg',
        desc: '节庆、传统技艺',
        color: '#FF6347'
      },
      {
        id: 'heritage',
        name: '古迹遗产',
        icon: '../../images/古迹.svg',
        desc: '古村落、历史建筑',
        color: '#8B4513'
      },
      {
        id: 'celebrity',
        name: '名人故事',
        icon: '../../images/名人故事.svg',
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
  
  // 搜索文化知识（从云数据库搜索）
  async searchKnowledge(keyword) {
    this.setData({ isLoading: true });
    
    try {
      // 构建筛选条件
      const filter = this.data.activeColumn === 'all' ? {} : { category: this.data.activeColumn }
      
      console.log('开始搜索文化知识...', keyword, filter)
      
      // 使用 getData 云函数的搜索功能
      const result = await wx.cloud.callFunction({
        name: 'getData',
        data: {
          collection: 'knowledge',
          action: 'search',
          keyword,
          filter,
          pageSize: 50
        }
      })
      
      if (result.result && result.result.success) {
        console.log('搜索成功:', result.result.data.length)
        this.setData({
          knowledgeList: result.result.data || [],
          isLoading: false
        });
      } else {
        // 本地搜索
        this.localSearch(keyword);
      }
    } catch (error) {
      console.error('搜索失败:', error);
      this.localSearch(keyword);
    }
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
  
  // 加载文化知识数据（从云数据库加载）
  async loadKnowledge(column) {
    this.setData({ isLoading: true });
    
    try {
      // 构建筛选条件
      const filter = column === 'all' ? {} : { category: column }
      
      console.log('开始查询文化知识数据...', filter)
      const result = await DataService.getKnowledge({ 
        filter,
        pageSize: 50 
      })
      
      console.log('查询文化知识成功:', result.data.length)
      
      if (result.data && result.data.length > 0) {
        this.setData({
          knowledgeList: result.data,
          isLoading: false
        });
      } else {
        // 如果云端没数据，使用本地数据
        console.log('云端无数据，使用本地数据')
        this.loadLocalKnowledge(column);
      }
    } catch (error) {
      console.error('加载文化知识失败:', error);
      // 降级：使用本地数据
      console.log('降级使用本地数据')
      this.loadLocalKnowledge(column);
    }
  },
  
  // 加载本地文化知识数据（降级方案）
  loadLocalKnowledge(column) {
    let list = [];
    
    if (column === 'all') {
      const officialList = this.getOfficialList();
      const historyList = this.getHistoryList();
      const customList = this.getCustomList();
      const heritageList = this.getHeritageList();
      const celebrityList = this.getCelebrityList();
      
      list = [
        ...officialList,
        ...historyList,
        ...customList,
        ...heritageList,
        ...celebrityList
      ];
    } else if (column === 'official') {
      list = this.getOfficialList();
    } else if (column === 'history') {
      list = this.getHistoryList();
    } else if (column === 'custom') {
      list = this.getCustomList();
    } else if (column === 'heritage') {
      list = this.getHeritageList();
    } else if (column === 'celebrity') {
      list = this.getCelebrityList();
    } else if (column === 'chaoshan') {
      list = this.getChaoShanList();
    } else if (column === 'dragonboat') {
      list = this.getDragonBoatList();
    }
    
    this.setData({
      knowledgeList: list,
      isLoading: false
    });
  },
  
  getOfficialList() {
    return [
      {
        id: 'of0',
        title: '南溪概述',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图1.png',
        summary: '南溪镇位于普宁市东北部，是对接揭阳核心区的重要桥头堡，是普宁的北门户。规划范围为南溪镇行政辖区范围，包括1个社区、40个行政村，总面积4873.63公顷。',
        content: '【地理区位】\n南溪镇位于普宁市东北部，东与榕城区梅云街道接壤，南与洪阳镇、广太镇接壤，西与揭西县棉湖镇接壤，北与揭东区霖磐镇、白塔镇隔榕江相望，是对接揭阳核心区的重要桥头堡，是普宁的北门户。\n\n【交通区位】\n南溪镇处在潮汕揭1小时交通圈内，位于甬莞高速和揭普惠高速相交的北侧，在南溪镇南侧设置了广太收费站，30分钟可达揭阳市区，40分钟可达普宁市，3小时联通深圳。\n\n【规划范围】\n规划范围为南溪镇行政辖区范围，包括1个社区、40个行政村，总面积4873.63公顷。\n\n【规划期限】\n规划期限为2021年—2035年；近期至2025年，远期至2035年，远景展望至2050年。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图3.png'
        ],
        type: 'content',
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['南溪概述', '地理区位', '交通', '规划']
      },
      {
        id: 'of-vision',
        title: '普宁南溪发展图景',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/文档.png',
        summary: '盛夏，走进揭阳市普宁南溪镇，一幅生态宜居、产业兴旺、文化繁荣的现代化水乡画卷正徐徐展开...',
        content: '盛夏，走进揭阳市普宁南溪镇，一幅生态宜居、产业兴旺、文化繁荣的现代化水乡画卷正徐徐展开。从基础设施加快建设到传统文化焕发新生，从绿色产业蓬勃发展到基层治理提质增效，这座位于普宁的岭南小镇，不仅映照着地方治理与产业振兴的融合，也是广东"百县千镇万村高质量发展工程"（以下简称"百千万工程"）落地见效的注脚。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/文档.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/文档3.png'
        ],
        type: 'vision',
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['发展规划', '百千万工程', '乡村振兴']
      },
      {
        id: 'of-travel',
        title: '"古风水韵，夜燃英歌"普宁乡村旅游一日游',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游1.png',
        summary: '随着"百县千镇万村高质量发展工程"深入实施，揭阳市、县两级文旅部门大力推动农文旅融合发展，积极整合各县（市、区）自然风光、历史文化、休闲农业和美食特产等特色产品，串珠成链，编制了2025年揭阳市乡村旅游推荐线路。',
        content: '',
        images: [],
        type: 'content',
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['旅游线路', '乡村旅游', '一日游']
      }
    ];
  },
  
  getHistoryList() {
    return [
      {
        id: 'hs-development',
        title: '南溪镇整体发展变迁',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史1.png',
        summary: '南溪镇地处广东省普宁市东北部，曾依托发达水路实现祥和富足生活，后因地域因素边缘化及河道污染衰退；2017年以来全面实施乡村振兴战略，逐步发展生态旅游。',
        content: '',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史3.png'
        ],
        type: 'content',
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['历史沿革', '发展变迁', '乡村振兴']
      },
      {
        id: 'hs-history',
        title: '历史沿革',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子1.png',
        summary: '各村历史沿革，记录南溪镇各村从新中国成立至今的行政变迁和发展历程...',
        content: '',
        images: [],
        type: 'content',
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['历史沿革', '村落', '行政变迁']
      }
    ];
  },
  
  getCustomList() {
    return [
      {
        id: 'custom1',
        title: '龙舟竞渡',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
        summary: '南溪赛龙舟有近300年历史，主要分布在南溪、北溪、下尾张、新溪4个村...',
        content: '龙舟竞渡详情...',
        type: 'content',
        readCount: 2100,
        likeCount: 180,
        publishDate: '2025-01-20',
        tags: ['龙舟', '非遗', '传统']
      },
      {
        id: 'custom2',
        title: '英歌舞',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png',
        summary: '普宁英歌是国家级非物质文化遗产，源于水浒故事，有300余年历史...',
        content: '英歌舞详情...',
        type: 'content',
        readCount: 2300,
        likeCount: 195,
        publishDate: '2025-01-18',
        tags: ['英歌舞', '非遗', '国家级']
      },
      {
        id: 'custom3',
        title: '锣鼓文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化1 .png',
        summary: '锣鼓文化响彻海内外，是南溪地方特色表达，常与英歌舞、龙舟竞渡等活动配合...',
        content: '锣鼓文化详情...',
        type: 'content',
        readCount: 1890,
        likeCount: 156,
        publishDate: '2025-01-15',
        tags: ['锣鼓', '民间艺术', '传统']
      },
      {
        id: 'custom4',
        title: '武术文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术1.png',
        summary: '普宁市南溪镇张钊权家族四代习武，行医练习李家教拳术，传承南拳文化...',
        content: '武术文化详情...',
        type: 'content',
        readCount: 1650,
        likeCount: 142,
        publishDate: '2025-01-22',
        tags: ['武术', '李家教拳', '传承']
      },
      {
        id: 'custom5',
        title: '孝德文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/孝德文化.png',
        summary: '节孝坊位于南溪镇下尾王村，为清康熙45年颁旨建造，记载并传承着感人的孝德故事...',
        content: '孝德文化详情...',
        type: 'content',
        readCount: 1780,
        likeCount: 158,
        publishDate: '2025-01-21',
        tags: ['孝德', '节孝坊', '文物保护']
      },
      {
        id: 'custom6',
        title: '祠堂文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂1.png',
        summary: '新溪村祠宇建筑是村最大的特色文化之一，张氏家庙是粤东最大的"四厅抱印五子登科"祠堂...',
        content: '祠堂文化详情...',
        type: 'content',
        readCount: 1920,
        likeCount: 168,
        publishDate: '2025-01-20',
        tags: ['祠堂', '宗祠', '非遗']
      }
    ];
  },
  
  getHeritageList() {
    return [
      {
        id: 'ht4',
        title: '张氏家庙',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png',
        summary: '粤东地区最大 "四厅抱印五子登科" 祠堂，有潮汕特色古寨建筑，包括 "下山虎""四点金" 等，厝局形成 26 个 "回" 字，被誉为 "岭南第一回形屋"。',
        content: '张氏家庙详细介绍...',
        type: 'content',
        readCount: 1568,
        likeCount: 125,
        publishDate: '2025-01-20',
        tags: ['祠堂', '古建筑', '文化遗产']
      },
      {
        id: 'ht5',
        title: '德安里',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里1.png',
        summary: '位于广东省普宁市洪阳镇，是国内现存规模最大、保存最完好的府第式巨型建筑群之一，被誉为 "潮汕建筑艺术的瑰宝"。',
        content: '德安里详细介绍...',
        type: 'content',
        readCount: 1423,
        likeCount: 118,
        publishDate: '2025-01-19',
        tags: ['古建筑群', '府第式', '文物保护']
      },
      {
        id: 'ht6',
        title: '城隍庙遗址',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/城隍庙遗址1.png',
        summary: '洪阳的城隍庙是一座保存完好、仍在使用的省级文物保护单位，是洪阳古镇的文化地标之一，始建于明代普宁置县时，有 400 余年历史。',
        content: '城隍庙详细介绍...',
        type: 'content',
        readCount: 1389,
        likeCount: 112,
        publishDate: '2025-01-18',
        tags: ['城隍庙', '文物保护', '文化地标']
      },
      {
        id: 'ht7',
        title: '南岩古寺',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺.jpg',
        summary: '座落于南溪镇登峰村飞凤岭，历史悠久，有 "东方玉佛国" 美誉，拥有规模、数量居全国之最的玉石佛像及亚洲最大室内玉石卧佛。',
        content: '南岩古寺详细介绍...',
        type: 'content',
        readCount: 1654,
        likeCount: 135,
        publishDate: '2025-01-17',
        tags: ['古寺', '玉佛', '宗教文化']
      },
      {
        id: 'ht8',
        title: '陈氏宗祠',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠1.jpg',
        summary: '陈氏宗祠，堂号"思源堂"，"思源"二字源自成语"饮水思源"，寓意着陈氏子孙无论身在何方，都应追念祖德，不忘根本。',
        content: '陈氏宗祠详细介绍...',
        type: 'content',
        readCount: 1321,
        likeCount: 98,
        publishDate: '2025-01-16',
        tags: ['宗祠', '思源堂', '文物保护']
      },
      {
        id: 'ht9',
        title: '南溪水乡',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡1.png',
        summary: '有 "普宁乌镇""岭南水乡" 美誉，内河 80 多公里，41 个村庄沿溪河分布，森林覆盖率 85% 以上，是 "原生态湿地公园""天然氧吧"。',
        content: '南溪水乡详细介绍...',
        type: 'content',
        readCount: 1890,
        likeCount: 156,
        publishDate: '2025-01-15',
        tags: ['水乡', '生态旅游', '美丽乡村']
      }
    ];
  },
  
  getCelebrityList() {
    return [
      {
        id: 'cb1',
        title: '杨石魂',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png',
        summary: '潮汕革命的旗帜，中国共产党早期革命家，参与建立"潮汕七日红"革命政权，为革命事业英勇牺牲。',
        content: '杨石魂革命事迹...',
        type: 'content',
        readCount: 1456,
        likeCount: 112,
        publishDate: '2025-01-20',
        tags: ['革命先烈', '历史人物', '潮汕革命']
      },
      {
        id: 'cb0',
        title: '张文江',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png',
        summary: '广东省佛山市南海区南溪村著名的民间龙舟漆画师，金鑑龙舟技艺的传承者...',
        content: '张文江龙舟技艺传承...',
        type: 'content',
        readCount: 1234,
        likeCount: 98,
        publishDate: '2025-01-18',
        tags: ['民间艺人', '龙舟文化', '非遗传承']
      },
    ];
  },
  
  getChaoShanList() {
    return [
      {
        id: 'cs1',
        title: '龙舟竞渡',
        cover: 'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=龙舟竞渡',
        summary: '南溪赛龙舟有近 300 年历史，主要分布在南溪、北溪、下尾张、新溪4个村...',
        content: '◦每年组织龙舟表演或竞赛，2020 年 1 月普宁南溪镇金鑑龙舟被列为县级非物质文化遗产；龙舟由龙头、龙尾等部分拼装，龙身画龙凤、龙鳞等吉祥物，长达 30 多米，每条龙舟需 54 人（划桨、打鼓、敲锣、掌舵），两条共 108 人，象征梁山 108 好汉。',
        images: [
          'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=龙舟竞渡',
          'https://via.placeholder.com/710x400/FF6347/FFFFFF?text=龙舟竞渡'
        ],
        audioUrl: '',
        audioDuration: 0,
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
        title: '锣鼓文化',
        cover: 'https://via.placeholder.com/710x400/FFD700/FFFFFF?text=锣鼓文化',
        summary: '锣鼓文化响彻海内外，是南溪地方特色表达，常与英歌舞、龙舟竞渡等活动配合，营造热闹氛围...',
        content: '南溪锣鼓是一种流传于南溪村及周边地区的民间吹打乐，主要用于端午节龙舟竞渡、民间庙会、神诞庆典、节日喜庆等场合。它不仅是单纯的音乐表演，更是驱动仪式进程、渲染现场气氛、统一行动节奏的灵魂。',
        images: [
          'https://via.placeholder.com/710x400/FFD700/FFFFFF?text=锣鼓文化',
          'https://via.placeholder.com/710x400/FFA500/FFFFFF?text=锣鼓文化'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 2345,
        likeCount: 156,
        publishDate: '2025-01-05',
        tags: ['历史', '文化', '生活']
      }
    ];
  },
  
  getDragonBoatList() {
    return [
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
  },
  
  // 查看知识详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    
    // 如果是普宁南溪发展图景，跳转到专门的页面
    if (id === 'of-vision') {
      wx.navigateTo({
        url: '/pages/ai-crop-recognition/ai-crop-recognition'
      });
      return;
    }
    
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

