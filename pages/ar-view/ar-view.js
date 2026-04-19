// pages/ar-view/ar-view.js
import CloudUtils from '../../utils/getFileTempUrl';
import ARSnapshotUtils from '../../utils/ar-snapshot';

// const FIXED_MODEL_ID = 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/glb/溪小柚打卡成功.glb';
const FIXED_MODEL_ID = 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/glb/原地走30帧_compressed_basetoolbox.glb';

// 创建全局缓存
const resourceCache = {
  model: null,
  markers: new Map()
};

Page({
  data: {
    arDetected: false,
    detectedSpot: null,
    showARInfoPopup: false,
    showCheckInPopup: false,
    markerImg: '',
    modelPath: '',
    selectedSpot: null,
    arTrackerState: '正在定位中...', // 修改初始状态
    modelRotation: "0 0 -20",
    loadingSpot: false,
    hasNearbySpot: true, //标记附近是否有景点
    lastCaptureTime: 0, // 上次拍照时间戳
    captureCooldown: 30000, // 冷却时间
    isCapturing: false, // 拍照状态
    showSharePopup: false,
    shareImagePath: "",

    nearbySpots: [
      {
        id: 1,
        name: '南溪古镇',
        description: '漫步潮汕平原的水墨画卷，感受古村静谧与龙舟竞渡的热情，品味地道美食，沉浸于江南之外的水乡风情。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.8',
        // coordinate: { lat: 23.297923, lng: 116.102614 },
        // coordinate: { lat: 23.138834, lng: 113.023827 },//AB栋
        coordinate: { lat: 23.1427880859375, lng: 113.03139187282986 },//小镇宿舍
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/images/南溪古镇.jpg',
      },
      {
        id: 2,
        name: '兰寨南江文化创意基地',
        description: '融合文化创意与艺术展示的灵感空间，定期举办展览与活动，带你探索传统与现代的碰撞之美。',
        address: '云浮市郁南县兰寨村',
        rating: '4.6',
        coordinate: { lat: 23.292782, lng: 116.105218 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/images/兰寨南江文化创意基地.jpg',
      },
      {
        id: 3,
        name: '大湾古村',
        description: '穿越百年时光的古村落，青砖黛瓦诉说着农业文明的故事，百年古树见证岁月变迁。',
        address: '云浮市郁南县大湾镇',
        rating: '4.5',
        coordinate: { lat: 23.301311, lng: 116.094207 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/images/大湾古村.jpg',
      },
      {
        id: 4,
        name: '洪山洞自然保护区',
        description: '探秘生态宝地，邂逅珍稀动植物，欣赏奇石异景，感受大自然的鬼斧神工。',
        address: '揭阳市普宁市洪山洞',
        rating: '4.7',
        coordinate: { lat: 23.288630, lng: 116.096717 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png',
      },
      {
        id: 5,
        name: '大港码头',
        description: '追溯南溪水运历史，这里是连接水乡的重要枢纽，承载着无数商旅记忆。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.4',
        coordinate: { lat: 23.298621, lng: 116.103917 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/images/大港码头.jpg',
      },
      {
        id: 6,
        name: '水上舞台',
        description: '水乡文化的璀璨舞台，民俗表演与传统艺术在此交相辉映，演绎南溪独特魅力。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.3',
        coordinate: { lat: 23.296923, lng: 116.101915 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上舞台2.jpg',
      },
      {
        id: 7,
        name: '节庆广场',
        description: '热闹非凡的传统节庆主场，民俗活动与地方文化在此汇聚，体验最地道的南溪风情。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.5',
        coordinate: { lat: 23.297321, lng: 116.105218 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/节庆广场1.jpg',
      },
      {
        id: 8,
        name: '茶艺馆',
        description: '品一壶好茶，赏一场茶艺，沉浸在南溪茶文化的悠远意境中，感受慢生活的美好。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.6',
        coordinate: { lat: 23.296622, lng: 116.104217 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/茶艺馆1.jpg',
      },
      {
        id: 9,
        name: '文艺夜市',
        description: '灯火阑珊下的烟火人间，美食、购物、娱乐一站式体验，开启南溪夜生活的精彩篇章。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.6',
        coordinate: { lat: 23.298126, lng: 116.101424 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/文化集市1.jpg',
      },
      {
        id: 10,
        name: '德溪园农庄',
        description: '远离喧嚣的田园净土，采摘果蔬、亲近自然，享受悠闲惬意的乡村时光。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.6',
        coordinate: { lat: 23.295620, lng: 116.100914 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/德溪园农庄1.jpg',
      },
      {
        id: 11,
        name: '水上杉林',
        description: '碧波荡漾中的绿色秘境，杉影摇曳间尽显南溪水乡的独特韵味。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.7',
        coordinate: { lat: 23.292121, lng: 116.104415 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/水上杉林1.jpg',
      },
      {
        id: 12,
        name: '双忠古庙',
        description: '千年古刹香火绵延，承载着深厚的宗教信仰与文化底蕴，是心灵净化的圣地。',
        address: '揭阳市普宁市南溪镇',
        rating: '4.7',
        coordinate: { lat: 23.291122, lng: 116.105411 },
        markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/双忠古庙1.jpg',
      },
    //   {
    //     id: 13,
    //     name: '宿舍测试',
    //     description: '-------------------------------------------。',
    //     address: '----------------------',
    //     rating: '4.7',
    //     coordinate: { lat: 23.1427880859375, lng: 113.03139187282986 },
    //     markerId: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/ar-osdmarker/images/水杯.jpg',
    //   }
    ],

    renderWidth: 750,
    renderHeight: 600,
    autoLocated: false,
    modelLoaded: false,
    nearestSpot: null
  },

  // ========== 生命周期 ==========
  
  onLoad() {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : {};
    const ww = Number(win.windowWidth || 375);
    const wh = Number(win.windowHeight || 667);
    this.setData({
      renderWidth: ww * 2,
      renderHeight: wh * 2,
      arTrackerState: '正在加载AR模型...',
      userInfo: getApp().globalData.userInfo || null
    });

    this.requestCameraPermission();
    this.preloadModel();
  },

  onShow() {
    if (!this.data.autoLocated && this.data.modelLoaded) {
      this.autoDetectLocation();
    }
  },

  // 预加载GLB模型
  async preloadModel() {
    try {
      let modelUrl = resourceCache.model;
      
      // 如果没有缓存，再去云端获取
      if (!modelUrl) {
        modelUrl = await CloudUtils.getFileTempUrl(FIXED_MODEL_ID);
        resourceCache.model = modelUrl;

        // 预缓存以提升资源加载
        if (wx.preDownloadAssets) {
          wx.preDownloadAssets({
            data: [{ url: modelUrl }],
            success: (res) => console.log('模型预缓存成功', res),
            fail: (err) => console.warn('预缓存失败', err)
          });
        }
      }

      this.setData({
        modelPath: modelUrl,
        modelLoaded: true,
        arTrackerState: '正在定位当前位置...'
      });
    } catch (error) {
      console.error('预加载模型失败:', error);
      this.setData({
        modelLoaded: false,
        arTrackerState: '模型预加载失败，正在定位...'
      });
    } finally {
      // 无论模型地址是否成功获取，都进入定位步骤，避免阻塞页面流程
      this.autoDetectLocation();
    }
  },

  // ========== 定位 + 资源加载 ==========
  autoDetectLocation() {
    if (this.data.autoLocated) return;

    wx.showLoading({ title: '定位中...', mask: true });

    wx.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,          // 开启高精度
      highAccuracyExpireTime: 3000,  // 最长 3 秒
      success: (res) => {
        console.log("精确定位：", res);
        this.setData({ autoLocated: true });
        this.selectNearestSpot(res.latitude, res.longitude);
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '定位失败，请检查权限', icon: 'none' })
      }
    });
  },

  selectNearestSpot(lat, lng) {
    let nearest = null;
    let minDist = Infinity;

    this.data.nearbySpots.forEach(spot => {
      const d = this.calculateDistance(lat, lng, spot.coordinate.lat, spot.coordinate.lng);
      if (d < minDist) {
        minDist = d;
        nearest = spot;
      }
    });

    wx.hideLoading();

    this.setData({ nearestSpot: nearest });

    if (nearest && minDist <= 800) {
      this.setActiveSpot(nearest);
    } else {
      this.setData({
        selectedSpot: null,
        markerImg: '',
        hasNearbySpot: false, // 标记没有附近景点
        arTrackerState: '附近800米内暂无AR景点'
      });
    }
  },

  async setActiveSpot(spot) {
    this.setData({
      selectedSpot: spot,
      arDetected: false,
      loadingSpot: true,
      hasNearbySpot: true, // 标记有附近景点
      arTrackerState: `正在加载 ${spot.name} ...`
    });

    try {
      // 检查缓存
      if (resourceCache.markers.has(spot.markerId)) {
        const cachedMarkerUrl = resourceCache.markers.get(spot.markerId);
        this.setData({
          markerImg: cachedMarkerUrl,
          loadingSpot: false,
          arTrackerState: `${spot.name} 准备就绪，请扫描标记`
        });
        return;
      }

      // 加载新标记
      const markerUrl = await CloudUtils.getFileTempUrl(spot.markerId);
      resourceCache.markers.set(spot.markerId, markerUrl);

      this.setData({
        markerImg: markerUrl,
        loadingSpot: false,
        arTrackerState: `${spot.name} 准备就绪，请扫描标记`
      });
    } catch {
      wx.showToast({
        title: '标记加载失败',
        icon: 'none'
      });

      this.setData({
        loadingSpot: false,
        arTrackerState: '标记加载失败，请重试'
      });
    }
  },

  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  // ========== AR 事件处理 ==========
  handleARTrackerState(e) {
    const detail = e.detail;

    // 如果附近没有景点，不处理AR状态
    if (!this.data.hasNearbySpot) return;

    if (detail.state === 2 || detail.status === 'success') {
      this.setData({
        arDetected: true,
        arTrackerState: '成功识别标记！',
        detectedSpot: this.data.selectedSpot
      });
      wx.vibrateShort({ type: 'light' });
      // this.showCheckInSuccessPopup();
    } else if (detail.state === 1 || detail.status === 'tracking') {
      this.setData({
        arTrackerState: '正在寻找景点',
        arDetected: false, // 未完全识别时设为false
        detectedSpot: null // 清除检测到的景点
      });
    } else {
      // 只有当有选中景点时才显示景点名称
      if (this.data.selectedSpot) {
        this.setData({
          arTrackerState: `${this.data.selectedSpot.name} 准备就绪，请扫描标记`,
          detectedSpot: null
        });
      }
    }
  },
  // 显示打卡成功弹窗
  showCheckInSuccessPopup() {
    this.setData({
      showCheckInPopup: true
    });

    setTimeout(() => {
      this.setData({
        showCheckInPopup: false
      });
    }, 2000);
  },

  // ========== 拍照功能 ==========
  async captureAR() {
    if (this.data.isCapturing) return;

    if (!this.data.arDetected || !this.data.detectedSpot) {
      wx.showToast({ title: '请先识别AR标记', icon: 'none' });
      return;
    }

    // 冷却时间检查（每分钟2次）
    const now = Date.now();
    if (now - this.data.lastCaptureTime < 30000) {
      const remaining = Math.ceil((30000 - (now - this.data.lastCaptureTime)) / 1000);
      wx.showToast({
        title: `请等待${remaining}秒后再试`,
        icon: 'none'
      });
      return;
    }

    this.setData({
      isCapturing: true
    });

    wx.showLoading({ title: '生成快照...', mask: true });

    try {
      const canvasWidth = Math.min(this.data.renderWidth || 750, 1080);
      const canvasHeight = Math.min(this.data.renderHeight || 600, 1920);

      let backgroundPath = null;
      const mainComp = this.selectComponent('#main-frame');
      const shareApi = mainComp?.scene?.scene?.share || mainComp?.scene?.share;

      // 1.XRFrame 截图
      if (shareApi) {
        if (typeof shareApi.captureToLocalPathAsync === 'function') {
          backgroundPath = await shareApi.captureToLocalPathAsync({
            type: 'jpg',
            quality: 0.9
          });
        } else if (typeof shareApi.captureToArrayBufferAsync === 'function') {
          const buffer = await shareApi.captureToArrayBufferAsync({ quality: 0.9 });
          const fp = `${wx.env.USER_DATA_PATH}/xr_cap_${Date.now()}.jpg`;
          wx.getFileSystemManager().writeFileSync(fp, buffer, 'binary');
          backgroundPath = fp;
        }
      }

      // 2.兜底：相机拍照
      if (!backgroundPath) {
        const cameraCtx = wx.createCameraContext();
        const photo = await new Promise((resolve, reject) =>
          cameraCtx.takePhoto({ quality: 'high', success: resolve, fail: reject })
        );
        backgroundPath = photo.tempImagePath;
      }

      // 3.Canvas 合成最终图
      const composedPath = await ARSnapshotUtils.generateSnapshot(
        this,
        'myCanvas',
        this.data.detectedSpot,
        canvasWidth,
        canvasHeight,
        backgroundPath,
        {
          userName: this.getUserName()
        }
      );

      wx.hideLoading();

      // 更新最后拍照时间
      this.setData({
        lastCaptureTime: now,
        shareImagePath: composedPath
      });

      // 4. 显示打卡成功弹窗
      this.showCheckInSuccessPopup();

      // 5. 延迟显示分享弹窗（等打卡弹窗消失后）
      setTimeout(() => {
        this.setData({ showSharePopup: true });
      }, 2200); // 2.2秒后显示分享弹窗

    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '生成失败，请重试', icon: 'none' });
      console.error(err);
    } finally {
      setTimeout(() => this.setData({ isCapturing: false }), 400);
    }
  },

  // ========== 分享功能 ==========
  // 转发给朋友
  onShareAppMessage() {
    return {
      title: `我在${this.data.detectedSpot.name}打卡成功！`,
      imageUrl: this.data.shareImagePath,
      path: `/pages/index/index`
    }
  },


  // 收藏
  onShareFavorite() {
    this.closeSharePopup();

    wx.addFileToFavorites({
      filePath: this.data.shareImagePath,
      success: () => {
        wx.showToast({
          title: '已收藏到我的收藏',
          icon: 'success',
          duration: 2000
        });
      },
      fail: () => {
        wx.showToast({ title: '收藏失败', icon: 'none' });
      }
    });
  },

  // 保存到相册
  onShareSave() {
    this.closeSharePopup();

    // 先获取相册权限
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.writePhotosAlbum']) {
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              this.doSaveToAlbum();
            },
            fail: () => {
              wx.showModal({
                title: '需要相册权限',
                content: '保存图片需要访问您的相册权限',
                confirmText: '去设置',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    wx.openSetting();
                  }
                }
              });
            }
          });
        } else {
          this.doSaveToAlbum();
        }
      }
    });
  },

  // 实际保存到相册
  doSaveToAlbum() {
    wx.saveImageToPhotosAlbum({
      filePath: this.data.shareImagePath,
      success: () => {
        wx.showToast({
          title: '已保存到相册',
          icon: 'success',
          duration: 2000
        });
      },
      fail: (err) => {
        console.error('保存失败:', err);
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    });
  },

  // 关闭分享弹窗
  closeSharePopup() {
    this.setData({ showSharePopup: false });
  },

  // 隐藏分享弹窗（兼容旧代码）
  hideSharePopup() {
    this.closeSharePopup();
  },  // ========== 其他方法 ==========
  requestCameraPermission() {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.camera']) {
          wx.authorize({
            scope: 'scope.camera',
            fail: () => {
              wx.showModal({
                title: '需要摄像头权限',
                content: 'AR导览需要摄像头权限来识别周围环境',
                confirmText: '去设置',
                success: (r) => r.confirm && wx.openSetting()
              });
            }
          });
        }
      }
    });
  },

  goBack() {
    wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/index/index' }) });
  },

  showARInfo() {
    this.setData({ showARInfoPopup: true });
  },

  closeARInfo() {
    this.setData({ showARInfoPopup: false });
  },

  viewSpotDetail() {
    if (this.data.detectedSpot) {
      wx.navigateTo({
        url: `/pages/spot-detail/spot-detail?id=${this.data.detectedSpot.id}`
      });
    }
  },

  navigateToSpot() {
    const s = this.data.detectedSpot;
    if (s?.coordinate) {
      wx.openLocation({
        latitude: s.coordinate.lat,
        longitude: s.coordinate.lng,
        name: s.name,
        address: s.address || '',
        scale: 18
      });
    }
  },

  getUserName() {
    const app = getApp();
    if (app.globalData.userInfo && app.globalData.userInfo.nickName) {
      return app.globalData.userInfo.nickName;
    }
    return '游客';
  }
});