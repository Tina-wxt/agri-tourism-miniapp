class FileTempUrl {
  /**
   * 获取临时文件URL
   * @param {string} fileId - 云存储文件ID
   * @param {number} maxAge - URL有效时间（秒），默认1小时
   * @returns {Promise<string>} 返回临时URL的Promise
   */
  static async getFileTempUrl(fileId, maxAge = 60 * 60) {
    try {
      const result = await wx.cloud.getTempFileURL({
        fileList: [{
          fileID: fileId,
          maxAge: maxAge,
        }]
      });

      if (result.fileList && 
          result.fileList[0] && 
          result.fileList[0].status === 0) {
        return result.fileList[0].tempFileURL;
      } else {
        throw new Error(`获取临时URL失败: ${result.fileList[0]?.errMsg || '未知错误'}`);
      }
    } catch (error) {
      console.error('获取临时URL错误:', error);
      throw error;
    }
  }

  /**
   * 批量获取临时文件URL
   * @param {Array<{fileID: string, maxAge?: number}>} fileConfigs - 文件配置数组
   * @returns {Promise<Array<string>>}
   */
  static async getBatchFileTempUrls(fileConfigs) {
    try {
      const result = await wx.cloud.getTempFileURL({
        fileList: fileConfigs.map(config => ({
          fileID: config.fileID,
          maxAge: config.maxAge || 60 * 60,
        }))
      });

      return result.fileList.map(item => {
        if (item.status === 0) {
          return item.tempFileURL;
        } else {
          throw new Error(`文件${item.fileID}获取失败: ${item.errMsg}`);
        }
      });
    } catch (error) {
      console.error('批量获取临时URL错误:', error);
      throw error;
    }
  }
}

module.exports = FileTempUrl;