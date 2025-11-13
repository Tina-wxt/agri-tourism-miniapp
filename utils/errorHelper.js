// utils/errorHelper.js
// 全局错误状态管理

/**
 * 显示错误弹窗（带溪小柚图片）
 * @param {Object} options - 配置选项
 * @param {string} options.title - 标题，默认"出错了"
 * @param {string} options.message - 错误信息
 * @param {Function} options.onRetry - 重试回调
 * @param {Function} options.onBack - 返回回调
 */
function showError(options = {}) {
  const {
    title = '出错了',
    message = '请检查网络连接后重试',
    onRetry = null,
    onBack = null
  } = options

  // 如果页面有溪小柚弹窗组件，使用自定义弹窗
  const pages = getCurrentPages()
  if (pages.length > 0) {
    const currentPage = pages[pages.length - 1]
    if (currentPage && currentPage.selectComponent) {
      const popup = currentPage.selectComponent('#errorPopup')
      if (popup) {
        const buttons = []
        
        if (onRetry) {
          buttons.push({
            text: '重试',
            type: 'primary',
            autoClose: true,
            callback: onRetry
          })
        }
        
        if (onBack) {
          buttons.push({
            text: '返回',
            type: 'secondary',
            autoClose: true,
            callback: onBack
          })
        }

        popup.show({
          image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_难过.png',
          title: title,
          subtitle: message,
          buttons: buttons.length > 0 ? buttons : undefined,
          autoCloseDuration: 0
        })
        return
      }
    }
  }

  // 如果没有自定义弹窗，使用原生modal
  const buttons = []
  if (onRetry) buttons.push('重试')
  if (onBack) buttons.push('返回')
  
  wx.showModal({
    title: title,
    content: message,
    showCancel: buttons.length > 1,
    confirmText: buttons[0] || '确定',
    cancelText: buttons[1] || '取消',
    success: (res) => {
      if (res.confirm && onRetry) {
        onRetry()
      } else if (res.cancel && onBack) {
        onBack()
      }
    }
  })
}

/**
 * 显示网络错误
 * @param {Function} onRetry - 重试回调
 */
function showNetworkError(onRetry) {
  showError({
    title: '网络错误',
    message: '网络连接失败，请检查网络设置后重试',
    onRetry: onRetry,
    onBack: () => {
      wx.navigateBack()
    }
  })
}

/**
 * 显示加载失败错误
 * @param {string} message - 错误信息
 * @param {Function} onRetry - 重试回调
 */
function showLoadError(message = '加载失败，请重试', onRetry) {
  showError({
    title: '加载失败',
    message: message,
    onRetry: onRetry,
    onBack: () => {
      wx.navigateBack()
    }
  })
}

module.exports = {
  showError,
  showNetworkError,
  showLoadError
}
