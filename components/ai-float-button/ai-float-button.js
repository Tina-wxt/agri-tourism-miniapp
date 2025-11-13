// components/ai-float-button/ai-float-button.js
Component({
  properties: {
    // 是否显示悬浮按钮
    show: {
      type: Boolean,
      value: true
    }
  },

  data: {
    // 按钮位置
    x: 0,
    y: 0,
    // 屏幕尺寸
    windowWidth: 375,
    windowHeight: 667,
    // 按钮尺寸
    buttonSize: 120,
    // 动画标识
    animation: true,
    // 拖拽状态
    isDragging: false
  },

  lifetimes: {
    attached() {
      this.initPosition()
    }
  },

  methods: {
    // 初始化位置（右下角）
    initPosition() {
      const windowInfo = wx.getWindowInfo()
      const windowWidth = windowInfo.windowWidth
      const windowHeight = windowInfo.windowHeight
      const buttonSize = this.data.buttonSize
      
      // 转换rpx到px
      const buttonPx = buttonSize * windowWidth / 750
      
      this.setData({
        windowWidth: windowWidth,
        windowHeight: windowHeight,
        x: windowWidth - buttonPx - 20, // 右边距20px
        y: windowHeight - buttonPx - 150 // 底部距离150px（避开TabBar）
      })
    },

    // 拖拽开始
    onTouchStart() {
      this.setData({
        isDragging: true
      })
    },

    // 拖拽移动
    onChange(e) {
      // 使用节流优化性能
      if (this._throttleTimer) {
        return
      }
      
      this._throttleTimer = setTimeout(() => {
        this.setData({
          x: e.detail.x,
          y: e.detail.y
        })
        this._throttleTimer = null
      }, 16) // 约60fps
    },

    // 拖拽结束 - 吸附到边缘
    onTouchEnd(e) {
      const { x, y, windowWidth, windowHeight, buttonSize } = this.data
      const buttonPx = buttonSize * windowWidth / 750
      
      this.setData({
        isDragging: false
      })
      
      // 延迟执行吸附，等待拖拽动画完成
      setTimeout(() => {
        let newX = x
        let newY = y

        // 左右吸附（带动画）
        if (x < windowWidth / 2) {
          newX = 20 // 吸附到左边
        } else {
          newX = windowWidth - buttonPx - 20 // 吸附到右边
        }

        // 限制上下范围
        if (newY < 80) {
          newY = 80
        }
        if (newY > windowHeight - buttonPx - 150) {
          newY = windowHeight - buttonPx - 150
        }

        // 使用动画效果更新位置
        this.setData({
          animation: true,
          x: newX,
          y: newY
        })
      }, 100) // 延迟100ms，让惯性动画完成
    },

    // 点击按钮
    onTap() {
      // 如果正在拖拽，不触发点击事件
      if (this.data.isDragging) {
        return
      }
      
      // 添加点击反馈
      wx.vibrateShort({
        type: 'light'
      })
      
      // 触发父组件事件
      this.triggerEvent('click')
      
      // 导航到AI助手页面，传递参数表示从悬浮按钮进入（不显示欢迎动画）
      wx.navigateTo({
        url: '/pages/ai-assistant/ai-assistant?fromFloat=1'
      })
    }
  },
  
  // 组件销毁时清理定时器
  detached() {
    if (this._throttleTimer) {
      clearTimeout(this._throttleTimer)
    }
  }
})

