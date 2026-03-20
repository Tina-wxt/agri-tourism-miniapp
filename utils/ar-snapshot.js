/**
 * AR 快照生成
 */
class ARSnapshotUtils {
  static async generateSnapshot(page, canvasId, spotData, width, height, bgPath, options = {}) {
    return new Promise(async (resolve, reject) => {
      try {
        console.log('[ARSnapshotUtils] generateSnapshot', { bgPath });

        const themeColor = options.themeColor || "#cbd35c";

        // 获取 canvas
        const canvas = await new Promise((res, rej) => {
          wx.createSelectorQuery()
            .in(page)
            .select(`#${canvasId}`)
            .node()
            .exec(r => {
              if (r[0]?.node) res(r[0].node);
              else rej("Canvas 节点获取失败");
            });
        });

        // set size
        const cw = Math.min(width, 1080);
        const ch = Math.min(height, 1920);
        const dpr = wx.getWindowInfo().pixelRatio;

        canvas.width = cw * dpr;
        canvas.height = ch * dpr;

        const ctx = canvas.getContext("2d");
        ctx.scale(dpr, dpr);

        // 加载背景图
        const img = canvas.createImage();
        img.onload = () => {
          const ratio = img.width / img.height;
          const realH = cw / ratio;

          // ====== 绘制背景 ======
          ctx.drawImage(img, 0, 0, cw, realH);

          // ====== 底部白色信息卡 ======
          const cardH = 300;
          const cardY = ch - cardH - 40;

          ctx.shadowColor = "rgba(0,0,0,0.12)";
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 6;

          ctx.fillStyle = "#fff";
          this._drawRoundRect(ctx, 30, cardY, cw - 60, cardH, 30);
          ctx.fill();

          ctx.shadowColor = "transparent";

          // ====== 地点图标 + 景点名称 ======
          ctx.textAlign = "center";

          const titleY = cardY + 80;
          ctx.fillStyle = "#333";
          ctx.font = `bold ${Math.floor(cw * 0.065)}px sans-serif`;

          const spotName = spotData?.name || "未知景点";

          ctx.fillText(`📍 ${spotName}`, cw / 2, titleY);

          // ====== 日期 ======
          const now = new Date();
          const dateStr =
            `${now.getFullYear()}.` +
            `${String(now.getMonth() + 1).padStart(2, "0")}.` +
            `${String(now.getDate()).padStart(2, "0")}`;

          ctx.fillStyle = "#666";
          ctx.font = `bold ${Math.floor(cw * 0.045)}px sans-serif`;
          ctx.fillText(dateStr, cw / 2, cardY + 150);

          // ====== 用户名（主题色） ======
          const userName = options.userName || "游客";

          ctx.fillStyle = themeColor;
          ctx.font = `bold ${Math.floor(cw * 0.05)}px sans-serif`;
          ctx.fillText(`${userName} · 打卡成功`, cw / 2, cardY + 220);

          // ====== 导出 ======
          wx.canvasToTempFilePath({
            canvas,
            destWidth: cw,
            destHeight: ch,
            quality: 0.92,
            fileType: "jpg",
            success(res) {
              console.log("[ARSnapshotUtils] 导出成功:", res.tempFilePath);
              resolve(res.tempFilePath);
            },
            fail(err) {
              console.error("导出失败:", err);
              reject("canvas 导出失败");
            }
          });
        };

        img.onerror = err => {
          reject("背景图加载失败");
        };

        // 处理 temp 文件
        if (bgPath.startsWith("wxfile://tmp")) {
          try {
            const saved = await new Promise(resolve => {
              wx.saveFile({
                tempFilePath: bgPath,
                success: resolve,
                fail: () => resolve(null)
              });
            });
            if (saved?.savedFilePath) bgPath = saved.savedFilePath;
          } catch { }
        }

        img.src = bgPath;
      } catch (err) {
        console.error("generateSnapshot 错误:", err);
        reject(err);
      }
    });
  }

  /** 通用圆角绘制 */
  static _drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
module.exports = ARSnapshotUtils;