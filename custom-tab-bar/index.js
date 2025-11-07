Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#2D5B27",
    list: [
      { pagePath: "/pages/index/index", text: "首页", icon: "/images/shouye.svg" },
      { pagePath: "/pages/guide/guide", text: "导览", icon: "/images/dl.svg" },
      { pagePath: "/pages/category/category", text: "商城", icon: "/images/sc.svg" },
      { pagePath: "/pages/user/user", text: "我的", icon: "/images/me.svg" }
    ]
  },
  attached() {},
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({url})
    }
  }
})

