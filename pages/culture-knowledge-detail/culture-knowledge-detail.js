// pages/culture-knowledge-detail/culture-knowledge-detail.js
// 页面名称：文化知识详情
// 页面定位：展示文化知识的详细内容，支持图文+音频

Page({
  data: {
    // 知识ID和分类
    knowledgeId: '',
    category: '',
    
    // 知识详情
    knowledge: null,
    isLoading: true,
    
    // 音频播放
    audioContext: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    
    // 相关推荐
    relatedList: [],
    
    // 收藏状态
    isCollected: false,
    
    // 轮播图数据
    coverImages: []
  },
  
  onLoad(options) {
    const { id, category, column } = options; // 兼容 column 参数
    const cat = category || column || 'all';
    this.setData({
      knowledgeId: id,
      category: cat
    });
    this.loadDetail(id);
    this.loadRelated(id, cat);
    this.checkCollected(id);
  },
  
  onUnload() {
    // 页面卸载时停止音频播放
    if (this.data.audioContext) {
      this.data.audioContext.stop();
      this.data.audioContext.destroy();
    }
  },
  
  // 加载详情
  loadDetail(id) {
    this.setData({ isLoading: true });
    wx.showLoading({ title: '加载中...' })
    
    // 优先从云数据库查询
    const db = wx.cloud?.database?.()
    if (db) {
      // 尝试用数字 id 查询
      const queryId = isNaN(id) ? id : Number(id)
      const query = isNaN(id) ? { id: id } : { id: queryId }
      
      db.collection('knowledge')
        .where(query)
        .get()
        .then(res => {
          wx.hideLoading()
          
          if (res.data && res.data.length > 0) {
            const knowledge = res.data[0]
            
            // 转换 richContent 中的云存储图片路径为临时文件 URL
            this.convertCloudImagesInRichContent(knowledge).then(() => {
              this.setData({
                knowledge: knowledge,
                isLoading: false
              })
              // 加载相关推荐
              this.loadRelated(id, knowledge.category)
            })
          } else {
            // 降级到本地数据
            this.loadLocalDetail(id)
          }
        })
        .catch(err => {
          console.error('查询文化知识失败:', err)
          wx.hideLoading()
          // 降级到本地数据
          this.loadLocalDetail(id)
        })
    } else {
      wx.hideLoading()
      // 降级到本地数据
      this.loadLocalDetail(id)
    }
  },
  
  // 加载本地详情（降级方案）
  loadLocalDetail(id) {
    // 根据ID返回对应的本地数据
    const knowledgeData = {
      'cb1': {
        id: 'cb1',
        title: '杨石魂',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png',
        content: '【早期革命活动】\n参与建立"潮汕七日红"革命政权。\n在国民党清党后坚持地下斗争，组织工农革命军，参与创建东江革命根据地。\n\n【英勇牺牲】\n1929年奉命赴武汉重建湖北省委，因叛徒出卖被捕。在狱中遭受酷刑坚贞不屈，同年5月被国民党当局秘密杀害，年仅27岁。\n\n【历史地位】\n潮汕革命的旗帜：杨石魂是潮汕地区党组织创始人之一，被誉为"潮汕工农运动的先驱"。\n\n周恩来赞誉：在南昌起义军南下时，他曾保护周恩来脱险，周恩来后来称其"对党忠诚、斗争英勇"。\n\n精神传承：广东普宁建有杨石魂故居纪念馆，其革命精神至今仍在当地传颂。\n\n杨石魂的一生虽短暂，却展现了早期共产党人为理想献身的坚定信念。他的故事是中国共产党在地方艰苦斗争的缩影，也是潮汕革命历史中不可磨灭的一页。',
        richContent: '<div class="content-section"><h3 class="section-title">早期革命活动</h3><p class="section-text">参与建立<strong>"潮汕七日红"</strong>革命政权。在国民党清党后坚持地下斗争，组织工农革命军，参与创建东江革命根据地。</p></div><div class="content-section"><h3 class="section-title">英勇牺牲</h3><p class="section-text">1929年奉命赴武汉重建湖北省委，因叛徒出卖被捕。在狱中遭受酷刑坚贞不屈，同年5月被国民党当局秘密杀害，年仅<strong>27岁</strong>。</p></div><div class="content-section"><h3 class="section-title">历史地位</h3><p class="section-text"><strong>潮汕革命的旗帜</strong>：杨石魂是潮汕地区党组织创始人之一，被誉为"潮汕工农运动的先驱"。</p><p class="section-text"><strong>周恩来赞誉</strong>：在南昌起义军南下时，他曾保护周恩来脱险，周恩来后来称其"对党忠诚、斗争英勇"。</p><p class="section-text"><strong>精神传承</strong>：广东普宁建有杨石魂故居纪念馆，其革命精神至今仍在当地传颂。</p></div><div class="content-section"><h3 class="section-title">历史意义</h3><p class="section-text">杨石魂的一生虽短暂，却展现了早期共产党人为理想献身的坚定信念。他的故事是中国共产党在地方艰苦斗争的缩影，也是潮汕革命历史中不可磨灭的一页。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1456,
        likeCount: 112,
        publishDate: '2025-01-20',
        tags: ['革命先烈', '历史人物', '潮汕革命'],
        type: 'content'
      },
      'cb0': {
        id: 'cb0',
        title: '张文江',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png',
        content: '【龙舟漆画技艺】\n张文江是广东省佛山市南海区桂城街道（平洲）南溪村的一位著名的民间龙舟漆画师。\n\n【技艺传承】\n老的龙舟制作技艺从神秘的作坊走向公众视野。\n\n通过他的口传心授，金鑑龙舟的历史、南溪村的龙舟民俗以及背后的工匠精神得以活态传承。\n\n【文化贡献】\n张文江不仅是一位技艺精湛的龙舟漆画师，更是龙舟文化的守护者和传播者。他用自己的双手和智慧，让传统龙舟文化在新时代焕发出新的生机。',
        richContent: '<div class="content-section"><h3 class="section-title">龙舟漆画技艺</h3><p class="section-text">张文江是广东省佛山市南海区桂城街道（平洲）南溪村的一位著名的民间<strong>龙舟漆画师</strong>。他精通传统龙舟制作工艺，尤其擅长龙舟的漆画装饰技艺。</p></div><div class="content-section"><h3 class="section-title">技艺传承</h3><p class="section-text">老的龙舟制作技艺从神秘的作坊走向公众视野。通过他的口传心授，<strong>金鑑龙舟</strong>的历史、南溪村的龙舟民俗以及背后的工匠精神得以活态传承。</p></div><div class="content-section"><h3 class="section-title">文化贡献</h3><p class="section-text">张文江不仅是一位技艺精湛的龙舟漆画师，更是<strong>龙舟文化的守护者和传播者</strong>。他用自己的双手和智慧，让传统龙舟文化在新时代焕发出新的生机。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1234,
        likeCount: 98,
        publishDate: '2025-01-18',
        tags: ['民间艺人', '龙舟文化', '非遗传承'],
        type: 'content'
      },
      'custom1': {
        id: 'custom1',
        title: '龙舟竞渡',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
        content: '【历史传承】\n南溪赛龙舟有近300年历史，主要分布在南溪、北溪、下尾张、新溪4个村。\n\n【非遗保护】\n每年组织龙舟表演或竞赛，2020年1月普宁南溪镇金鑑龙舟被列为县级非物质文化遗产。\n\n【龙舟特色】\n龙舟由龙头、龙尾等部分拼装，龙身画龙凤、龙鳞等吉祥物，长达30多米。\n\n【团队规模】\n每条龙舟需54人（划桨、打鼓、敲锣、掌舵），两条共108人，象征梁山108好汉。\n\n【文化意义】\n龙舟竞渡不仅是一项体育竞技活动，更是南溪地区重要的民俗文化传统，凝聚着当地人民的智慧和团结精神。',
        richContent: '<div class="content-section"><h3 class="section-title">历史传承</h3><p class="section-text">南溪赛龙舟有近<strong>300年历史</strong>，主要分布在南溪、北溪、下尾张、新溪4个村。</p></div><div class="content-section"><h3 class="section-title">非遗保护</h3><p class="section-text">每年组织龙舟表演或竞赛，2020年1月普宁南溪镇<strong>金鑑龙舟</strong>被列为县级非物质文化遗产。</p></div><div class="content-section"><h3 class="section-title">龙舟特色</h3><p class="section-text">龙舟由龙头、龙尾等部分拼装，龙身画龙凤、龙鳞等吉祥物，长达<strong>30多米</strong>。</p></div><div class="content-section"><h3 class="section-title">团队规模</h3><p class="section-text">每条龙舟需54人（划桨、打鼓、敲锣、掌舵），两条共<strong>108人</strong>，象征梁山108好汉。</p></div><div class="content-section"><h3 class="section-title">文化意义</h3><p class="section-text">龙舟竞渡不仅是一项体育竞技活动，更是南溪地区重要的民俗文化传统，凝聚着当地人民的智慧和团结精神。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 2100,
        likeCount: 180,
        publishDate: '2025-01-20',
        tags: ['龙舟', '非遗', '传统'],
        type: 'content'
      },
      'custom2': {
        id: 'custom2',
        title: '英歌舞',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png',
        content: '【非遗级别】\n普宁英歌是国家级非物质文化遗产，源于水浒故事，有300余年历史。\n\n【艺术特色】\n英歌舞是壮美阳刚的群体舞蹈，表演者造型独特、队列变换多端，体现中华民族果敢、坚强等品格。\n\n【文化活动】\n举办"中华战舞·普天同庆——广东普宁英歌文化节"，推广和传承英歌舞文化。\n\n【表演形式】\n英歌舞表演气势磅礴，鼓点铿锵有力，队形变化多样，表演者手持双棒，配合默契，展现出强烈的视觉冲击力和艺术感染力。\n\n【文化价值】\n英歌舞不仅是潮汕地区的文化瑰宝，更是中华民族传统文化的重要组成部分，承载着深厚的历史底蕴和民族精神。',
        richContent: '<div class="content-section"><h3 class="section-title">非遗级别</h3><p class="section-text">普宁英歌是<strong>国家级非物质文化遗产</strong>，源于水浒故事，有<strong>300余年历史</strong>。</p></div><div class="content-section"><h3 class="section-title">艺术特色</h3><p class="section-text">英歌舞是壮美阳刚的群体舞蹈，表演者造型独特、队列变换多端，体现中华民族果敢、坚强等品格。</p></div><div class="content-section"><h3 class="section-title">文化活动</h3><p class="section-text">举办<strong>"中华战舞·普天同庆——广东普宁英歌文化节"</strong>，推广和传承英歌舞文化。</p></div><div class="content-section"><h3 class="section-title">表演形式</h3><p class="section-text">英歌舞表演气势磅礴，鼓点铿锵有力，队形变化多样，表演者手持双棒，配合默契，展现出强烈的视觉冲击力和艺术感染力。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">英歌舞不仅是潮汕地区的文化瑰宝，更是中华民族传统文化的重要组成部分，承载着深厚的历史底蕴和民族精神。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞3.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/英歌舞4.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 2300,
        likeCount: 195,
        publishDate: '2025-01-18',
        tags: ['英歌舞', '非遗', '国家级'],
        type: 'content'
      },
      'custom3': {
        id: 'custom3',
        title: '锣鼓文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化1 .png',
        content: '【文化特色】\n锣鼓文化响彻海内外，是南溪地方特色表达，常与英歌舞、龙舟竞渡等活动配合，营造热闹氛围。\n\n【艺术形式】\n南溪锣鼓是一种流传于南溪村及周边地区的民间吹打乐，主要用于端午节龙舟竞渡、民间庙会、神诞庆典、节日喜庆等场合。\n\n【文化功能】\n锣鼓不仅是单纯的音乐表演，更是驱动仪式进程、渲染现场气氛、统一行动节奏的灵魂。\n\n【表演特点】\n锣鼓演奏节奏明快，声音洪亮，具有强烈的感染力。演奏者配合默契，根据不同场合和环节即兴发挥，变化鼓点。\n\n【传承意义】\n南溪锣鼓文化是地方民俗文化的重要载体，记录着南溪人民的生活方式和精神追求，是连接过去与未来的文化纽带。',
        richContent: '<div class="content-section"><h3 class="section-title">文化特色</h3><p class="section-text">锣鼓文化响彻海内外，是南溪地方特色表达，常与<strong>英歌舞、龙舟竞渡</strong>等活动配合，营造热闹氛围。</p></div><div class="content-section"><h3 class="section-title">艺术形式</h3><p class="section-text">南溪锣鼓是一种流传于南溪村及周边地区的民间吹打乐，主要用于端午节龙舟竞渡、民间庙会、神诞庆典、节日喜庆等场合。</p></div><div class="content-section"><h3 class="section-title">文化功能</h3><p class="section-text">锣鼓不仅是单纯的音乐表演，更是<strong>驱动仪式进程、渲染现场气氛、统一行动节奏</strong>的灵魂。</p></div><div class="content-section"><h3 class="section-title">表演特点</h3><p class="section-text">锣鼓演奏节奏明快，声音洪亮，具有强烈的感染力。演奏者配合默契，根据不同场合和环节即兴发挥，变化鼓点。</p></div><div class="content-section"><h3 class="section-title">传承意义</h3><p class="section-text">南溪锣鼓文化是地方民俗文化的重要载体，记录着南溪人民的生活方式和精神追求，是连接过去与未来的文化纽带。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化1 .png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/锣鼓文化2.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1890,
        likeCount: 156,
        publishDate: '2025-01-15',
        tags: ['锣鼓', '民间艺术', '传统'],
        type: 'content'
      },
      'custom4': {
        id: 'custom4',
        title: '武术文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术1.png',
        content: '【家族传承】\n普宁市南溪镇张钊权家族四代习武，行医练习李家教拳术，传承南拳文化。\n\n【曾祖父铁毫】\n曾祖父铁毫，绰号铁虎，广东省揭阳市普宁市南溪镇南溪村人，是南拳——李家教拳第三代传人。\n\n【张钊权成就】\n2012年张钊权被选入广东省散打队成为正式队员。获得广东省省运会冠军、广东省武术散打锦标赛冠军、广东省年武术散打锦标赛亚军。\n\n【文化价值】\n武术文化不仅是强身健体的方式，更是中华传统文化的重要组成部分，体现了南溪人民对传统文化的传承和发扬。',
        richContent: '<div class="content-section"><h3 class="section-title">家族传承</h3><p class="section-text">普宁市南溪镇<strong>张钊权家族四代习武</strong>，行医练习<strong>李家教拳术</strong>，传承南拳文化。</p></div><div class="content-section"><h3 class="section-title">曾祖父铁毫</h3><p class="section-text">曾祖父铁毫，绰号<strong>铁虎</strong>，广东省揭阳市普宁市南溪镇南溪村人，是南拳——<strong>李家教拳第三代传人</strong>。</p></div><div class="content-section"><h3 class="section-title">张钊权成就</h3><p class="section-text">2012年张钊权被选入<strong>广东省散打队</strong>成为正式队员。获得<strong>广东省省运会冠军</strong>、<strong>广东省武术散打锦标赛冠军</strong>、<strong>广东省年武术散打锦标赛亚军</strong>。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">武术文化不仅是强身健体的方式，更是中华传统文化的重要组成部分，体现了南溪人民对传统文化的传承和发扬。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/武术3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1650,
        likeCount: 142,
        publishDate: '2025-01-22',
        tags: ['武术', '李家教拳', '传承'],
        type: 'content'
      },
      'custom5': {
        id: 'custom5',
        title: '孝德文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/孝德文化.png',
        content: '【节孝坊位置】\n节孝坊位于南溪镇下尾王村，为清康熙45年颁旨建造的，记载并传承着一个感人的故事。\n\n【孝德故事】\n"(王母杨氏)事厥舅姑至谨至慎。夫早逝，年方廿一，苦节流芳，治家严肃，教子义方，况之敬姜；柳母何多逊焉"。\n\n【文化影响】\n在方圆十里，广泛流传，家喻户晓，体现了中华民族尊老爱幼、孝敬父母的传统美德。\n\n【文物保护】\n于1988年被公布为普宁县文物保护单位，2015年列为广东省文物保护单位。\n\n【文化意义】\n节孝坊不仅是历史建筑，更是孝德文化的重要载体，传承着中华民族的传统美德，激励后人尊老爱幼、孝敬父母。',
        richContent: '<div class="content-section"><h3 class="section-title">节孝坊位置</h3><p class="section-text">节孝坊位于南溪镇下尾王村，为<strong>清康熙45年</strong>颁旨建造的，记载并传承着一个感人的故事。</p></div><div class="content-section"><h3 class="section-title">孝德故事</h3><p class="section-text">"(王母杨氏)事厥舅姑至谨至慎。夫早逝，年方廿一，苦节流芳，治家严肃，教子义方，况之敬姜；柳母何多逊焉"。</p></div><div class="content-section"><h3 class="section-title">文化影响</h3><p class="section-text">在方圆十里，广泛流传，家喻户晓，体现了中华民族<strong>尊老爱幼、孝敬父母</strong>的传统美德。</p></div><div class="content-section"><h3 class="section-title">文物保护</h3><p class="section-text">于<strong>1988年</strong>被公布为普宁县文物保护单位，<strong>2015年</strong>列为<strong>广东省文物保护单位</strong>。</p></div><div class="content-section"><h3 class="section-title">文化意义</h3><p class="section-text">节孝坊不仅是历史建筑，更是孝德文化的重要载体，传承着中华民族的传统美德，激励后人尊老爱幼、孝敬父母。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/孝德文化.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1780,
        likeCount: 158,
        publishDate: '2025-01-21',
        tags: ['孝德', '节孝坊', '文物保护'],
        type: 'content'
      },
      'custom6': {
        id: 'custom6',
        title: '祠堂文化',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂1.png',
        content: '【新溪村特色】\n在新溪村，祠宇建筑是村最大的特色文化之一。村内有华美公室、北溪公室、南溪公室、怀德公室等宗祠，宁静古朴。\n\n【张氏家庙】\n其中，始建于民国十年(1920年)的张氏家庙，是粤东最大的"四厅抱印五子登科"祠堂，集石雕、木雕、嵌瓷于一体，是一座宝贵的潮汕文化。\n\n【祭祖联谊】\n每年的农历九月初十，分布在粤东的一百三十多个宗亲乡代表都会齐聚宗祠，身着唐装进行祭祖联谊，传承祠堂文化，弘扬好家风和孝道文化，成为当地盛事。\n\n【非遗保护】\n2024年，张氏家庙(新溪)祭典列入【县级非物质文化遗产】。\n\n【文化价值】\n祠堂文化不仅是宗族文化的体现，更是潮汕地区传统文化的重要组成部分，承载着深厚的历史底蕴和人文精神。',
        richContent: '<div class="content-section"><h3 class="section-title">新溪村特色</h3><p class="section-text">在新溪村，祠宇建筑是村最大的特色文化之一。村内有<strong>华美公室、北溪公室、南溪公室、怀德公室</strong>等宗祠，宁静古朴。</p></div><div class="content-section"><h3 class="section-title">张氏家庙</h3><p class="section-text">其中，始建于<strong>民国十年(1920年)</strong>的张氏家庙，是粤东最大的<strong>"四厅抱印五子登科"</strong>祠堂，集<strong>石雕、木雕、嵌瓷</strong>于一体，是一座宝贵的潮汕文化。</p></div><div class="content-section"><h3 class="section-title">祭祖联谊</h3><p class="section-text">每年的<strong>农历九月初十</strong>，分布在粤东的<strong>一百三十多个宗亲乡代表</strong>都会齐聚宗祠，身着唐装进行祭祖联谊，传承祠堂文化，弘扬好家风和孝道文化，成为当地盛事。</p></div><div class="content-section"><h3 class="section-title">非遗保护</h3><p class="section-text"><strong>2024年</strong>，张氏家庙(新溪)祭典列入<strong>【县级非物质文化遗产】</strong>。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">祠堂文化不仅是宗族文化的体现，更是潮汕地区传统文化的重要组成部分，承载着深厚的历史底蕴和人文精神。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/祠堂3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1920,
        likeCount: 168,
        publishDate: '2025-01-20',
        tags: ['祠堂', '宗祠', '非遗'],
        type: 'content'
      },
      'ht4': {
        id: 'ht4',
        title: '张氏家庙',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png',
        content: '【建筑特色】\n张氏家庙是粤东地区最大的 "四厅抱印五子登科" 祠堂，具有典型的潮汕特色古寨建筑风格。\n\n【建筑形式】\n家庙包含 "下山虎"、"四点金" 等传统潮汕建筑形式，厝局形成 26 个 "回" 字，被誉为 "岭南第一回形屋"。\n\n【装饰艺术】\n建筑装饰有嵌瓷、木雕、石雕、彩绘等非遗元素，展现了潮汕传统建筑工艺的精湛技艺。\n\n【历史保护】\n张氏家庙曾遭受一定程度的损坏，后经张氏族人精心修缮恢复，现已成为重要的文化遗产保护单位。\n\n【文化价值】\n张氏家庙不仅是张氏宗族的精神象征，更是潮汕传统建筑文化的重要载体，体现了潮汕人民对宗族文化的重视和传承。',
        richContent: '<div class="content-section"><h3 class="section-title">建筑特色</h3><p class="section-text">张氏家庙是粤东地区最大的 "四厅抱印五子登科" 祠堂，具有典型的潮汕特色古寨建筑风格。</p></div><div class="content-section"><h3 class="section-title">建筑形式</h3><p class="section-text">家庙包含 "下山虎"、"四点金" 等传统潮汕建筑形式，厝局形成 26 个 "回" 字，被誉为 "岭南第一回形屋"。</p></div><div class="content-section"><h3 class="section-title">装饰艺术</h3><p class="section-text">建筑装饰有嵌瓷、木雕、石雕、彩绘等非遗元素，展现了潮汕传统建筑工艺的精湛技艺。</p></div><div class="content-section"><h3 class="section-title">历史保护</h3><p class="section-text">张氏家庙曾遭受一定程度的损坏，后经张氏族人精心修缮恢复，现已成为重要的文化遗产保护单位。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">张氏家庙不仅是张氏宗族的精神象征，更是潮汕传统建筑文化的重要载体，体现了潮汕人民对宗族文化的重视和传承。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张氏家庙3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1568,
        likeCount: 125,
        publishDate: '2025-01-20',
        tags: ['祠堂', '古建筑', '文化遗产'],
        type: 'content'
      },
      'ht5': {
        id: 'ht5',
        title: '德安里',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里1.png',
        content: '【地理位置】\n德安里位于广东省普宁市洪阳镇，是国内现存规模最大、保存最完好的府第式巨型建筑群之一。\n\n【建筑地位】\n德安里被誉为 "潮汕建筑艺术的瑰宝" 和 "潮汕民居建筑的集大成者"，具有极高的历史、艺术和科学价值。\n\n【历史沿革】\n德安里始建于清同治十年（1871 年），是一座典型的府第式古寨，采用潮汕围寨风格建造。\n\n【建筑特色】\n建筑群内幽深小巷、黑瓦白墙，保存原汁原味的传统风貌，展现了中国传统建筑的独特魅力。\n\n【文化价值】\n德安里是中国历史文化名镇洪阳的重要古迹，是研究潮汕传统建筑和民俗文化的重要实物资料。',
        richContent: '<div class="content-section"><h3 class="section-title">地理位置</h3><p class="section-text">德安里位于广东省普宁市洪阳镇，是国内现存规模最大、保存最完好的府第式巨型建筑群之一。</p></div><div class="content-section"><h3 class="section-title">建筑地位</h3><p class="section-text">德安里被誉为 "潮汕建筑艺术的瑰宝" 和 "潮汕民居建筑的集大成者"，具有极高的历史、艺术和科学价值。</p></div><div class="content-section"><h3 class="section-title">历史沿革</h3><p class="section-text">德安里始建于清同治十年（1871 年），是一座典型的府第式古寨，采用潮汕围寨风格建造。</p></div><div class="content-section"><h3 class="section-title">建筑特色</h3><p class="section-text">建筑群内幽深小巷、黑瓦白墙，保存原汁原味的传统风貌，展现了中国传统建筑的独特魅力。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">德安里是中国历史文化名镇洪阳的重要古迹，是研究潮汕传统建筑和民俗文化的重要实物资料。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/德安里3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1423,
        likeCount: 118,
        publishDate: '2025-01-19',
        tags: ['古建筑群', '府第式', '文物保护'],
        type: 'content'
      },
      'ht6': {
        id: 'ht6',
        title: '城隍庙遗址',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/城隍庙遗址1.png',
        content: '【建筑现状】\n洪阳的城隍庙并非通常意义上仅存地基的"遗址"，而是一座保存完好、仍在使用的省级文物保护单位。\n\n【文化地位】\n城隍庙是洪阳古镇的文化地标之一，承载着深厚的历史文化内涵和民俗信仰。\n\n【历史沿革】\n城隍庙始建于明代普宁置县时，至今已有 400 余年历史，见证了普宁地区的历史变迁。\n\n【建筑艺术】\n城隍庙的建筑艺术、工艺独特精湛，体现了明代建筑风格和潮汕传统工艺的完美结合。\n\n【文物保护】\n2008 年，城隍庙被列为普宁市文物保护单位；2010 年，被评为中国民族优秀建筑现代民族风格建筑示范项目。\n\n【文化意义】\n城隍庙不仅是宗教信仰的场所，更是洪阳古镇历史文化的重要见证，是连接过去与现在的重要文化纽带。',
        richContent: '<div class="content-section"><h3 class="section-title">建筑现状</h3><p class="section-text">洪阳的城隍庙并非通常意义上仅存地基的"遗址"，而是一座保存完好、仍在使用的省级文物保护单位。</p></div><div class="content-section"><h3 class="section-title">文化地位</h3><p class="section-text">城隍庙是洪阳古镇的文化地标之一，承载着深厚的历史文化内涵和民俗信仰。</p></div><div class="content-section"><h3 class="section-title">历史沿革</h3><p class="section-text">城隍庙始建于明代普宁置县时，至今已有 <strong>400 余年历史</strong>，见证了普宁地区的历史变迁。</p></div><div class="content-section"><h3 class="section-title">建筑艺术</h3><p class="section-text">城隍庙的建筑艺术、工艺独特精湛，体现了明代建筑风格和潮汕传统工艺的完美结合。</p></div><div class="content-section"><h3 class="section-title">文物保护</h3><p class="section-text">2008 年，城隍庙被列为普宁市文物保护单位；2010 年，被评为<strong>中国民族优秀建筑现代民族风格建筑示范项目</strong>。</p></div><div class="content-section"><h3 class="section-title">文化意义</h3><p class="section-text">城隍庙不仅是宗教信仰的场所，更是洪阳古镇历史文化的重要见证，是连接过去与现在的重要文化纽带。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/城隍庙遗址1.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1389,
        likeCount: 112,
        publishDate: '2025-01-18',
        tags: ['城隍庙', '文物保护', '文化地标'],
        type: 'content'
      },
      'ht7': {
        id: 'ht7',
        title: '南岩古寺',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺.jpg',
        content: '【地理位置】\n南岩古寺座落于南溪镇登峰村飞凤岭，地理位置优越，环境清幽。\n\n【历史地位】\n南岩古寺历史悠久，有 "东方玉佛国" 的美誉，在佛教文化中具有重要地位。\n\n【玉佛特色】\n古寺拥有规模、数量居全国之最的玉石佛像，以及亚洲最大室内玉石卧佛，展现了精湛的玉石雕刻艺术。\n\n【扩建发展】\n2004 年 3 月开始拓建重修，完成大雄宝殿等 10 多个项目，规划扩展至 3000 多亩，规模宏大。\n\n【自然景观】\n古寺周边还有五福柿、南国红豆等珍稀树木，自然景观优美，生态环境良好。\n\n【文化传承】\n惠宗师隐居育才的故事在当地流传，体现了南岩古寺深厚的文化底蕴和人文精神。\n\n【旅游价值】\n南岩古寺不仅是宗教圣地，也是重要的文化旅游景点，吸引着众多游客前来参观朝拜。',
        richContent: '<div class="content-section"><h3 class="section-title">地理位置</h3><p class="section-text">南岩古寺座落于南溪镇登峰村飞凤岭，地理位置优越，环境清幽。</p></div><div class="content-section"><h3 class="section-title">历史地位</h3><p class="section-text">南岩古寺历史悠久，有 <strong>"东方玉佛国"</strong> 的美誉，在佛教文化中具有重要地位。</p></div><div class="content-section"><h3 class="section-title">玉佛特色</h3><p class="section-text">古寺拥有规模、数量居全国之最的玉石佛像，以及<strong>亚洲最大室内玉石卧佛</strong>，展现了精湛的玉石雕刻艺术。</p></div><div class="content-section"><h3 class="section-title">扩建发展</h3><p class="section-text">2004 年 3 月开始拓建重修，完成大雄宝殿等 10 多个项目，规划扩展至 <strong>3000 多亩</strong>，规模宏大。</p></div><div class="content-section"><h3 class="section-title">自然景观</h3><p class="section-text">古寺周边还有五福柿、南国红豆等珍稀树木，自然景观优美，生态环境良好。</p></div><div class="content-section"><h3 class="section-title">文化传承</h3><p class="section-text">惠宗师隐居育才的故事在当地流传，体现了南岩古寺深厚的文化底蕴和人文精神。</p></div><div class="content-section"><h3 class="section-title">旅游价值</h3><p class="section-text">南岩古寺不仅是宗教圣地，也是重要的文化旅游景点，吸引着众多游客前来参观朝拜。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺.jpg', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南岩古寺2.webp'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1654,
        likeCount: 135,
        publishDate: '2025-01-17',
        tags: ['古寺', '玉佛', '宗教文化'],
        type: 'content'
      },
      'ht8': {
        id: 'ht8',
        title: '陈氏宗祠',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠1.jpg',
        content: '【堂号由来】\n陈氏宗祠，堂号"思源堂"，"思源"二字源自成语"饮水思源"，寓意深刻。\n\n【文化内涵】\n"思源"寓意着陈氏子孙无论身在何方，都应追念祖德，不忘根本，体现了深厚的宗族文化传统。\n\n【文化传统】\n这个堂号深刻地体现了潮汕人重视宗族血脉、崇尚孝道和感恩的文化传统。\n\n【建筑价值】\n宗祠本身就是这种"思源"文化的物理载体，承载着陈氏宗族的历史记忆和文化传承。\n\n【历史年代】\n陈氏宗祠建于明朝，历史悠久，具有重要的历史价值。\n\n【文物保护】\n陈氏宗祠属县级文物保护单位，保护范围约 388.5 平方米，受到政府重点保护。\n\n【文化意义】\n陈氏宗祠不仅是陈氏宗族的祭祀场所，更是潮汕宗族文化的重要体现，是研究潮汕传统宗族文化的重要实物。',
        richContent: '<div class="content-section"><h3 class="section-title">堂号由来</h3><p class="section-text">陈氏宗祠，堂号<strong>"思源堂"</strong>，"思源"二字源自成语"饮水思源"，寓意深刻。</p></div><div class="content-section"><h3 class="section-title">文化内涵</h3><p class="section-text">"思源"寓意着陈氏子孙无论身在何方，都应追念祖德，不忘根本，体现了深厚的宗族文化传统。</p></div><div class="content-section"><h3 class="section-title">文化传统</h3><p class="section-text">这个堂号深刻地体现了潮汕人重视宗族血脉、崇尚孝道和感恩的文化传统。</p></div><div class="content-section"><h3 class="section-title">建筑价值</h3><p class="section-text">宗祠本身就是这种"思源"文化的物理载体，承载着陈氏宗族的历史记忆和文化传承。</p></div><div class="content-section"><h3 class="section-title">历史年代</h3><p class="section-text">陈氏宗祠建于<strong>明朝</strong>，历史悠久，具有重要的历史价值。</p></div><div class="content-section"><h3 class="section-title">文物保护</h3><p class="section-text">陈氏宗祠属县级文物保护单位，保护范围约 <strong>388.5 平方米</strong>，受到政府重点保护。</p></div><div class="content-section"><h3 class="section-title">文化意义</h3><p class="section-text">陈氏宗祠不仅是陈氏宗族的祭祀场所，更是潮汕宗族文化的重要体现，是研究潮汕传统宗族文化的重要实物。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠1.jpg', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠2.jpg', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/陈氏宗祠3.jpg'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1321,
        likeCount: 98,
        publishDate: '2025-01-16',
        tags: ['宗祠', '思源堂', '文物保护'],
        type: 'content'
      },
      'ht9': {
        id: 'ht9',
        title: '南溪水乡',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡1.png',
        content: '【美誉称号】\n南溪水乡有 "普宁乌镇"、"岭南水乡" 的美誉，是广东省重要的水乡旅游目的地。\n\n【水系规模】\n水乡内河总长 80 多公里，41 个村庄沿溪河分布，形成了独特的水乡风貌。\n\n【生态环境】\n森林覆盖率 85% 以上，是 "原生态湿地公园" 和 "天然氧吧"，生态环境优美。\n\n【旅游项目】\n推出 "泛舟南溪水乡" 乌篷船水上观光项目，从大港码头出发，可欣赏水乡村落、青山绿水。\n\n【旅游荣誉】\n南溪水乡入选 "广东美丽乡村精品线路"，是广东省美丽乡村建设的典型代表。\n\n【景区发展】\n新增普宁新溪古村滨河景区、普宁登峰乡村文化旅游景区两个 3A 旅游景区，旅游设施不断完善。\n\n【文化价值】\n南溪水乡不仅是生态旅游胜地，更是展示岭南水乡文化的重要窗口，是传承和弘扬水乡文化的重要载体。',
        richContent: '<div class="content-section"><h3 class="section-title">美誉称号</h3><p class="section-text">南溪水乡有 <strong>"普宁乌镇"</strong>、<strong>"岭南水乡"</strong> 的美誉，是广东省重要的水乡旅游目的地。</p></div><div class="content-section"><h3 class="section-title">水系规模</h3><p class="section-text">水乡内河总长 <strong>80 多公里</strong>，<strong>41 个村庄</strong>沿溪河分布，形成了独特的水乡风貌。</p></div><div class="content-section"><h3 class="section-title">生态环境</h3><p class="section-text">森林覆盖率 <strong>85% 以上</strong>，是 <strong>"原生态湿地公园"</strong> 和 <strong>"天然氧吧"</strong>，生态环境优美。</p></div><div class="content-section"><h3 class="section-title">旅游项目</h3><p class="section-text">推出 <strong>"泛舟南溪水乡"</strong> 乌篷船水上观光项目，从大港码头出发，可欣赏水乡村落、青山绿水。</p></div><div class="content-section"><h3 class="section-title">旅游荣誉</h3><p class="section-text">南溪水乡入选 <strong>"广东美丽乡村精品线路"</strong>，是广东省美丽乡村建设的典型代表。</p></div><div class="content-section"><h3 class="section-title">景区发展</h3><p class="section-text">新增普宁新溪古村滨河景区、普宁登峰乡村文化旅游景区两个 <strong>3A 旅游景区</strong>，旅游设施不断完善。</p></div><div class="content-section"><h3 class="section-title">文化价值</h3><p class="section-text">南溪水乡不仅是生态旅游胜地，更是展示岭南水乡文化的重要窗口，是传承和弘扬水乡文化的重要载体。</p></div>',
        images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/南溪水乡3.png'],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1890,
        likeCount: 156,
        publishDate: '2025-01-15',
        tags: ['水乡', '生态旅游', '美丽乡村'],
        type: 'content'
      },
      'of0': {
        id: 'of0',
        title: '南溪概述',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图1.png',
        content: '【地理区位】\n南溪镇位于普宁市东北部，东与榕城区梅云街道接壤，南与洪阳镇、广太镇接壤，西与揭西县棉湖镇接壤，北与揭东区霖磐镇、白塔镇隔榕江相望，是对接揭阳核心区的重要桥头堡，是普宁的北门户。\n\n【交通区位】\n南溪镇处在潮汕揭1小时交通圈内，位于甬莞高速和揭普惠高速相交的北侧，在南溪镇南侧设置了广太收费站，30分钟可达揭阳市区，40分钟可达普宁市，3小时联通深圳。\n\n【规划范围】\n规划范围为南溪镇行政辖区范围，包括1个社区、40个行政村，总面积4873.63公顷。\n\n【规划期限】\n规划期限为2021年—2035年；近期至2025年，远期至2035年，远景展望至2050年。',
        richContent: '<div class="content-section"><h3 class="section-title">地理区位</h3><p class="section-text">南溪镇位于普宁市东北部，东与<strong>榕城区梅云街道</strong>接壤，南与<strong>洪阳镇、广太镇</strong>接壤，西与<strong>揭西县棉湖镇</strong>接壤，北与<strong>揭东区霖磐镇、白塔镇</strong>隔榕江相望，是对接揭阳核心区的<strong>重要桥头堡</strong>，是<strong>普宁的北门户</strong>。</p></div><div class="content-section"><h3 class="section-title">交通区位</h3><p class="section-text">南溪镇处在<strong>潮汕揭1小时交通圈</strong>内，位于<strong>甬莞高速和揭普惠高速</strong>相交的北侧，在南溪镇南侧设置了<strong>广太收费站</strong>，<strong>30分钟</strong>可达揭阳市区，<strong>40分钟</strong>可达普宁市，<strong>3小时</strong>联通深圳。</p></div><div class="content-section"><h3 class="section-title">规划范围</h3><p class="section-text">规划范围为南溪镇行政辖区范围，包括<strong>1个社区、40个行政村</strong>，总面积<strong>4873.63公顷</strong>。</p></div><div class="content-section"><h3 class="section-title">规划期限</h3><p class="section-text">规划期限为<strong>2021年—2035年</strong>；近期至<strong>2025年</strong>，远期至<strong>2035年</strong>，远景展望至<strong>2050年</strong>。</p></div>',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/地图3.png'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['南溪概述', '地理区位', '交通', '规划'],
        type: 'content'
      },
      'hs-development': {
        id: 'hs-development',
        title: '南溪镇整体发展变迁',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史1.png',
        content: '南溪镇地处广东省普宁市东北部，曾依托发达水路实现祥和富足生活，后因地域因素边缘化及河道污染衰退；2017年以来全面实施乡村振兴战略，2016年起开展内河综合整治，投入3000多万元治出绿水清波，逐步发展生态旅游。',
        richContent: '<div class="content-section"><h3 class="section-title">南溪镇整体发展变迁</h3><p class="section-text">南溪镇地处广东省普宁市东北部，曾依托发达水路实现祥和富足生活，后因地域因素边缘化及河道污染衰退；<strong>2017年以来</strong>全面实施乡村振兴战略，<strong>2016年起</strong>开展内河综合整治，投入<strong>3000多万元</strong>治出绿水清波，逐步发展生态旅游。</p><h3 class="section-title">南溪镇水系交通发达</h3><p class="section-text">南溪镇历史上水系交通发达，内河纵横交错，江河总里程约<strong>80公里</strong>，每个村庄有河流、渡口，可通航普宁、揭西、榕城、汕头等地；曾是<strong>"潮州蕉柑之乡"</strong>，蕉柑种植历史悠久，远销东南亚，后通过<strong>"一镇一品"</strong>工程重振蕉柑产业。</p></div>',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/历史3.png'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['历史沿革', '发展变迁', '乡村振兴'],
        type: 'content'
      },
      'hs-history': {
        id: 'hs-history',
        title: '历史沿革',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子1.png',
        content: '各村历史沿革，记录南溪镇各村从新中国成立至今的行政变迁和发展历程。',
        richContent: '<div class="content-section"><h1 class="main-title">各村历史沿革</h1><p class="section-text"><strong>加兴村</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子1.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">1949年属西头寨乡公所；1956年属大陇乡；1963年属大陇大队；1984年属大陇乡；1987年属大陇村委会；1990年称大陇管理区；1999年称加兴村委会，沿用至今。</p><p class="section-text"><strong>篮兜村</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子2.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">新中国成立前属太和乡；新中国成立初期属普宁县第八区篮兜乡；1956年改为南溪篮兜村；1958年改为林兜生产大队；1984年改为篮兜乡；1987年改为篮兜村委会；1990年改为篮兜管理区；1999年改为篮兜村委会，沿用至今。</p><p class="section-text"><strong>前寨村</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子5.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">1999年改称前寨村委会，沿用至今。</p><p class="section-text"><strong>后寨村</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子6.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">1958年属南溪公社竹浦大队；1983年属南溪公社称竹浦乡；1987年属南溪镇称竹浦后寨村委会；1990年称大陇管理区；1999年称后寨村委会，沿用至今。</p><p class="section-text"><strong>北溪村</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子7.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">明宣德年间（<strong>1426-1435年</strong>）张氏下尾张迁此定居，因北面临溪得名；新中国成立前称东乡北溪村；解放初称普宁第八区北溪乡；1956年合作化命名先丰高级社；1958年公社化称溪丰大队；1984年改区称北溪乡，隶属南溪区；1987年称北溪村委会，隶属南溪镇；1990年称北溪管理区；1999年改称北溪村委会，沿用至今。</p></div>',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子5.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子6.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/村子7.png'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['历史沿革', '村落', '行政变迁'],
        type: 'content'
      },
      'of-travel': {
        id: 'of-travel',
        title: '"古风水韵，夜燃英歌"普宁乡村旅游一日游',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游1.png',
        content: '随着"百县千镇万村高质量发展工程"深入实施，揭阳市、县两级文旅部门大力推动农文旅融合发展，积极整合各县（市、区）自然风光、历史文化、休闲农业和美食特产等特色产品，串珠成链，编制了2025年揭阳市乡村旅游推荐线路，供各旅行社组团和广大市民游客出游参考。',
        richContent: '<div class="content-section"><p class="section-text">随着<strong>"百县千镇万村高质量发展工程"</strong>深入实施，揭阳市、县两级文旅部门大力推动农文旅融合发展，积极整合各县（市、区）自然风光、历史文化、休闲农业和美食特产等特色产品，串珠成链，编制了2025年揭阳市乡村旅游推荐线路，供各旅行社组团和广大市民游客出游参考。</p></div><div class="content-section"><h3 class="section-title">一、线路名称</h3><p class="section-text"><strong>"古风水韵，夜燃英歌"</strong>普宁乡村旅游一日游</p></div><div class="content-section"><h3 class="section-title">二、线路行程</h3><p class="section-text">南溪水乡→洪阳古镇（中国历史文化名镇，洪阳万花园→城隍庙→普宁德安里）→白坑湖湿地公园（傍晚）→《英歌情》剧场（晚上）</p></div><div class="content-section"><h3 class="section-title">三、线路景点简介</h3><p class="section-text"><strong>南溪水乡</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游1.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">南溪水乡位于普宁市南溪镇，南溪镇溪河密布，有总长<strong>80多公里</strong>的水道，生态环境优美，全镇以溪河为纽带，溪河相连，素有<strong>"普宁乌镇"</strong><strong>"岭南水乡"</strong>之美誉。近年来，南溪水乡加大农文旅资源开发利用，新增了普宁新溪古村滨河景区、普宁登峰乡村文化旅游景区两个<strong>3A旅游景区</strong>。普宁新溪古村滨河景区拥有古时普宁港嘴码头、700多米长的溪边景观绿道、2500米长的临河樱花特色林路，还有始建于民国的张氏家庙，被称为粤东最大的<strong>"四厅抱印五子登科"</strong>祠堂建筑，非物质文化遗产张氏龙舟制作技艺远近闻名。普宁登峰乡村文化旅游景区依托民居，配套完善基础设施和服务设施，绿化美化环境，打造文化旅游、特色民俗文化村。</p><p class="section-text">（注：游船项目正在改造升级暂停营业。）</p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游2.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text"><strong>洪阳古镇（中国历史文化名镇）</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游3.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">坐落于普宁故城洪阳城东侧的万花园，是一处集花卉苗木生产、贸易与旅游观光于一体的<strong>省级现代农业生态示范园</strong>。作为粤东地区颇具规模的花卉种植基地与专业市场，这里汇聚了万千奇花异草，争奇斗艳，芬芳四溢，邀您徜徉其间，细品沁人花香。</p><p class="section-text"><strong>城隍庙遗址</strong>始建于明代，普宁置县之时，距今已有<strong>400余年历史</strong>，为古建筑物，其建筑艺术、建筑工艺均独特而精湛，具有较高的历史文化价值，2008年由普宁市人民政府公布为文物保护单位，2010年由中国民族建筑研究会公布为<strong>中国民族优秀建筑现代民族风格建筑示范项目</strong>。</p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游4.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text"><strong>德安里</strong>是始建于清同治十年（公元1871年）的府第式古寨，以潮汕围寨为主要建筑风格，幽深小巷，黑瓦白墙，历经一百多年的沧桑巨变，依然原汁原味。</p><p class="section-text"><strong>白坑湖湿地公园</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游5.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">白坑湖位于普宁市燎原街道和大坝镇交界处，湖面宽阔清澈，与周围的山峦、草木相互映衬，形成了如诗如画的景色。公园修建了时尚休闲步道、观景台、停车场等基础设施，方便游客前来游玩。沿着<strong>"幸福白坑"</strong>农业观光走廊，两侧荷花正盛开，迷人的水韵，醉人的荷香，形成了夏日里一道靓丽独特的风景。待到夕阳西沉，天空成一片暖橘与金红，湖面倒映着变幻的云霞与柔和的光线是天然的滤镜，这是绝佳的拍照出片时间，湖边的空地也适合放风筝、露营。</p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游6.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text"><strong>《英歌情》剧场</strong></p><img src="cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游7.png" style="width: 100%; margin: 20rpx 0; border-radius: 12rpx;" /><p class="section-text">《英歌情》剧场是以国家级非遗普宁英歌为主题，以潮汕民俗风情为主线的大型潮汕民俗实景演出精品。《英歌情》分为<strong>《古潮之火》《决战潮汕》《安居乐业》《普天同庆》《英歌有情》</strong>五个篇章，历时1个小时，从4000年前新石器时代的普宁虎头埔文化开始，延续到明代普宁人民抗击倭寇、保家卫国，习武团练，最后英歌诞生，探寻潮汕千年人文历史，呈现出极具潮汕乡土特色的人文画卷，诠释英歌的历史文化和新的时代内涵。</p></div><div class="content-section"><h3 class="section-title">四、地方美食推荐</h3><p class="section-text"><strong>洪阳古镇</strong>——阿彬蚝烙、钦记糖葱薄饼、老电影院猪肠胀糯米、老式拖冰、锋味熟食饼、鼠记尖米圆</p><p class="section-text"><strong>白坑湖</strong>——果陇村亚蛇果陇粿汁</p></div><div class="content-section"><h3 class="section-title">五、旅游手信推荐</h3><p class="section-text">利合斋糖饼、手工粿汁皮</p></div>',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游3.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游4.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游5.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游6.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/旅游7.png'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 0,
        likeCount: 0,
        publishDate: '2025-01-20',
        tags: ['旅游线路', '乡村旅游', '一日游'],
        type: 'content'
      },
      'default': {
        id: id,
        title: '潮汕文化的起源与发展',
        cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
        content: '潮汕文化源远流长，可以追溯到新石器时代。潮汕地区位于广东省东部，包括汕头、潮州、揭阳等地。这里的人们创造了独特的潮汕文化，包括潮汕话、潮汕菜、潮剧、英歌舞等丰富的文化形式。\n\n潮汕文化具有深厚的历史底蕴和独特的文化特色。在语言方面，潮汕话是汉语的一个分支，有着独特的语音和词汇。在饮食方面，潮汕菜以其精细的制作工艺和独特的口味而闻名。在艺术方面，潮剧是潮汕地区的重要戏曲形式，英歌舞则是潮汕地区最具代表性的传统舞蹈。\n\n如今，潮汕文化不仅在潮汕地区传承发展，也在世界各地传播，成为中华文化的重要组成部分。',
        images: [
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟2.png',
          'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟3.png'
        ],
        audioUrl: '',
        audioDuration: 0,
        readCount: 1234,
        likeCount: 89,
        publishDate: '2025-01-15',
        tags: ['历史', '文化', '传承']
      }
    };
    
    const knowledge = knowledgeData[id] || knowledgeData['default'];
    
    // 准备轮播图数据（至少3张）
    let coverImages = [];
    // 对于旅游线路、历史沿革等特殊内容，图片嵌入在文本中，不显示顶部轮播图
    if (id === 'of-travel' || id === 'hs-history') {
      coverImages = []; // 不显示顶部轮播图
    } else {
      // 如果 images 数组存在且不为空，直接使用 images（避免与 cover 重复）
      if (knowledge.images && knowledge.images.length > 0) {
        coverImages = [...knowledge.images];
      } else if (knowledge.cover) {
        // 如果 images 为空，使用 cover
        coverImages.push(knowledge.cover);
      }
      // 去重处理
      coverImages = [...new Set(coverImages)];
      // 如果图片不足3张，复制第一张图片
      while (coverImages.length < 3 && coverImages.length > 0) {
        coverImages.push(coverImages[0]);
      }
      // 如果没有任何图片，使用默认占位图
      if (coverImages.length === 0) {
        coverImages = [
          'https://via.placeholder.com/710x400/2D5B27/FFFFFF?text=南溪文化',
          'https://via.placeholder.com/710x400/228B22/FFFFFF?text=文化遗产',
          'https://via.placeholder.com/710x400/2D5B27/FFFFFF?text=历史建筑'
        ];
      }
    }
    
    // 转换 richContent 中的云存储图片路径为临时文件 URL（对所有知识条目都执行）
    this.convertCloudImagesInRichContent(knowledge).then(() => {
      this.setData({
        knowledge: knowledge,
        coverImages: coverImages,
        isLoading: false
      });
    });
  },
  
  // 播放/暂停音频
  toggleAudio() {
    const { knowledge } = this.data;
    if (!knowledge || !knowledge.audioUrl) {
      wx.showToast({
        title: '音频暂未上传',
        icon: 'none'
      });
      return;
    }
    
    if (this.data.audioContext) {
      if (this.data.isPlaying) {
        this.data.audioContext.pause();
        this.setData({ isPlaying: false });
      } else {
        this.data.audioContext.play();
        this.setData({ isPlaying: true });
      }
    } else {
      // 创建音频上下文
      const audioContext = wx.createInnerAudioContext();
      audioContext.src = knowledge.audioUrl;
      audioContext.autoplay = true;
      
      audioContext.onPlay(() => {
        this.setData({
          isPlaying: true,
          audioContext: audioContext
        });
      });
      
      audioContext.onTimeUpdate(() => {
        this.setData({
          currentTime: audioContext.currentTime,
          duration: audioContext.duration
        });
      });
      
      audioContext.onEnded(() => {
        this.setData({
          isPlaying: false,
          currentTime: 0
        });
      });
      
      audioContext.onError((err) => {
        console.error('音频播放失败:', err);
        wx.showToast({
          title: '音频播放失败',
          icon: 'none'
        });
        this.setData({
          isPlaying: false
        });
      });
    }
  },
  
  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset;
    const { knowledge } = this.data;
    const allImages = knowledge.images || [];
    wx.previewImage({
      current: url,
      urls: allImages.length > 0 ? allImages : [url]
    });
  },
  
  // 预览轮播图
  previewCoverImage(e) {
    const { url } = e.currentTarget.dataset;
    const { coverImages } = this.data;
    wx.previewImage({
      current: url,
      urls: coverImages || [url]
    });
  },
  
  // 点赞
  toggleLike() {
    const knowledge = this.data.knowledge;
    if (!knowledge) return;
    
    knowledge.isLiked = !knowledge.isLiked;
    knowledge.likeCount += knowledge.isLiked ? 1 : -1;
    
    this.setData({ knowledge });
    
    // 这里可以调用云函数保存点赞状态
  },
  
  // 加载相关推荐
  loadRelated(id, category) {
    if (!category || category === 'all') return;
    
    wx.cloud.callFunction({
      name: 'getCultureKnowledge',
      data: {
        category: category,
        page: 1,
        pageSize: 3
      },
      success: (res) => {
        if (res.result && res.result.success) {
          // 过滤掉当前文章
          const related = (res.result.data.list || []).filter(item => item.id !== id).slice(0, 3);
          this.setData({ relatedList: related });
        }
      }
    });
  },
  
  // 检查收藏状态
  checkCollected(id) {
    const favorites = wx.getStorageSync('favorites') || [];
    const isCollected = favorites.some(item => item.id === id && item.type === 'culture');
    this.setData({ isCollected });
  },
  
  // 收藏/取消收藏
  toggleCollect() {
    const { knowledge, isCollected, knowledgeId } = this.data;
    if (!knowledge) return;
    
    let favorites = wx.getStorageSync('favorites') || [];
    
    if (isCollected) {
      // 取消收藏
      favorites = favorites.filter(item => !(item.id === knowledgeId && item.type === 'culture'));
      wx.showToast({
        title: '已取消收藏',
        icon: 'success'
      });
    } else {
      // 添加收藏
      favorites.push({
        id: knowledgeId,
        type: 'culture',
        title: knowledge.title,
        cover: knowledge.cover,
        summary: knowledge.summary,
        createTime: new Date().toISOString()
      });
      wx.showToast({
        title: '已收藏',
        icon: 'success'
      });
    }
    
    wx.setStorageSync('favorites', favorites);
    this.setData({ isCollected: !isCollected });
  },
  
  // 查看相关推荐详情
  viewRelated(e) {
    const { id } = e.currentTarget.dataset;
    wx.redirectTo({
      url: `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${id}&category=${this.data.category}`
    });
  },
  
  // 下载/预览官方文件
  downloadFile() {
    const { knowledge } = this.data;
    if (!knowledge || !knowledge.fileUrl) {
      wx.showToast({
        title: '文件不存在',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({ title: '下载中...' });
    
    // 下载文件
    wx.downloadFile({
      url: knowledge.fileUrl,
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200) {
          // 打开文件
          wx.openDocument({
            filePath: res.tempFilePath,
            success: () => {
              console.log('打开文件成功');
            },
            fail: (err) => {
              console.error('打开文件失败:', err);
              wx.showToast({
                title: '无法打开此文件',
                icon: 'none'
              });
            }
          });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('下载失败:', err);
        wx.showToast({
          title: '下载失败',
          icon: 'none'
        });
      }
    });
  },
  
  // 转换 richContent 中的云存储图片路径为临时文件 URL
  convertCloudImagesInRichContent(knowledge) {
    if (!knowledge || !knowledge.richContent) {
      return Promise.resolve();
    }
    
    // 从 richContent 中提取所有云存储图片路径
    const cloudImageRegex = /cloud:\/\/[^"'\s]+/g;
    const matches = knowledge.richContent.match(cloudImageRegex);
    
    if (!matches || matches.length === 0) {
      return Promise.resolve();
    }
    
    // 去重
    const uniquePaths = [...new Set(matches)];
    
    return new Promise((resolve, reject) => {
      wx.cloud.getTempFileURL({
        fileList: uniquePaths,
        success: (res) => {
          // 创建路径映射
          const urlMap = {};
          if (res.fileList && Array.isArray(res.fileList)) {
            res.fileList.forEach(file => {
              if (file.status === 0 && file.tempFileURL) {
                urlMap[file.fileID] = file.tempFileURL;
              }
            });
          }
          
          // 替换 richContent 中的云存储路径
          let newRichContent = knowledge.richContent;
          uniquePaths.forEach(cloudPath => {
            if (urlMap[cloudPath]) {
              // 替换所有出现的云存储路径
              const regex = new RegExp(cloudPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
              newRichContent = newRichContent.replace(regex, urlMap[cloudPath]);
            }
          });
          
          knowledge.richContent = newRichContent;
          resolve();
        },
        fail: (err) => {
          console.error('获取临时文件URL失败:', err);
          // 转换失败时，保持原始路径
          resolve();
        }
      });
    });
  },
  
  // 返回上一页
  navBack() {
    wx.navigateBack();
  },
  
  // 分享
  onShare() {
    wx.showShareMenu({
      withShareTicket: true
    });
  },
  
  // 分享
  onShareAppMessage() {
    const { knowledge } = this.data;
    return {
      title: knowledge ? knowledge.title : '文化知识',
      path: `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${this.data.knowledgeId}&category=${this.data.category}`,
      imageUrl: knowledge ? knowledge.cover : ''
    };
  }
});

