# 🎮 南溪农文旅小程序 - AR与互动功能实现方案

## 📌 功能概述

本方案旨在通过扫码、全景浏览、AI讲解、打卡互动等功能，提升用户体验，增强用户粘性，凸显"科技赋能农业+文旅"特色。

---

## 🎯 核心功能列表

### 1️⃣ **扫码中心**（首页快捷入口）

#### 功能说明
在首页和"我的"页面添加扫码图标，支持多场景识别：
- 🏞️ **景点二维码**：跳转景点详情 + 触发AI讲解
- ✅ **打卡二维码**：完成打卡任务，积累积分
- 🎫 **活动签到**：活动现场扫码签到
- 🌾 **农产品溯源**：查看种植、施肥、检测记录

#### 实现方案
```javascript
// 调用微信扫码 API
wx.scanCode({
  success: (res) => {
    const code = res.result // 二维码内容
    // 解析二维码类型
    if (code.startsWith('SPOT_')) {
      // 跳转景点详情
      wx.navigateTo({ url: `/pages/spot-detail/spot-detail?id=${code.split('_')[1]}` })
    } else if (code.startsWith('CHECKIN_')) {
      // 打卡逻辑
      this.handleCheckin(code)
    } else if (code.startsWith('PRODUCT_')) {
      // 溯源查询
      this.showTraceability(code)
    }
    // ... 其他场景
  }
})
```

#### 二维码格式设计
| 类型 | 格式示例 | 说明 |
|-----|---------|-----|
| 景点 | `SPOT_1` | 景点ID |
| 打卡点 | `CHECKIN_dagang` | 打卡点标识 |
| 活动签到 | `ACTIVITY_101` | 活动ID |
| 产品溯源 | `PRODUCT_abc123` | 产品批次号 |

---

### 2️⃣ **景点详情增强**

#### 🌐 360度全景浏览

**方案A：静态全景图（推荐，快速实现）**
- 使用 `<swiper>` + 手势滑动模拟全景
- 上传6张全景照片（前后左右上下）

**方案B：真实全景（需第三方服务）**
- 使用全景图拍摄设备（如Insta360）
- 集成全景插件（如 `wx-simple-panorama`）

**实现代码（方案A）**：
```xml
<!-- 全景浏览入口 -->
<view class="panorama-btn" bindtap="openPanorama">
  <van-icon name="eye-o" />
  <text>360°全景</text>
</view>

<!-- 全景浏览页面 -->
<swiper class="panorama-swiper" 
        circular 
        indicator-dots
        bindchange="onPanoramaChange">
  <swiper-item wx:for="{{panoramaImages}}" wx:key="index">
    <image src="{{item}}" mode="aspectFill" />
  </swiper-item>
</swiper>
```

#### 🎙️ AI导游实时讲解

**实现方案**：
1. **文字讲解**：调用 Coze API 生成景点文化介绍
2. **语音播报**：
   - 方案A：使用微信内置 `wx.createInnerAudioContext()` 播放预录音频
   - 方案B：调用语音合成API（如讯飞TTS、腾讯云TTS）实时生成

**示例代码**：
```javascript
// AI导游讲解
async showAIGuide(spotId) {
  // 1. 获取景点文化介绍
  const intro = await this.getSpotIntro(spotId)
  
  // 2. 显示文字弹窗
  wx.showModal({
    title: '🎙️ AI导游讲解',
    content: intro,
    confirmText: '语音播放'
  }).then(res => {
    if (res.confirm) {
      // 3. 播放语音
      this.playAudio(spotId)
    }
  })
}

playAudio(spotId) {
  const audioCtx = wx.createInnerAudioContext()
  audioCtx.src = `/audio/spot-${spotId}.mp3` // 预录音频
  audioCtx.play()
}
```

---

### 3️⃣ **农产品溯源**

#### 功能说明
扫描产品包装上的二维码，展示：
- 🌱 **种植信息**：播种时间、种植地点、品种
- 💧 **施肥记录**：日期、肥料类型、用量
- 🔬 **检测报告**：农残检测、质检证书
- 📸 **生长相册**：不同阶段的照片

#### 数据结构设计
```javascript
// 溯源数据示例
{
  productCode: "PRODUCT_abc123",
  name: "红松茸",
  farm: "南溪生态农场",
  planting: {
    date: "2024-03-15",
    location: "洪山洞自然保护区",
    variety: "云南红松茸"
  },
  fertilization: [
    { date: "2024-04-01", type: "有机肥", amount: "50kg" },
    { date: "2024-05-10", type: "生物肥", amount: "30kg" }
  ],
  inspection: {
    date: "2024-06-20",
    result: "合格",
    certificate: "https://xxx.com/cert.pdf"
  },
  photos: [
    "/images/松茸-播种.jpg",
    "/images/松茸-生长.jpg",
    "/images/松茸-采摘.jpg"
  ]
}
```

#### 展示页面
```xml
<view class="trace-container">
  <view class="trace-header">
    <image src="{{product.photos[0]}}" />
    <text class="product-name">{{product.name}}</text>
  </view>
  
  <van-cell-group title="🌱 种植信息">
    <van-cell title="播种时间" value="{{product.planting.date}}" />
    <van-cell title="种植地点" value="{{product.planting.location}}" />
  </van-cell-group>
  
  <van-cell-group title="💧 施肥记录">
    <van-cell wx:for="{{product.fertilization}}" wx:key="date"
              title="{{item.date}}"
              value="{{item.type}} {{item.amount}}" />
  </van-cell-group>
  
  <van-cell-group title="🔬 检测报告">
    <van-cell title="检测日期" value="{{product.inspection.date}}" />
    <van-cell title="检测结果" value="{{product.inspection.result}}" />
    <van-cell title="查看证书" is-link bindtap="viewCertificate" />
  </van-cell-group>
</view>
```

---

### 4️⃣ **"水乡寻宝"打卡活动**

#### 功能说明
- 设置10个打卡点（大港码头、下尾王村等）
- 到达后扫描二维码完成打卡
- 记录打卡时间、位置（防作弊）
- 集齐所有打卡点兑换优惠券

#### 打卡点配置
```javascript
const checkPoints = [
  { id: 'dagang', name: '大港码头', lat: 23.1475, lng: 111.5631, qrcode: 'CHECKIN_dagang' },
  { id: 'xiawei', name: '下尾王村古村落', lat: 23.1580, lng: 111.5720, qrcode: 'CHECKIN_xiawei' },
  { id: 'guzhen', name: '南溪古镇', lat: 23.1455, lng: 111.5612, qrcode: 'CHECKIN_guzhen' },
  { id: 'lanzhainj', name: '兰寨南江文化基地', lat: 23.1390, lng: 111.5550, qrcode: 'CHECKIN_lanzhai' },
  { id: 'dawancun', name: '大湾古村', lat: 23.1520, lng: 111.5680, qrcode: 'CHECKIN_dawan' },
  { id: 'hongshan', name: '洪山洞自然保护区', lat: 23.1123, lng: 111.5234, qrcode: 'CHECKIN_hongshan' },
  { id: 'farm', name: '生态农场', lat: 23.1400, lng: 111.5600, qrcode: 'CHECKIN_farm' },
  { id: 'temple', name: '南岩古寺', lat: 23.1350, lng: 111.5500, qrcode: 'CHECKIN_temple' },
  { id: 'river', name: '南江河畔', lat: 23.1420, lng: 111.5580, qrcode: 'CHECKIN_river' },
  { id: 'museum', name: '南溪文化馆', lat: 23.1460, lng: 111.5620, qrcode: 'CHECKIN_museum' }
]
```

#### 打卡逻辑
```javascript
// 处理打卡
async handleCheckin(qrcode) {
  const pointId = qrcode.split('_')[1]
  const point = checkPoints.find(p => p.id === pointId)
  
  // 1. 验证地理位置（防作弊）
  const location = await wx.getLocation({ type: 'gcj02' })
  const distance = this.calculateDistance(location.latitude, location.longitude, point.lat, point.lng)
  
  if (distance > 500) { // 超过500米
    wx.showToast({ title: '请到达打卡点附近再扫码', icon: 'none' })
    return
  }
  
  // 2. 记录打卡
  let checkInList = wx.getStorageSync('checkinList') || []
  if (checkInList.includes(pointId)) {
    wx.showToast({ title: '该点已打卡', icon: 'none' })
    return
  }
  
  checkInList.push(pointId)
  wx.setStorageSync('checkinList', checkInList)
  
  // 3. 奖励积分
  const userInfo = wx.getStorageSync('userInfo')
  userInfo.points += 10
  wx.setStorageSync('userInfo', userInfo)
  
  // 4. 检查是否集齐
  if (checkInList.length === checkPoints.length) {
    this.rewardCoupon()
  }
  
  wx.showToast({ title: `打卡成功！已集齐 ${checkInList.length}/10`, icon: 'success' })
}

// 发放优惠券
rewardCoupon() {
  wx.showModal({
    title: '🎉 恭喜集齐所有打卡点！',
    content: '您已获得"农产品50元优惠券"，快去商城使用吧！',
    confirmText: '立即使用',
    success: (res) => {
      if (res.confirm) {
        wx.switchTab({ url: '/pages/category/category' })
      }
    }
  })
  
  // 发放优惠券到用户账户
  let userCoupons = wx.getStorageSync('userCoupons') || []
  userCoupons.push({
    couponId: 'CHECKIN_REWARD',
    name: '寻宝奖励券',
    amount: 50,
    condition: 0,
    status: 'available',
    expireDate: this.getExpireDate(30)
  })
  wx.setStorageSync('userCoupons', userCoupons)
}
```

---

### 5️⃣ **社交分享 + 积分奖励**

#### 实现方案
```javascript
// 分享到好友
onShareAppMessage() {
  return {
    title: '我在南溪水乡发现了宝藏！',
    path: '/pages/index/index',
    imageUrl: '/images/share-poster.jpg',
    success: () => {
      // 分享成功奖励积分
      this.rewardSharePoints()
    }
  }
}

// 分享到朋友圈
onShareTimeline() {
  return {
    title: '南溪农文旅小程序 - 探索岭南水乡之美',
    imageUrl: '/images/share-poster.jpg',
    success: () => {
      this.rewardSharePoints()
    }
  }
}

// 奖励分享积分
rewardSharePoints() {
  const userInfo = wx.getStorageSync('userInfo')
  userInfo.points += 5
  wx.setStorageSync('userInfo', userInfo)
  
  wx.showToast({ title: '分享成功，+5积分', icon: 'success' })
}
```

---

### 6️⃣ **排行榜系统**

#### 功能说明
- 🏆 **打卡达人榜**：按打卡点数量排名
- ⭐ **互动积分榜**：按总积分排名
- 🎁 **奖励机制**：每月前10名获得南溪特色农产礼盒

#### 数据结构
```javascript
// 云数据库 - leaderboard 集合
{
  _id: "user_openid",
  nickname: "用户昵称",
  avatar: "头像URL",
  checkinCount: 10, // 打卡点数量
  totalPoints: 520, // 总积分
  lastUpdate: "2025-10-30"
}
```

#### 排行榜页面
```xml
<van-tabs active="{{ activeTab }}" bind:change="onTabChange">
  <van-tab title="打卡达人榜">
    <view class="rank-list">
      <view class="rank-item" wx:for="{{checkinRank}}" wx:key="_id">
        <view class="rank-badge rank-{{index + 1}}">{{index + 1}}</view>
        <image class="avatar" src="{{item.avatar}}" />
        <view class="info">
          <text class="nickname">{{item.nickname}}</text>
          <text class="score">打卡 {{item.checkinCount}} 个点</text>
        </view>
        <view class="reward" wx:if="{{index < 10}}">🎁</view>
      </view>
    </view>
  </van-tab>
  
  <van-tab title="积分榜">
    <!-- 同样结构，显示 totalPoints -->
  </van-tab>
</van-tabs>
```

---

### 7️⃣ **AR虚拟种植游戏**（高级功能）

#### 功能说明
"虚拟种松茸"小游戏：
- 播种、浇水、施肥、除草、采摘
- 每个步骤解锁农业知识卡片
- 通关获得50积分

#### 实现方案（简化版）
由于完整AR开发复杂度高，建议先实现**2D模拟版**：

```javascript
// 游戏状态
data: {
  gameStage: 0, // 0-播种, 1-浇水, 2-施肥, 3-生长, 4-采摘
  stageNames: ['播种', '浇水', '施肥', '生长中', '采摘'],
  progress: 0,
  knowledge: [
    '松茸喜阴凉湿润环境，最适生长温度15-20℃',
    '松茸需要清洁水源，每天浇水1-2次',
    '使用有机肥料，避免化学肥料破坏菌丝',
    '松茸生长周期约30-45天',
    '采摘时需轻柔操作，保护根部菌丝'
  ]
}

// 执行操作
doAction() {
  if (this.data.gameStage >= 4) {
    // 游戏完成
    this.completeGame()
    return
  }
  
  // 显示知识卡片
  wx.showModal({
    title: `🌱 农业小知识`,
    content: this.data.knowledge[this.data.gameStage],
    confirmText: '继续'
  }).then(() => {
    this.setData({ 
      gameStage: this.data.gameStage + 1,
      progress: (this.data.gameStage + 1) * 20
    })
  })
}

completeGame() {
  wx.showModal({
    title: '🎉 恭喜通关！',
    content: '您已了解红松茸种植全过程，获得50积分奖励！',
    success: () => {
      // 奖励积分
      const userInfo = wx.getStorageSync('userInfo')
      userInfo.points += 50
      wx.setStorageSync('userInfo', userInfo)
    }
  })
}
```

---

## 🚀 实施计划

### **第一阶段（1-2小时，立即实现）**
✅ 扫码中心入口  
✅ 打卡系统基础功能  
✅ 社交分享 + 积分奖励  
✅ 排行榜页面

### **第二阶段（1周内）**
🟡 360度全景浏览（静态版）  
🟡 AI导游文字讲解  
🟡 产品溯源查询页面  
🟡 虚拟种植游戏（2D版）

### **第三阶段（需第三方服务）**
🔴 语音讲解（TTS集成）  
🔴 真实AR导航（需专业开发）  
🔴 3D虚拟种植（游戏引擎）

---

## 💡 总结

您的想法非常完整且具有创新性！建议：
1. **先实现核心功能**（扫码、打卡、分享、排行榜），快速上线验证市场反馈
2. **逐步迭代高级功能**（全景、AI讲解、AR），根据用户反馈优化
3. **数据驱动决策**：通过后台数据分析用户最喜欢的功能，重点投入

现在让我们开始实现第一阶段功能！🚀

