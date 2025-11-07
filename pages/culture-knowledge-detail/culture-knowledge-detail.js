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
    isCollected: false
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
    
    // 调用云函数获取详情
    wx.cloud.callFunction({
      name: 'getCultureKnowledgeDetail',
      data: { id },
      success: (res) => {
        if (res.result && res.result.success) {
          const knowledge = res.result.data;
          this.setData({
            knowledge: knowledge,
            isLoading: false
          });
          // 加载相关推荐
          this.loadRelated(id, knowledge.category);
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

