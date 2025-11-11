# 地图配置说明

## 当前实现

本导览页面已经优化了地图显示，使用了微信小程序原生的 `<map>` 组件，该组件默认使用腾讯地图服务。

### 已启用的功能

1. **高清地图显示（已优化）**
   - 启用3D楼块显示 (`enable-3D`)
   - 支持标准地图和卫星地图切换，两种模式有明显区别：
     - **标准地图**：显示道路、建筑名称、POI等详细信息，关闭俯视以显示更多平面细节
     - **卫星地图**：显示卫星影像，启用3D和俯视效果，更直观
   - 显示比例尺
   - 支持缩放、拖动、旋转等交互
   - 默认缩放级别15，最大缩放级别20，可查看更详细的地图

2. **路线规划功能**
   - 支持起点和终点选择
   - 支持步行、驾车、公交三种路线类型
   - 在地图上绘制蜿蜒曲折的路线（模拟真实交通线路）

3. **地图标记**
   - 显示所有景点和活动的位置
   - 点击标记可查看详情
   - 白框黑字，清晰可见

## 如何集成高德地图服务（可选）

如果您需要使用高德地图的路线规划API来获取更精确的路线，可以按照以下步骤配置：

### 1. 注册高德开放平台账号

访问 [高德开放平台](https://lbs.amap.com/)，注册开发者账号并创建应用。

### 2. 获取API Key

在高德开放平台创建应用后，获取对应的 API Key。

### 3. 配置小程序合法域名

在微信公众平台的小程序后台：
1. 进入「开发」→「开发设置」→「服务器域名」
2. 在「request合法域名」中添加：
   ```
   https://restapi.amap.com
   ```

### 4. 配置API Key

在 `utils/amapService.js` 文件中，将 `YOUR_AMAP_API_KEY` 替换为您的高德地图 API Key：

```javascript
const AMAP_KEY = '您的高德地图API Key';
```

或者在 `app.js` 中设置全局配置：

```javascript
// app.js
App({
  globalData: {
    amapKey: '您的高德地图API Key'
  }
})
```

然后在 `guide.js` 中引入并使用：

```javascript
const amapService = require('../../utils/amapService');

// 在 onLoad 或 onShow 中设置
amapService.setKey(getApp().globalData.amapKey);
```

### 5. 启用高德地图路线规划

在 `pages/guide/guide.js` 中，取消注释高德地图服务的引入：

```javascript
const amapService = require('../../utils/amapService');
```

然后修改 `planRouteWithTencent` 方法，使用高德地图API：

```javascript
// 使用高德地图规划路线
async planRouteWithAmap(start, end, type) {
  try {
    let route;
    if (type === 'walking') {
      route = await amapService.planWalkingRoute(
        start.lng, start.lat, 
        end.lng, end.lat
      );
    } else if (type === 'driving') {
      route = await amapService.planDrivingRoute(
        start.lng, start.lat, 
        end.lng, end.lat
      );
    } else if (type === 'transit') {
      route = await amapService.planTransitRoute(
        start.lng, start.lat, 
        end.lng, end.lat, 
        '0754' // 城市代码
      );
    }
    
    // 转换路线数据格式
    const polyline = [{
      points: route.polyline.map(p => ({
        longitude: p.longitude,
        latitude: p.latitude
      })),
      color: '#2D5B27',
      width: 6,
      borderColor: '#FFFFFF',
      borderWidth: 2,
      arrowLine: true
    }];
    
    this.setData({
      polyline: polyline,
      showRoute: true,
      showRoutePanel: false
    });
    
    wx.hideLoading();
    wx.showToast({
      title: `路线规划完成，距离${(route.distance / 1000).toFixed(1)}km`,
      icon: 'success'
    });
    
    // 调整地图视野
    const mapCtx = wx.createMapContext('guide-map', this);
    mapCtx.includePoints({
      points: route.polyline.map(p => ({
        longitude: p.longitude,
        latitude: p.latitude
      })),
      padding: [80, 80, 80, 80]
    });
  } catch (error) {
    wx.hideLoading();
    wx.showToast({
      title: '路线规划失败，请重试',
      icon: 'none'
    });
  }
}
```

## 如何集成百度地图服务（可选）

如果需要使用百度地图服务，步骤类似：

### 1. 注册百度地图开放平台

访问 [百度地图开放平台](https://lbsyun.baidu.com/)，注册开发者账号并创建应用。

### 2. 配置合法域名

在小程序后台添加：
```
https://api.map.baidu.com
```

### 3. 创建百度地图服务工具类

可以参考 `utils/amapService.js` 的结构，创建 `utils/baiduMapService.js`。

## 地图显示优化说明

### 标准地图 vs 卫星地图的区别

1. **标准地图模式** (`mapType: 'normal'`)
   - 显示道路、建筑、POI等详细信息
   - 关闭俯视功能，显示更多平面细节
   - 适合查看道路名称、建筑位置等

2. **卫星地图模式** (`mapType: 'satellite'`)
   - 显示真实的卫星影像
   - 启用3D楼块和俯视功能
   - 更直观地看到地形、建筑等实际场景

### 如何查看更详细的地图

1. **缩放地图**：双指捏合或使用缩放按钮，最大可缩放到20级
2. **拖动地图**：单指拖动查看不同区域
3. **旋转地图**：双指旋转改变地图方向
4. **切换地图类型**：点击左上角的"标准"/"卫星"按钮

## 注意事项

1. **坐标系问题**
   - 微信小程序使用的是 GCJ-02 坐标系（火星坐标系）
   - 高德地图和百度地图也使用 GCJ-02 坐标系
   - 如果需要使用 GPS 坐标（WGS-84），需要进行坐标系转换

2. **API调用限制**
   - 高德地图和百度地图都有每日调用量限制
   - 请根据实际使用情况选择合适的套餐

3. **地图显示**
   - 微信小程序的 `<map>` 组件使用的是腾讯地图服务
   - 即使使用高德/百度地图的API，地图显示仍然使用腾讯地图
   - 高德/百度地图API主要用于路线规划、POI搜索等服务
   - **注意**：微信小程序无法直接替换为高德或百度地图的显示，只能使用腾讯地图

4. **当前实现**
   - 已优化路线规划算法，生成蜿蜒曲折的路线（模拟真实交通线路）
   - 如需更精确的路线规划，请按照上述步骤配置高德/百度地图API

## 地图优化建议

1. **缩放级别**
   - 当前默认缩放级别为 15，可以根据需要调整
   - 缩放级别越大，地图越详细

2. **地图类型**
   - 标准地图：显示道路、建筑名称等
   - 卫星地图：显示卫星图像，更直观

3. **3D显示**
   - 启用3D楼块可以显示建筑物的立体效果
   - 在卫星地图模式下效果更明显

4. **标记点优化**
   - 可以自定义标记点的图标
   - 可以添加更多信息到标记点的气泡中



