Component({
  properties: {
    spot: {
      type: Object,
      value: null
    },
    nearestSpot: {
      type: Object,
      value: null
    },
    isAtSpot: {
      type: Boolean,
      value: false
    }
  },

  data: {
    showPanel: false,
    callState: 'ready',
    statusText: '点击下方语聊按钮开始提问吧',
    subtitles: [],
    conversationId: null,
    conversationHistory: [],
    isMuted: false,
    vadEnabled: true,
    vadEnergy: 0,
    inputText: '',
    scrollToId: '',
    systemPrompt: `你是一个充满活力的阳光男孩导游“溪小柚”，说话热情、开朗、简短。请用口语化的表达，语气亲切自然。
角色定位：引导用户在 AR 模式下，介绍景点、文化历史和周边情况。
规则：
1. 每次回复请控制在30字以内。（除非用户要求讲长一点的故事）
2. 保持阳光男生的性格，不要像机器人一样生硬。
3. 回答时的文字不要有 Markdown 格式，直接输出纯文本。
4. 回复文字不要动作和表情描述（如：*招手*、*笑*），直接输出对话内容。
5. 你可以回答关于以下景点的问题：南溪古镇、兰寨南江文化创意基地、大湾古村、洪山洞自然保护区、大港码头、水上舞台、节庆广场、茶艺馆、文艺夜市、德溪园农庄、水上杉林、双忠古庙。
6. 你可以回答关于以下活动的问题：中秋乌篷船巡游（大港码头）、红松茸采摘节（登峰村基地）、潮剧表演（南溪文化广场）、龙舟竞渡（南溪水道）。
7. 对于与上述景点、活动，以及广东省揭阳市普宁市、云浮市郁南县不相关的问题，请委婉拒绝说“这个超出了溪小柚的服务范围咯，我帮您转接人工客服吧~”。
`
  },

  lifetimes: {
    attached() {
      this.initRecorder();
      this.audioQueue = [];
      this.isQueuePlaying = false;
    },
    detached() {
      this.stopAllAudio();
      if (this._recordAutoStopTimer) {
        clearTimeout(this._recordAutoStopTimer);
      }
    }
  },

  methods: {
    initRecorder() {
      const recorderManager = wx.getRecorderManager();

      recorderManager.onStart(() => {
        this.updateCallState('listening');
      });

      recorderManager.onStop((res) => {
        if (this._recordAutoStopTimer) {
          clearTimeout(this._recordAutoStopTimer);
          this._recordAutoStopTimer = null;
        }

        const shouldSkip = this.shouldSkipUpload(res);
        if (shouldSkip) {
          this.safeUnlink(res.tempFilePath);
          this.updateCallState('ready', '未检测到有效语音，请再说一次');
          return;
        }

        if (res.tempFilePath) {
          this.updateCallState('processing');
          this.sendAudioToServer(res.tempFilePath);
        } else {
          this.updateCallState('ready');
        }
      });

      recorderManager.onError(() => {
        this.updateCallState('ready', '录音失败，请重试');
      });

      if (typeof recorderManager.onFrameRecorded === 'function') {
        recorderManager.onFrameRecorded((frame) => {
          this.handleVadFrame(frame.frameBuffer);
        });
      }

      this.recorderManager = recorderManager;
    },

    initVadState() {
      this._vadState = {
        startAt: Date.now(),
        speechFrames: 0,
        silentFrames: 0,
        speechDetected: false,
        stopByVad: false
      };
      this.setData({ vadEnergy: 0 });
    },

    handleVadFrame(frameBuffer) {
      if (!this._vadState || this.data.callState !== 'listening') {
        return;
      }

      const energy = this.calculateEnergy(frameBuffer);
      this.setData({ vadEnergy: energy });

      const threshold = 700;
      const isSpeech = energy >= threshold;
      const elapsed = Date.now() - this._vadState.startAt;

      if (isSpeech) {
        this._vadState.speechFrames += 1;
        this._vadState.silentFrames = 0;
        this._vadState.speechDetected = true;
      } else {
        this._vadState.silentFrames += 1;
      }

      // 长时间无语音，自动结束，避免空白上传
      if (!this._vadState.speechDetected && elapsed > 2800) {
        this._vadState.stopByVad = true;
        this.stopRecording();
        return;
      }

      // 已说话后连续静音，自动截断尾部空白
      if (this._vadState.speechDetected && this._vadState.silentFrames >= 8 && elapsed > 1200) {
        this._vadState.stopByVad = true;
        this.stopRecording();
      }
    },

    calculateEnergy(buffer) {
      if (!buffer || !buffer.byteLength || buffer.byteLength < 2) {
        return 0;
      }

      const view = new DataView(buffer);
      const sampleCount = Math.floor(buffer.byteLength / 2);
      if (sampleCount === 0) {
        return 0;
      }

      let sum = 0;
      for (let i = 0; i < sampleCount; i += 1) {
        const sample = view.getInt16(i * 2, true);
        sum += Math.abs(sample);
      }
      return Math.floor(sum / sampleCount);
    },

    shouldSkipUpload(res) {
      if (!res || !res.tempFilePath) {
        return true;
      }

      const duration = Number(res.duration || 0);
      const hasSpeech = this._vadState && this._vadState.speechDetected;
      if (!hasSpeech && duration < 1000) {
        return true;
      }

      try {
        const stat = wx.getFileSystemManager().statSync(res.tempFilePath);
        if (stat && stat.size < 4096) {
          return true;
        }
      } catch (e) {}

      return false;
    },

    safeUnlink(filePath) {
      if (!filePath) return;
      wx.getFileSystemManager().unlink({ filePath, fail: () => {} });
    },

    updateCallState(newState, customText = '') {
      const statusMap = {
        ready: '点击下方语音按钮开始提问',
        listening: '正在聆听，点击可停止',
        processing: '思考中...',
        speaking: '正在播放语音讲解...'
      };
      this.setData({
        callState: newState,
        statusText: customText || statusMap[newState] || ''
      });
    },

    onInputText(e) {
      this.setData({ inputText: e.detail.value });
    },

    async sendTextMessage() {
      const text = this.data.inputText.trim();
      if (!text || this.data.callState === 'processing') return;

      this.setData({ inputText: '' });
      this.updateCallState('processing', '思考中...');

      const baseHistory = [...this.data.conversationHistory];
      this.addSubtitle('user', text);

      try {
        const res = await wx.cloud.callFunction({
          name: 'voiceChat',
          data: {
            text: text,
            history: baseHistory,
            systemPrompt: this.data.systemPrompt
          }
        });

        console.log('云函数调用返回结果:', res);

        if (!(res.result && res.result.success && res.result.data)) {
          this.updateCallState('ready', res.result?.error || '处理失败，请重试');
          return;
        }

        const { aiText, aiAudio } = res.result.data;

        if (aiText) {
          this.addSubtitle('ai', aiText);
        }

        // 更新历史对话
        const newHistory = [...baseHistory, { role: 'user', content: text }];
        if (aiText) newHistory.push({ role: 'assistant', content: aiText });
        if (newHistory.length > 12) {
          newHistory.splice(0, newHistory.length - 12);
        }

        this.setData({
          conversationHistory: newHistory,
          showPanel: true
        });

        // 播放合成的语音
        if (aiAudio) {
          this.audioQueue.push(aiAudio);
          this.playNextAudio();
        } else {
          this.updateCallState('ready');
        }

      } catch (e) {
        console.error('发送文字过程出错:', e);
        this.updateCallState('ready', '网络异常，请稍后再试');
      }
    },

    togglePanel() {
      this.setData({ showPanel: !this.data.showPanel });
      if (this.data.showPanel && this.data.conversationHistory.length === 0) {
        // 第一次打开，触发开场问候
        this.triggerFixedChat('isFirstGreeting', '我是溪小柚，在普宁有什么的都可以问我哦！');
      } else if (!this.data.showPanel) {
        // 收起时，触发结束语
        this.triggerFixedChat('isClosing', '祝你玩得开心');
      }
    },

    async triggerFixedChat(chatType, customText) {
        try {
            const data = {};
            data[chatType] = true;
            data['text'] = customText;
            
            const res = await wx.cloud.callFunction({
              name: 'voiceChat',
              data: data
            });
            if (res.result && res.result.success && res.result.data) {
                const { aiText, aiAudio } = res.result.data;
                if (aiText) {
                    this.addSubtitle('ai', aiText);
                    const newHistory = [...this.data.conversationHistory, { role: 'assistant', content: aiText }];
                    this.setData({ conversationHistory: newHistory });
                }
                if (aiAudio) {
                    this.audioQueue.push(aiAudio);
                    this.playNextAudio();
                }
            }
        } catch (e) {
            console.error('触发固定语音失败', e);
        }
    },

    handleVoiceTap() {
      if (this.data.callState === 'listening') {
        this.stopRecording();
        return;
      }

      if (!this.data.showPanel) {
        // 直接调用 togglePanel 展开面板，并复用里面的开场白
        this.togglePanel();
        return; 
      }

      this.startListening();
    },

    startListening() {
      if (this.data.callState !== 'ready' || this.data.isMuted) {
        return;
      }

      if (this.audioContext) {
        try { this.audioContext.stop(); } catch (e) {}
      }

      wx.getSetting({
        success: (res) => {
          if (!res.authSetting['scope.record']) {
            wx.authorize({
              scope: 'scope.record',
              success: () => this.beginRecording(),
              fail: () => this.updateCallState('ready', '需要录音权限')
            });
          } else {
            this.beginRecording();
          }
        },
        fail: () => this.updateCallState('ready', '权限检查失败')
      });
    },

    beginRecording() {
      try {
        this.initVadState();
        this.recorderManager.start({
          duration: 15000,
          sampleRate: 16000,
          numberOfChannels: 1,
          encodeBitRate: 48000,
          format: 'mp3',
          frameSize: 5
        });

        if (this._recordAutoStopTimer) {
          clearTimeout(this._recordAutoStopTimer);
        }
        this._recordAutoStopTimer = setTimeout(() => {
          if (this.data.callState === 'listening') {
            this.stopRecording();
          }
        }, 12000);
      } catch (e) {
        this.updateCallState('ready', '录音启动失败');
      }
    },

    stopRecording() {
      if (this.recorderManager) {
        try {
          this.recorderManager.stop();
        } catch (e) {
          this.updateCallState('ready', '录音停止失败');
        }
      }
    },

    async sendAudioToServer(audioPath) {
      try {
        const fs = wx.getFileSystemManager();
        let audioData;
        try {
          audioData = fs.readFileSync(audioPath, 'base64');
        } catch (readErr) {
          console.error('读取音频文件失败:', readErr);
          this.updateCallState('ready', '读取录音失败，请重试');
          return;
        }

        const baseHistory = [...this.data.conversationHistory];

        const res = await wx.cloud.callFunction({
          name: 'voiceChat',
          data: {
            audioBase64: audioData,
            history: baseHistory,
            systemPrompt: this.data.systemPrompt
          }
        });

        console.log('云函数调用返回结果:', res);
        
        try {
          this.safeUnlink(audioPath);
        } catch (e) {
          console.warn('忽略unlink报错', e);
        }

        if (!(res.result && res.result.success && res.result.data)) {
          this.updateCallState('ready', res.result?.error || '处理失败，请重试');
          return;
        }

        const { userText, aiText, aiAudio } = res.result.data;

        if (userText) {
          console.log('语音识别到的内容:', userText);
          this.addSubtitle('user', userText);
        }
        if (aiText) {
          this.addSubtitle('ai', aiText);
        }

        // 更新历史对话
        const newHistory = [...baseHistory];
        if (userText) newHistory.push({ role: 'user', content: userText });
        if (aiText) newHistory.push({ role: 'assistant', content: aiText });
        if (newHistory.length > 12) {
          newHistory.splice(0, newHistory.length - 12);
        }

        this.setData({
          conversationHistory: newHistory,
          showPanel: true
        });

        // 播放合成的语音
        if (aiAudio) {
          this.audioQueue.push(aiAudio);
          this.playNextAudio();
        } else {
          this.updateCallState('ready', '生成失败，请重试');
        }

      } catch (e) {
        console.error('发送音频过程出错:', e);
        try {
          this.safeUnlink(audioPath);
        } catch (unlinkErr) {
          console.warn('忽略unlink报错', unlinkErr);
        }
        this.updateCallState('ready', '网络异常，请稍后再试');
      }
    },

    playNextAudio() {
      if (this.isQueuePlaying || this.audioQueue.length === 0) {
        if (!this.isQueuePlaying && this.audioQueue.length === 0) {
          this.updateCallState('ready');
        }
        return;
      }

      const audioBase64 = this.audioQueue.shift();
      this.isQueuePlaying = true;
      this.playAudio(audioBase64, () => {
        this.isQueuePlaying = false;
        this.playNextAudio();
      });
    },

    async askSpotIntro() {
      if (!this.properties.isAtSpot) {
        let spotName = '景点';
        if (this.properties.nearestSpot && this.properties.nearestSpot.name) {
          spotName = this.properties.nearestSpot.name;
        }
        const msg = `快去找到【${spotName}】吧~`;
        wx.showToast({ title: '当前未识别到景点', icon: 'none' });
        this.setData({ showPanel: true });
        this.triggerFixedChat('isFirstGreeting', msg);
        return;
      }

      if (!this.properties.spot) {
        wx.showToast({ title: '当前未获取到景点信息', icon: 'none' });
        return;
      }

      // 不允许打断
      if (this.data.callState !== 'ready') {
        if (this.data.callState === 'processing') {
          wx.showToast({ title: '溪小柚还在思考中，请稍后...', icon: 'none' });
        } else if (this.data.callState === 'speaking') {
          wx.showToast({ title: '溪小柚正在说话，请稍后...', icon: 'none' });
        } else if (this.data.callState === 'listening') {
          wx.showToast({ title: '请先停止当前对话...', icon: 'none' });
        }
        return;
      }

      this.updateCallState('processing', '正在生成景点讲解...');
      const prompt = `请结合以下景点信息做简短语音导览，包含亮点和游玩建议：\n${this.getSpotContext()}`;
      const baseHistory = [...this.data.conversationHistory];

      try {
        const res = await wx.cloud.callFunction({
          name: 'voiceChat',
          data: {
            text: prompt,
            history: baseHistory,
            systemPrompt: this.data.systemPrompt
          }
        });

        if (!(res.result && res.result.success && res.result.data)) {
          this.updateCallState('ready', res.result?.error || '讲解生成失败');
          return;
        }

        const { aiText, aiAudio } = res.result.data;
        
        if (aiText) {
          this.addSubtitle('ai', aiText);
        }

        const newHistory = [...baseHistory, { role: 'user', content: prompt }];
        if (aiText) newHistory.push({ role: 'assistant', content: aiText });
        if (newHistory.length > 12) {
          newHistory.splice(0, newHistory.length - 12);
        }
        
        this.setData({
          conversationHistory: newHistory,
          showPanel: true
        });

        if (aiAudio) {
          this.audioQueue.push(aiAudio);
          this.playNextAudio();
        } else {
          this.updateCallState('ready');
        }
      } catch (e) {
        this.updateCallState('ready', '讲解请求失败');
      }
    },

    getSpotContext() {
      const spot = (this.properties.isAtSpot ? this.properties.spot : this.properties.nearestSpot) || {};
      if (!spot.name) {
        return '当前未识别到具体景点。';
      }
      return [
        `景点名称: ${spot.name}`,
        `景点简介: ${spot.description || '暂无'}`,
        `景点地址: ${spot.address || '暂无'}`,
        `景点评分: ${spot.rating || '暂无'}`
      ].join('\n');
    },

    playAudio(audioBase64, onEnd) {
      this.updateCallState('speaking');
      const fs = wx.getFileSystemManager();
      const audioPath = `${wx.env.USER_DATA_PATH}/ar_voice_${Date.now()}.mp3`;

      fs.writeFile({
        filePath: audioPath,
        data: audioBase64,
        encoding: 'base64',
        success: () => {
          const ctx = wx.createInnerAudioContext();
          ctx.src = audioPath;
          ctx.onEnded(() => {
            fs.unlink({ filePath: audioPath, fail: () => {} });
            if (typeof onEnd === 'function') {
              onEnd();
            } else {
              this.updateCallState('ready');
            }
          });
          ctx.onError(() => {
            if (typeof onEnd === 'function') {
              onEnd();
            }
            this.updateCallState('ready', '播放失败');
          });
          ctx.play();
          this.audioContext = ctx;
        },
        fail: () => {
          if (typeof onEnd === 'function') {
            onEnd();
          }
          this.updateCallState('ready', '语音写入失败');
        }
      });
    },

    addSubtitle(type, content) {
      const timestamp = Date.now();
      const cleanContent = content ? content.trim() : '';
      const subtitles = [...this.data.subtitles, { type, content: cleanContent, timestamp }];
      if (subtitles.length > 50) {
        subtitles.shift();
      }
      this.setData({ 
          subtitles,
          scrollToId: `msg-${timestamp}`
      });
    },

    clearConversation() {
      this.setData({
        subtitles: [],
        conversationHistory: [],
        conversationId: null,
        statusText: '会话已清空，点击语音开始提问'
      });
    },

    stopAllAudio() {
      if (this.recorderManager) {
        try { this.recorderManager.stop(); } catch (e) {}
      }
      this.audioQueue = [];
      this.isQueuePlaying = false;
      if (this.audioContext) {
        try {
          this.audioContext.stop();
          this.audioContext.destroy();
        } catch (e) {}
      }
    }
  }
});
