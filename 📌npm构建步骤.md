# 📌 npm 构建步骤（必读）

## ⚠️ 当前错误

```
Error: module 'pages/address-edit/@vant/area-data.js' is not defined
```

**原因**：小程序使用 npm 包需要先"构建 npm"

---

## ✅ 解决步骤（3步，1分钟完成）

### 第1步：检查 node_modules

打开 `farm-shop` 目录，看看是否有 `node_modules` 文件夹：
- ✅ **有**：跳到第2步
- ❌ **没有**：打开终端运行 `npm install`

### 第2步：构建 npm（关键！）

在微信开发者工具中：

1. 点击顶部菜单栏：**工具**
2. 点击：**构建 npm**
3. 等待提示："构建完成"

**注意**：
- 确保在 `farm-shop` 目录下有 `package.json`
- 构建后会生成 `miniprogram_npm` 文件夹

### 第3步：重新编译

1. 点击"编译"按钮（或按 Ctrl+B）
2. 进入"编辑地址"页面
3. 测试地址选择器

---

## 🎬 图文步骤

```
微信开发者工具
└─ 顶部菜单栏
   └─ 工具
      └─ 构建 npm ← 点这里！
         └─ 等待提示"构建完成"
```

---

## ❓ 常见问题

### Q1：找不到"构建 npm"选项？

**A**：检查以下设置：
1. 详情 → 本地设置 → 勾选"使用 npm 模块"
2. 确保 `package.json` 在正确位置（`farm-shop/package.json`）

### Q2：构建失败？

**A**：
1. 删除 `miniprogram_npm` 文件夹
2. 删除 `node_modules` 文件夹
3. 重新运行 `npm install`
4. 再次"构建 npm"

### Q3：还是找不到模块？

**A**：使用方案2（备用方案）

---

## 📝 完成后

构建成功后，`@vant/area-data` 将包含：
- ✅ 34个省份
- ✅ 333个城市
- ✅ **2851个区县**（完整！）

地址选择器将完美运行！🎉

