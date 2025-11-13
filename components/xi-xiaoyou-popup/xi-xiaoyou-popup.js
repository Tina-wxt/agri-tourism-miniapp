// components/xi-xiaoyou-popup/xi-xiaoyou-popup.js
// 溪小柚通用弹窗组件 - 简洁交互设计

Component({
  properties: {
    // 是否显示
    show: {
      type: Boolean,
      value: false,
      observer: 'onShowChange'
    },
    
    // 溪小柚图片路径
    image: {
      type: String,
      value: ''
    },
    
    // 标题
    title: {
      type: String,
      value: ''
    },
    
    // 副标题/说明
    subtitle: {
      type: String,
      value: ''
    },
    
    // 操作按钮数组
    // [{text: '确定', type: 'primary'}, {text: '取消', type: 'secondary'}]
    buttons: {
      type: Array,
      value: []
    },
    
    // 是否显示关闭提示
    showCloseHint: {
      type: Boolean,
      value: true
    },
    
    // 自动关闭时间（毫秒），0表示不自动关闭
    autoCloseDuration: {
      type: Number,
      value: 0
    }
  },

  data: {
    show: false
  },

  lifetimes: {
    detached() {
      this.clearAutoCloseTimer()
    }
  },

  methods: {
    // 监听show属性变化
    onShowChange(newVal) {
      this.setData({ show: newVal })
      
      if (newVal && this.properties.autoCloseDuration > 0) {
        // 设置自动关闭定时器
        this.clearAutoCloseTimer()
        this._autoCloseTimer = setTimeout(() => {
          this.close()
        }, this.properties.autoCloseDuration)
      } else if (!newVal) {
        this.clearAutoCloseTimer()
      }
    },

    // 清除自动关闭定时器
    clearAutoCloseTimer() {
      if (this._autoCloseTimer) {
        clearTimeout(this._autoCloseTimer)
        this._autoCloseTimer = null
      }
    },

    // 处理关闭
    handleClose() {
      this.close()
    },

    // 处理按钮点击
    handleButtonClick(e) {
      const index = e.currentTarget.dataset.index
      const button = this.properties.buttons[index]
      
      // 触发自定义事件
      this.triggerEvent('buttonClick', {
        index: index,
        button: button
      })
      
      // 如果按钮有回调，执行回调
      if (button.callback) {
        button.callback()
      }
      
      // 默认关闭弹窗
      if (button.autoClose !== false) {
        this.close()
      }
    },

    // 关闭弹窗
    close() {
      this.clearAutoCloseTimer()
      this.setData({ show: false })
      this.triggerEvent('close')
    },

    // 显示弹窗
    show(options = {}) {
      // 合并选项
      const config = {
        image: options.image || this.properties.image,
        title: options.title || this.properties.title,
        subtitle: options.subtitle || this.properties.subtitle,
        buttons: options.buttons || this.properties.buttons,
        showCloseHint: options.showCloseHint !== undefined ? options.showCloseHint : this.properties.showCloseHint,
        autoCloseDuration: options.autoCloseDuration !== undefined ? options.autoCloseDuration : this.properties.autoCloseDuration
      }
      
      // 更新数据并显示
      this.setData({
        show: true,
        ...config
      })
      
      // 设置自动关闭
      if (config.autoCloseDuration > 0) {
        this.clearAutoCloseTimer()
        this._autoCloseTimer = setTimeout(() => {
          this.close()
        }, config.autoCloseDuration)
      }
      
      this.triggerEvent('show')
    }
  }
})
