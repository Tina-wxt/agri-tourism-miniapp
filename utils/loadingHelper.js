// utils/loadingHelper.js
// 全局加载状态管理

const app = getApp()

/**
 * 显示加载弹窗（带溪小柚图片）
 * @param {string} title - 加载标题，默认"加载中..."
 */
function showLoading(title = '加载中...') {
  // 使用微信原生加载框
  wx.showLoading({
    title: title,
    mask: true
  })
}

/**
 * 隐藏加载弹窗
 */
function hideLoading() {
  wx.hideLoading()
}

/**
 * 显示自定义加载弹窗（带溪小柚图片）
 * @param {Object} options - 配置选项
 * @param {string} options.title - 标题
 * @param {string} options.subtitle - 副标题
 * @param {number} options.duration - 显示时长（毫秒）
 */
function showCustomLoading(options = {}) {
  const {
    title = '加载中...',
    subtitle = '请稍候',
    duration = 0
  } = options

  // 如果页面有溪小柚弹窗组件，使用自定义弹窗
  const pages = getCurrentPages()
  if (pages.length > 0) {
    const currentPage = pages[pages.length - 1]
    if (currentPage && currentPage.selectComponent) {
      const popup = currentPage.selectComponent('#loadingPopup')
      if (popup) {
        popup.show({
          image: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_思考.png',
          title: title,
          subtitle: subtitle,
          autoCloseDuration: duration,
          showCloseHint: false
        })
        return
      }
    }
  }

  // 如果没有自定义弹窗，使用原生加载框
  showLoading(title)
}

/**
 * 隐藏自定义加载弹窗
 */
function hideCustomLoading() {
  const pages = getCurrentPages()
  if (pages.length > 0) {
    const currentPage = pages[pages.length - 1]
    if (currentPage && currentPage.selectComponent) {
      const popup = currentPage.selectComponent('#loadingPopup')
      if (popup) {
        popup.close()
        return
      }
    }
  }

  // 如果没有自定义弹窗，隐藏原生加载框
  hideLoading()
}

module.exports = {
  showLoading,
  hideLoading,
  showCustomLoading,
  hideCustomLoading
}
