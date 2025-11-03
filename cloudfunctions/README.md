# 云函数部署说明

## 📦 已创建的云函数

### 核心云函数（8个）

1. ✅ **getProducts** - 获取商品列表
2. ✅ **getSpots** - 获取景点列表
3. ✅ **getSpotDetail** - 获取景点详情
4. ✅ **getActivities** - 获取活动列表
5. ✅ **getHotels** - 获取酒店列表
6. ✅ **createOrder** - 创建订单
7. ✅ **getReviews** - 获取评价列表
8. ✅ **addReview** - 添加评价

## 🚀 部署步骤

### 方法一：逐个部署（推荐）

1. 右键点击云函数目录（如 `getProducts`）
2. 选择 **"上传并部署：云端安装依赖"**
3. 等待部署完成
4. 重复以上步骤，部署所有云函数

### 方法二：批量部署

1. 右键点击 `cloudfunctions` 目录
2. 选择 **"同步云函数列表"**
3. 选择 **"上传所有云函数"**
4. 等待全部部署完成

## 📝 云函数说明

### 1. getProducts（获取商品列表）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getProducts',
  data: {
    page: 1,
    pageSize: 10,
    category: 'all',  // 可选：分类筛选
    keyword: ''       // 可选：关键词搜索
  },
  success: res => {
    console.log(res.result.data.list)  // 商品列表
  }
})
```

### 2. getSpots（获取景点列表）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getSpots',
  data: {
    page: 1,
    pageSize: 10,
    category: 'all'  // 可选：分类筛选
  },
  success: res => {
    console.log(res.result.data.list)  // 景点列表
  }
})
```

### 3. getSpotDetail（获取景点详情）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getSpotDetail',
  data: {
    spotId: '1'  // 景点ID
  },
  success: res => {
    console.log(res.result.data)  // 景点详情
  }
})
```

### 4. getActivities（获取活动列表）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getActivities',
  data: {
    page: 1,
    pageSize: 10,
    category: 'all',    // 可选：分类筛选
    status: 'ongoing'   // 可选：状态筛选
  },
  success: res => {
    console.log(res.result.data.list)  // 活动列表
  }
})
```

### 5. getHotels（获取酒店列表）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getHotels',
  data: {
    page: 1,
    pageSize: 10,
    type: 'all'  // 可选：类型筛选 (hotel/hostel)
  },
  success: res => {
    console.log(res.result.data.list)  // 酒店列表
  }
})
```

### 6. createOrder（创建订单）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'createOrder',
  data: {
    type: 'product',
    products: [{
      productId: 'prod_001',
      name: '商品名称',
      price: 39.9,
      quantity: 2
    }],
    totalAmount: 79.8,
    deliveryFee: 6,
    couponDiscount: 10,
    address: {
      name: '张三',
      phone: '13800138000',
      detail: '广东省云浮市...'
    },
    remark: '尽快发货'
  },
  success: res => {
    console.log(res.result.data.orderNo)  // 订单号
  }
})
```

### 7. getReviews（获取评价列表）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'getReviews',
  data: {
    targetId: '1',
    targetType: 'spot',  // spot/hotel/product
    page: 1,
    pageSize: 10
  },
  success: res => {
    console.log(res.result.data.list)  // 评价列表
    console.log(res.result.data.averageScore)  // 平均评分
  }
})
```

### 8. addReview（添加评价）

**调用示例：**
```javascript
wx.cloud.callFunction({
  name: 'addReview',
  data: {
    targetId: '1',
    targetType: 'spot',
    rating: 5,
    content: '非常不错！',
    images: ['https://...']  // 可选
  },
  success: res => {
    console.log('评价成功')
  }
})
```

## ✅ 部署检查清单

部署完成后，请检查：

- [ ] 所有云函数都显示"已部署"状态
- [ ] 在云开发控制台可以看到所有云函数
- [ ] 云函数测试通过
- [ ] 小程序可以正常调用云函数

## 🧪 测试云函数

### 在云开发控制台测试：

1. 进入"云开发控制台"
2. 点击"云函数"标签
3. 选择要测试的云函数
4. 点击"云端测试"
5. 输入测试参数
6. 查看返回结果

### 测试参数示例：

**getProducts:**
```json
{
  "page": 1,
  "pageSize": 10
}
```

**getSpotDetail:**
```json
{
  "spotId": "1"
}
```

## ⚠️ 注意事项

1. **环境ID配置**
   - 确保 `app.js` 中配置了正确的环境ID
   - 云函数会自动使用当前环境

2. **数据库集合**
   - 确保已创建对应的数据库集合
   - 确保已导入初始数据

3. **权限设置**
   - 云函数会自动获取用户OpenID
   - 确保数据库权限设置正确

4. **错误处理**
   - 所有云函数都包含错误处理
   - 查看云函数日志排查问题

## 📞 问题排查

### 云函数调用失败？

1. 检查环境ID是否正确
2. 检查云函数是否部署成功
3. 查看云函数日志
4. 检查参数是否正确

### 数据查询不到？

1. 检查数据库集合是否创建
2. 检查数据是否导入
3. 检查查询条件是否正确
4. 查看云函数日志

---

**部署成功后，您的小程序就可以使用云函数了！** 🎉

