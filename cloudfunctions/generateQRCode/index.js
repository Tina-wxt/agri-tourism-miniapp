// 云函数：生成小程序码
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const { spotId, spotName, type = 'spot' } = event
  
  try {
    // 参数验证
    if (!spotId) {
      return {
        success: false,
        message: '参数错误：缺少ID'
      }
    }
    
    // 根据类型确定跳转页面
    let page = ''
    if (type === 'spot') {
      page = 'pages/spot-detail/spot-detail'
    } else if (type === 'product') {
      page = 'pages/product-detail/product-detail'
    } else {
      page = 'pages/index/index'
    }
    
    // 调用微信接口生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: `${type}Id=${spotId}`,  // 参数（最多32个字符）
      page: page,                     // 跳转页面
      width: 280,                     // 宽度
      autoColor: false,               // 不自动配色
      lineColor: {                    // 南溪绿色
        r: 45,
        g: 91,
        b: 39
      },
      isHyaline: false               // 不透明底色
    })
    
    // 上传到云存储
    const cloudPath = `qrcodes/${type}_${spotId}_${Date.now()}.png`
    const upload = await cloud.uploadFile({
      cloudPath: cloudPath,
      fileContent: result.buffer
    })
    
    return {
      success: true,
      message: '生成成功',
      data: {
        fileID: upload.fileID,        // 云存储文件ID
        cloudPath: cloudPath,
        type: type,
        id: spotId,
        name: spotName || ''
      }
    }
    
  } catch (error) {
    console.error('生成小程序码失败:', error)
    return {
      success: false,
      message: '生成失败：' + error.message,
      error: error
    }
  }
}
