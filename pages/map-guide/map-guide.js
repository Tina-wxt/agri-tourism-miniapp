// pages/map-guide/map-guide.js
Page({
  data: {
    // 地图中心点（普宁市中心）
    mapCenter: {
      latitude: 23.30,
      longitude: 116.17
    },
    mapScale: 11,
    
    // 18个镇列表
    towns: [
      { name: '南溪镇' },
      { name: '赤岗镇' },
      { name: '大坝镇' },
      { name: '洪阳镇' },
      { name: '广太镇' },
      { name: '麒麟镇' },
      { name: '南径镇' },
      { name: '占陇镇' },
      { name: '军埠镇' },
      { name: '下架山镇' },
      { name: '高埔镇' },
      { name: '云落镇' },
      { name: '大坪镇' },
      { name: '船埔镇' },
      { name: '梅林镇' },
      { name: '里湖镇' },
      { name: '梅塘镇' },
      { name: '普侨镇' }
    ],
    
    selectedTown: '', // 当前选中的镇
    markers: [], // 地图标注点
    
    // 景点数据（你提供的坐标）
    allSpots: [
      // 赤岗镇
      { name: '赤岗山文化公园', town: '赤岗镇', longitude: 116.17, latitude: 23.43 },
      { name: '仙洞村生态公园', town: '赤岗镇', longitude: 116.19, latitude: 23.42 },
      { name: '五福屿党建公园', town: '赤岗镇', longitude: 116.20, latitude: 23.44 },
      // 大坝镇
      { name: '云石岩', town: '大坝镇', longitude: 116.15, latitude: 23.38 },
      { name: '白坑湖', town: '大坝镇', longitude: 116.16, latitude: 23.36 },
      { name: '五福堂', town: '大坝镇', longitude: 116.19, latitude: 23.35 },
      // 洪阳镇
      { name: '德安里', town: '洪阳镇', longitude: 116.22, latitude: 23.43 },
      { name: '普宁学宫', town: '洪阳镇', longitude: 116.21, latitude: 23.43 },
      { name: '培风塔', town: '洪阳镇', longitude: 116.23, latitude: 23.45 },
      { name: '普宁城隍庙', town: '洪阳镇', longitude: 116.21, latitude: 23.44 },
      { name: '文昌阁', town: '洪阳镇', longitude: 116.21, latitude: 23.44 },
      // 南溪镇
      { name: '南溪古镇', town: '南溪镇', longitude: 116.25, latitude: 23.49 },
      { name: '大港码头', town: '南溪镇', longitude: 116.25, latitude: 23.50 },
      { name: '南岩古寺', town: '南溪镇', longitude: 116.23, latitude: 23.48 },
      { name: '下尾王节孝坊', town: '南溪镇', longitude: 116.27, latitude: 23.52 },
      { name: '十里桃花农业生态园', town: '南溪镇', longitude: 116.25, latitude: 23.51 },
      // 广太镇
      { name: '虎头埔古窑遗址', town: '广太镇', longitude: 116.33, latitude: 23.48 },
      { name: '湖山古寺', town: '广太镇', longitude: 116.26, latitude: 23.47 },
      { name: '五龙宫', town: '广太镇', longitude: 116.30, latitude: 23.43 },
      // 麒麟镇
      { name: '樟岗岩', town: '麒麟镇', longitude: 116.34, latitude: 23.38 },
      { name: '鹭鸶岭伯公', town: '麒麟镇', longitude: 116.27, latitude: 23.36 },
      { name: '赖氏家庙', town: '麒麟镇', longitude: 115.99, latitude: 23.25 },
      // 南径镇
      { name: '朝阳石', town: '南径镇', longitude: 116.27, latitude: 23.34 },
      { name: '杨氏祖祠', town: '南径镇', longitude: 116.25, latitude: 23.35 },
      { name: '狮山文化公园', town: '南径镇', longitude: 116.42, latitude: 23.55 },
      // 占陇镇
      { name: '朴兜文化公园', town: '占陇镇', longitude: 116.28, latitude: 23.28 },
      { name: '交丙坛村红色旧址', town: '占陇镇', longitude: 116.23, latitude: 23.29 },
      { name: '占陇东厝古村', town: '占陇镇', longitude: 116.30, latitude: 23.29 },
      // 军埠镇
      { name: '大长陇陈氏萃涣堂', town: '军埠镇', longitude: 116.28, latitude: 23.25 },
      { name: '军老村水塔', town: '军埠镇', longitude: 116.27, latitude: 23.26 },
      // 下架山镇
      { name: '双髻峰', town: '下架山镇', longitude: 116.24, latitude: 23.25 },
      { name: '珍珠娘庙', town: '下架山镇', longitude: 116.30, latitude: 23.30 },
      { name: '百吉岭村', town: '下架山镇', longitude: 116.23, latitude: 23.23 },
      // 高埔镇
      { name: '七星洞天', town: '高埔镇', longitude: 116.18, latitude: 23.28 },
      { name: '龙堀梅园', town: '高埔镇', longitude: 115.98, latitude: 23.07 },
      { name: '山下村殿羽田青梅示范园', town: '高埔镇', longitude: 115.95, latitude: 23.14 },
      // 云落镇
      { name: '百二坵田藏莲寺', town: '云落镇', longitude: 116.17, latitude: 23.23 },
      { name: '云落单丛茶园', town: '云落镇', longitude: 116.08, latitude: 23.25 },
      { name: '中央山生态旅游区', town: '云落镇', longitude: 116.09, latitude: 23.26 },
      // 大坪镇
      { name: '善德梅海', town: '大坪镇', longitude: 115.81, latitude: 23.24 },
      { name: '龙坑红色革命文化旅游景区', town: '大坪镇', longitude: 116.11, latitude: 23.25 },
      { name: '燕南非茶园', town: '大坪镇', longitude: 115.85, latitude: 23.16 },
      { name: '高塘凹水库', town: '大坪镇', longitude: 115.84, latitude: 23.16 },
      // 船埔镇
      { name: '吉告村老仙洞梅海', town: '船埔镇', longitude: 115.85, latitude: 23.31 },
      { name: '中林净苑', town: '船埔镇', longitude: 115.84, latitude: 23.30 },
      { name: '梅田水库', town: '船埔镇', longitude: 115.87, latitude: 23.24 },
      { name: '船埔革命烈士纪念碑', town: '船埔镇', longitude: 116.29, latitude: 23.50 },
      // 梅林镇
      { name: '盘龙阁', town: '梅林镇', longitude: 116.01, latitude: 23.22 },
      { name: '大高田梅园', town: '梅林镇', longitude: 116.06, latitude: 23.48 },
      // 里湖镇
      { name: '里湖关帝庙', town: '里湖镇', longitude: 116.04, latitude: 23.36 },
      { name: '下营古寨', town: '里湖镇', longitude: 115.80, latitude: 23.44 },
      { name: '里湖文化广场', town: '里湖镇', longitude: 116.04, latitude: 23.36 },
      // 梅塘镇
      { name: '白水岩', town: '梅塘镇', longitude: 116.11, latitude: 23.32 },
      { name: '浴龙岩', town: '梅塘镇', longitude: 116.12, latitude: 23.37 },
      { name: '梅峰公学旧址', town: '梅塘镇', longitude: 116.08, latitude: 23.35 },
      { name: '长美村', town: '梅塘镇', longitude: 116.06, latitude: 23.35 },
      // 普侨镇
      { name: '麒麟山风景区', town: '普侨镇', longitude: 116.37, latitude: 23.06 },
      { name: '普侨茶场观光园', town: '普侨镇', longitude: 115.98, latitude: 23.33 },
      { name: '侨文化展示馆', town: '普侨镇', longitude: 115.98, latitude: 23.34 }
    ]
  },

  onLoad() {
    // 初始化显示所有景点
    this.showAllSpots();
  },

  // 显示所有景点
  showAllSpots() {
    const markers = this.data.allSpots.map((spot, index) => ({
      id: index,
      latitude: spot.latitude,
      longitude: spot.longitude,
      title: spot.name,
      iconPath: '/images/marker-icon.png',
      width: 30,
      height: 30,
      callout: {
        content: spot.name,
        color: '#000',
        fontSize: 12,
        borderRadius: 4,
        bgColor: '#fff',
        padding: 4,
        display: 'BYCLICK'
      }
    }));
    
    this.setData({ markers });
  },

  // 选择镇
  selectTown(e) {
    const town = e.currentTarget.dataset.town;
    
    // 筛选该镇的景点
    const townSpots = this.data.allSpots.filter(spot => spot.town === town);
    
    if (townSpots.length === 0) {
      wx.showToast({
        title: `${town}暂无景点数据`,
        icon: 'none'
      });
      return;
    }
    
    // 生成标注点
    const markers = townSpots.map((spot, index) => ({
      id: index,
      latitude: spot.latitude,
      longitude: spot.longitude,
      title: spot.name,
      iconPath: '/images/marker-icon.png',
      width: 30,
      height: 30,
      callout: {
        content: spot.name,
        color: '#000',
        fontSize: 12,
        borderRadius: 4,
        bgColor: '#fff',
        padding: 4,
        display: 'ALWAYS'
      }
    }));
    
    // 计算该镇景点的中心点
    const avgLat = townSpots.reduce((sum, spot) => sum + spot.latitude, 0) / townSpots.length;
    const avgLng = townSpots.reduce((sum, spot) => sum + spot.longitude, 0) / townSpots.length;
    
    this.setData({
      selectedTown: town,
      markers,
      mapCenter: {
        latitude: avgLat,
        longitude: avgLng
      },
      mapScale: 13
    });
  },

  // 标注点击事件
  onMarkerTap(e) {
    const markerId = e.detail.markerId;
    const marker = this.data.markers[markerId];
    console.log('点击了标注:', marker.title);
    // 后续可以跳转到景点详情页
  },

  // 地图区域变化
  onRegionChange(e) {
    // 可以在这里处理地图拖动、缩放等事件
  }
});
