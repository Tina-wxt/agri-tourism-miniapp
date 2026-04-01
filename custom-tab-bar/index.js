Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#2D5B27",
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/首页图标.png",
        selectedIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/底部导航栏/溪小柚_首页.png"
      },
      {
        pagePath: "/pages/trip/trip",
        text: "AI攻略",
        icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/攻略图标.png",
        selectedIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/底部导航栏/溪小柚_我的.png"
      },
      {
        pagePath: "/pages/guide/guide",
        text: "导览",
        icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/导览图标.png",
        selectedIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/底部导航栏/溪小柚_导览.png"
      },
      {
        pagePath: "/pages/traceability/traceability",
        text: "智慧农场",
        icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/农场图标.png",
        selectedIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/底部导航栏/柚小溪_这是我们南溪镇的水稻.png"
      },
      {
        pagePath: "/pages/user/user",
        text: "我的",
        icon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/首页更新图标/我的图标.png",
        selectedIcon: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/底部导航栏/溪小柚_我的.png"
      }
    ]
  },
  attached() {
    this.preloadSelectedIcons()
  },
  methods: {
    preloadSelectedIcons() {
      const list = this.data.list
      const cloudPaths = []

      list.forEach(item => {
        if (item.selectedIcon && item.selectedIcon.startsWith('cloud://')) {
          cloudPaths.push(item.selectedIcon)
        }
      })

      if (cloudPaths.length === 0) {
        return
      }

      wx.cloud.getTempFileURL({
        fileList: cloudPaths,
        success: (res) => {
          if (res.fileList && res.fileList.length > 0) {
            const urlMap = {}
            res.fileList.forEach(file => {
              if (file.status === 0 && file.tempFileURL) {
                urlMap[file.fileID] = file.tempFileURL
              }
            })

            const updatedList = list.map(item => {
              if (item.selectedIcon && item.selectedIcon.startsWith('cloud://') && urlMap[item.selectedIcon]) {
                return {
                  ...item,
                  selectedIcon: urlMap[item.selectedIcon]
                }
              }
              return item
            })

            this.setData({ list: updatedList })
          }
        },
        fail: (err) => {
          console.error('预加载选中图标失败:', err)
        }
      })
    },
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({ url })
    }
  }
})
