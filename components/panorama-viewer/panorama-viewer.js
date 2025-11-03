// components/panorama-viewer/panorama-viewer.js
// 360度全景浏览器组件（增强版）

Component({
  properties: {
    // 全景图列表
    images: {
      type: Array,
      value: []
    },
    // 是否显示
    show: {
      type: Boolean,
      value: false
    },
    // 热点标注
    hotspots: {
      type: Array,
      value: [] // [{id, name, position: {x, y}, description, icon}]
    }
  },

  data: {
    currentIndex: 0,
    showHotspotDetail: false,
    selectedHotspot: null
  },

  methods: {
    // 切换全景图
    onChange(e) {
      this.setData({
        currentIndex: e.detail.current
      })
    },

    // 关闭全景浏览器
    close() {
      this.triggerEvent('close')
    },

    // 点击热点
    onHotspotClick(e) {
      const { hotspot } = e.currentTarget.dataset
      this.setData({
        showHotspotDetail: true,
        selectedHotspot: hotspot
      })
    },

    // 关闭热点详情
    closeHotspotDetail() {
      this.setData({
        showHotspotDetail: false,
        selectedHotspot: null
      })
    },

    // 导航到热点
    navigateToHotspot(e) {
      const { url } = e.currentTarget.dataset
      if (url) {
        wx.navigateTo({ url })
      }
      this.closeHotspotDetail()
    }
  }
})

