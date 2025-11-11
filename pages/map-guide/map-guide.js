// pages/map-guide/map-guide.js
Page({
  data: {
    // 地图中心点 - 普宁南溪镇
    latitude: 23.298,
    longitude: 116.093,
    scale: 13, // 地图缩放级别，调整以显示所有景点
    
    // 景点和活动标注列表 - 坐标错落分布，文字标注始终显示
    markers: [
      // 景点
      // 南溪古镇 - 中心偏东北
      { 
        id: 1, 
        type: 'spot',
        latitude: 23.3008, 
        longitude: 116.0962, 
        callout: { 
          content: '南溪古镇', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 兰寨南江文化创意基地 - 东南方向
      { 
        id: 2, 
        type: 'spot',
        latitude: 23.2956, 
        longitude: 116.0988, 
        callout: { 
          content: '兰寨南江文化创意基地', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 大湾古村 - 西北方向
      { 
        id: 3, 
        type: 'spot',
        latitude: 23.3042, 
        longitude: 116.0878, 
        callout: { 
          content: '大湾古村', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 洪山洞自然保护区 - 西南方向
      { 
        id: 4, 
        type: 'spot',
        latitude: 23.2915, 
        longitude: 116.0903, 
        callout: { 
          content: '洪山洞自然保护区', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 活动
      // 红松茸采摘节 - 东北方向，错落分布
      { 
        id: 5, 
        type: 'activity',
        latitude: 23.3031, 
        longitude: 116.0938, 
        callout: { 
          content: '红松茸采摘节', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 中秋乌篷船巡游 - 东方向，错落分布
      { 
        id: 6, 
        type: 'activity',
        latitude: 23.2987, 
        longitude: 116.1012, 
        callout: { 
          content: '中秋乌篷船巡游', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 潮剧表演 - 中心偏南，错落分布
      { 
        id: 7, 
        type: 'activity',
        latitude: 23.2963, 
        longitude: 116.0925, 
        callout: { 
          content: '潮剧表演', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      },
      // 龙舟竞渡 - 西南方向，错落分布
      { 
        id: 8, 
        type: 'activity',
        latitude: 23.2928, 
        longitude: 116.0865, 
        callout: { 
          content: '龙舟竞渡', 
          color: '#333333', 
          fontSize: 12, 
          borderRadius: 4, 
          bgColor: '#FFFFFF', 
          padding: 6, 
          display: 'ALWAYS',
          textAlign: 'center'
        } 
      }
    ],
    
    // 当前选中的景点
    selectedMarker: null
  },

  onLoad() {
    // 页面加载时，获取用户位置（可选）
    this.getUserLocation();
    // 延迟设置地图视野，确保所有景点都在视野内
    setTimeout(() => {
      this.adjustMapView();
    }, 500);
  },
  
  // 调整地图视野，确保所有景点都在视野内
  adjustMapView() {
    const mapCtx = wx.createMapContext('map-guide', this);
    const markers = this.data.markers;
    
    // 计算所有景点的边界
    let minLat = markers[0].latitude;
    let maxLat = markers[0].latitude;
    let minLng = markers[0].longitude;
    let maxLng = markers[0].longitude;
    
    markers.forEach(marker => {
      if (marker.latitude < minLat) minLat = marker.latitude;
      if (marker.latitude > maxLat) maxLat = marker.latitude;
      if (marker.longitude < minLng) minLng = marker.longitude;
      if (marker.longitude > maxLng) maxLng = marker.longitude;
    });
    
    // 添加一些边距
    const latPadding = (maxLat - minLat) * 0.2;
    const lngPadding = (maxLng - minLng) * 0.2;
    
    // 使用 includePoints 确保所有景点都在视野内
    mapCtx.includePoints({
      points: markers.map(m => ({
        latitude: m.latitude,
        longitude: m.longitude
      })),
      padding: [50, 50, 50, 50] // 上下左右边距
    });
  },

  // 获取用户位置
  getUserLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        // 可以保存用户位置，用于计算距离等
        console.log('用户位置:', res.latitude, res.longitude);
      },
      fail: (err) => {
        console.log('获取位置失败:', err);
        // 失败也不影响使用，使用默认中心点
      }
    });
  },

  // 地图标记点击事件
  onMarkerTap(e) {
    const markerId = e.detail.markerId;
    const marker = this.data.markers.find(m => m.id === markerId);
    if (marker) {
      this.setData({
        selectedMarker: marker
      });
      
      let link = '';
      // 根据类型跳转到对应详情页
      if (marker.type === 'spot') {
        // 景点跳转
        const spotLinks = {
          1: '/pages/spot-detail/spot-detail?id=1', // 南溪古镇
          2: '/pages/spot-detail/spot-detail?id=2', // 兰寨南江文化创意基地
          3: '/pages/spot-detail/spot-detail?id=3', // 大湾古村
          4: '/pages/spot-detail/spot-detail?id=4'  // 洪山洞自然保护区
        };
        link = spotLinks[markerId];
      } else if (marker.type === 'activity') {
        // 活动跳转
        const activityLinks = {
          5: '/pages/activity-detail/activity-detail?id=2', // 红松茸采摘节
          6: '/pages/activity-detail/activity-detail?id=1', // 中秋乌篷船巡游
          7: '/pages/activity-detail/activity-detail?id=3', // 潮剧表演
          8: '/pages/activity-detail/activity-detail?id=4'  // 龙舟竞渡
        };
        link = activityLinks[markerId];
      }
      
      if (link) {
        wx.navigateTo({
          url: link
        });
      } else {
        wx.showToast({
          title: marker.callout.content,
          icon: 'none',
          duration: 2000
        });
      }
    }
  },

  // 地图区域变化事件
  onRegionChange(e) {
    // 地图视野变化时的回调
    console.log('地图视野变化', e);
  },

  // 返回按钮
  goBack() {
    wx.navigateBack();
  },

  // 定位到中心点
  moveToCenter() {
    this.mapCtx = wx.createMapContext('map-guide');
    this.mapCtx.moveToLocation({
      latitude: this.data.latitude,
      longitude: this.data.longitude,
      success: () => {
        wx.showToast({
          title: '已定位到南溪',
          icon: 'success'
        });
      }
    });
  }
});

