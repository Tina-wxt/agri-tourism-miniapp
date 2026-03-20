/**
 * 统一的错误处理工具
 */

/**
 * 处理云函数错误
 * @param {Error} error - 错误对象
 * @param {String} defaultMessage - 默认错误消息
 */
function handleCloudError(error, defaultMessage = '操作失败，请稍后重试') {
  console.error('Cloud function error:', error)
  
  let message = defaultMessage
  
  // 如果错误对象中有具体消息，使用具体消息
  if (error && error.message) {
    message = error.message
  }
  
  wx.showToast({
    title: message,
    icon: 'none',
    duration: 2500
  })
  
  return message
}

/**
 * 显示成功提示
 * @param {String} message - 成功消息
 */
function handleSuccess(message = '操作成功') {
  wx.showToast({
    title: message,
    icon: 'success',
    duration: 2000
  })
}

/**
 * 显示加载提示
 * @param {String} title - 加载提示文字
 */
function showLoading(title = '加载中...') {
  wx.showLoading({
    title: title,
    mask: true
  })
}

/**
 * 隐藏加载提示
 */
function hideLoading() {
  wx.hideLoading()
}

/**
 * 显示确认对话框
 * @param {String} content - 对话框内容
 * @param {String} title - 对话框标题
 */
function showConfirm(content, title = '提示') {
  return new Promise((resolve, reject) => {
    wx.showModal({
      title: title,
      content: content,
      success(res) {
        if (res.confirm) {
          resolve(true)
        } else {
          resolve(false)
        }
      },
      fail() {
        reject(false)
      }
    })
  })
}

/**
 * 处理网络错误
 */
function handleNetworkError() {
  wx.showToast({
    title: '网络连接失败，请检查网络设置',
    icon: 'none',
    duration: 2500
  })
}

/**
 * 处理权限错误
 */
function handlePermissionError(permission = '该功能') {
  wx.showModal({
    title: '权限不足',
    content: `使用${permission}需要相应权限，请前往设置`,
    confirmText: '去设置',
    success(res) {
      if (res.confirm) {
        wx.openSetting()
      }
    }
  })
}

module.exports = {
  handleCloudError,
  handleSuccess,
  showLoading,
  hideLoading,
  showConfirm,
  handleNetworkError,
  handlePermissionError
}

