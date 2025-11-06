// pages/culture-knowledge-detail/culture-knowledge-detail.js
// 页面名称：文化知识详情
// 页面定位：展示文化知识的详细内容，支持图文+音频

Page({
  data: {
    // 知识ID和专栏
    knowledgeId: '',
    column: '',
    
    // 知识详情
    knowledge: null,
    isLoading: true,
    
    // 音频播放
    audioContext: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0
  },
  
  onLoad(options) {
    const { id, column } = options;
    this.setData({
      knowledgeId: id,
      column: column || 'chaoshan'
    });
    this.loadDetail(id);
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
    
    // 调用云函数获取详情
    wx.cloud.callFunction({
      name: 'getCultureKnowledgeDetail',
      data: { id },
      success: (res) => {
        if (res.result && res.result.success) {
          this.setData({
            knowledge: res.result.data,
            isLoading: false
          });
        } else {
          this.loadLocalDetail(id);
        }
      },
      fail: (err) => {
        console.error('加载详情失败:', err);
        this.loadLocalDetail(id);
      }
    });
  },
  
  // 加载本地详情（降级方案）
  loadLocalDetail(id) {
    // 这里可以根据ID返回对应的本地数据
    // 为了简化，直接使用模拟数据
    const knowledge = {
      id: id,
      title: '潮汕文化的起源与发展',
      cover: 'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=潮汕文化',
      content: '潮汕文化源远流长，可以追溯到新石器时代。潮汕地区位于广东省东部，包括汕头、潮州、揭阳等地。这里的人们创造了独特的潮汕文化，包括潮汕话、潮汕菜、潮剧、英歌舞等丰富的文化形式。\n\n潮汕文化具有深厚的历史底蕴和独特的文化特色。在语言方面，潮汕话是汉语的一个分支，有着独特的语音和词汇。在饮食方面，潮汕菜以其精细的制作工艺和独特的口味而闻名。在艺术方面，潮剧是潮汕地区的重要戏曲形式，英歌舞则是潮汕地区最具代表性的传统舞蹈。\n\n如今，潮汕文化不仅在潮汕地区传承发展，也在世界各地传播，成为中华文化的重要组成部分。',
      images: [
        'https://via.placeholder.com/710x400/DC143C/FFFFFF?text=潮汕建筑',
        'https://via.placeholder.com/710x400/FF6347/FFFFFF?text=潮汕民俗'
      ],
      audioUrl: '',
      audioDuration: 0,
      readCount: 1234,
      likeCount: 89,
      publishDate: '2025-01-15',
      tags: ['历史', '文化', '传承']
    };
    
    this.setData({
      knowledge: knowledge,
      isLoading: false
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
    wx.previewImage({
      current: url,
      urls: knowledge.images || []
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
  
  // 分享
  onShareAppMessage() {
    const { knowledge } = this.data;
    return {
      title: knowledge ? knowledge.title : '文化知识',
      path: `/pages/culture-knowledge-detail/culture-knowledge-detail?id=${this.data.knowledgeId}&column=${this.data.column}`,
      imageUrl: knowledge ? knowledge.cover : ''
    };
  }
});

