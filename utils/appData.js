// 统一的应用数据源
// 所有页面（首页、搜索、商城等）都从这个文件获取数据

module.exports = {
  // 农产品数据
  products: [
    { 
      id: 1, 
      name: "登峰村红松茸", 
      price: 39.9, 
      sales: 1256,
      description: "新鲜红松茸，营养丰富",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr1.png",
      link: "/pages/product-detail/product-detail?id=1" 
    },
    { 
      id: 2, 
      name: "水培樱桃番茄", 
      price: 29.9, 
      sales: 892,
      description: "水培种植，口感甜美",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/spyt1.png",
      link: "/pages/product-detail/product-detail?id=2" 
    },
    { 
      id: 3, 
      name: "大陇淮山", 
      price: 19.9, 
      sales: 1523,
      description: "传统淮山，营养价值高",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dlhs1.jpg",
      link: "/pages/product-detail/product-detail?id=3" 
    },
    { 
      id: 4, 
      name: "南溪土蜂蜜", 
      price: 68, 
      sales: 2156,
      description: "纯天然土蜂蜜，营养丰富",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/fm1.png",
      link: "/pages/product-detail/product-detail?id=4" 
    },
    { 
      id: 5, 
      name: "当季新鲜柑橘", 
      price: 35.8, 
      sales: 1867,
      description: "当季新鲜柑橘，甜度高",
      img: "https://via.placeholder.com/200/FF9800/FFFFFF?text=柑橘",
      link: "/pages/product-detail/product-detail?id=5" 
    },
    { 
      id: 6, 
      name: "有机蔬菜礼盒", 
      price: 58, 
      sales: 956,
      description: "有机种植，健康安全",
      img: "https://via.placeholder.com/200/8BC34A/FFFFFF?text=蔬菜",
      link: "/pages/product-detail/product-detail?id=6" 
    },
    { 
      id: 7, 
      name: "山泉米 10斤装", 
      price: 45, 
      sales: 1523,
      description: "山泉灌溉，口感香甜",
      img: "https://via.placeholder.com/200/81C784/FFFFFF?text=山泉米",
      link: "/pages/product-detail/product-detail?id=7" 
    }
  ],

  // 景点数据
  scenic: [
    { 
      id: 1, 
      name: "南溪古镇", 
      description: "南溪水乡",
      rating: 4.8,
      checkIns: 5230,
      desc: "南溪水乡",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/nxgz1.png",
      link: "/pages/spot-detail/spot-detail?id=1" 
    },
    { 
      id: 2, 
      name: "兰寨江南文化创意基地", 
      description: "南江文脉・艺创新生地",
      rating: 4.7,
      checkIns: 4180,
      desc: "南江文脉・艺创新生地",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lz1.png",
      link: "/pages/spot-detail/spot-detail?id=2" 
    },
    { 
      id: 3, 
      name: "大湾古村", 
      description: "千年古村落",
      rating: 4.6,
      checkIns: 2890,
      desc: "千年古村落",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/dw1.png",
      link: "/pages/spot-detail/spot-detail?id=3" 
    },
    { 
      id: 4, 
      name: "洪山洞自然保护区", 
      description: "自然生态宝地",
      rating: 4.5,
      checkIns: 1890,
      desc: "自然生态宝地",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsd1.png",
      link: "/pages/spot-detail/spot-detail?id=4" 
    },
    { 
      id: 5, 
      name: "南溪古街", 
      description: "千年古镇，明清建筑",
      rating: 4.8,
      checkIns: 5230,
      img: "https://via.placeholder.com/200/42A5F5/FFFFFF?text=古街",
      link: "/pages/spot-detail/spot-detail?id=5" 
    },
    { 
      id: 6, 
      name: "云台山风景区", 
      description: "登高望远，云海日出",
      rating: 4.7,
      checkIns: 4180,
      img: "https://via.placeholder.com/200/5C6BC0/FFFFFF?text=云台山",
      link: "/pages/spot-detail/spot-detail?id=6" 
    },
    { 
      id: 7, 
      name: "南溪文庙", 
      description: "明代建筑，文化底蕴",
      rating: 4.6,
      checkIns: 2890,
      img: "https://via.placeholder.com/200/7E57C2/FFFFFF?text=文庙",
      link: "/pages/spot-detail/spot-detail?id=7" 
    }
  ],

  // 美食数据
  foods: [
    { 
      id: 1, 
      name: "南溪豆腐脑", 
      price: 12, 
      rating: 4.9, 
      shop: "百年老店", 
      checkIns: 1520,
      description: "南溪豆腐脑",
      img: "https://via.placeholder.com/200/FF9800/FFFFFF?text=豆腐脑",
      link: "/pages/spot-detail/spot-detail?id=1" 
    },
    { 
      id: 2, 
      name: "南溪烧鹅", 
      price: 88, 
      rating: 4.8, 
      shop: "老字号", 
      checkIns: 2340,
      description: "南溪烧鹅",
      img: "https://via.placeholder.com/200/FFA726/FFFFFF?text=烧鹅",
      link: "/pages/spot-detail/spot-detail?id=2" 
    },
    { 
      id: 3, 
      name: "竹筒饭", 
      price: 28, 
      rating: 4.7, 
      shop: "农家乐", 
      checkIns: 980,
      description: "竹筒饭",
      img: "https://via.placeholder.com/200/8BC34A/FFFFFF?text=竹筒饭",
      link: "/pages/spot-detail/spot-detail?id=3" 
    },
    { 
      id: 4, 
      name: "南溪米粉", 
      price: 15, 
      rating: 4.6, 
      shop: "传统小店", 
      checkIns: 1200,
      description: "南溪米粉",
      img: "https://via.placeholder.com/200/FF7043/FFFFFF?text=米粉",
      link: "/pages/spot-detail/spot-detail?id=4" 
    }
  ],

  // 非遗数据
  heritage: [
    { 
      id: 1, 
      name: "精品蜀绣双面绣", 
      description: "国家级非遗",
      price: 2880, 
      tags: ['国家级', '纯手工'],
      rating: 4.9,
      img: "https://via.placeholder.com/200/AB47BC/FFFFFF?text=蜀绣",
      link: "/pages/heritage/heritage?id=1" 
    },
    { 
      id: 2, 
      name: "蜀锦手机壳", 
      description: "省级非遗",
      price: 128, 
      tags: ['文创', '实用'],
      rating: 4.7,
      img: "https://via.placeholder.com/200/9C27B0/FFFFFF?text=蜀锦",
      link: "/pages/heritage/heritage?id=2" 
    },
    { 
      id: 3, 
      name: "蜀绣DIY体验课", 
      description: "非遗体验",
      price: 199, 
      tags: ['体验', '学习'],
      rating: 4.8,
      img: "https://via.placeholder.com/200/EC407A/FFFFFF?text=DIY",
      link: "/pages/heritage/heritage?id=3" 
    },
    { 
      id: 4, 
      name: "竹编工艺品", 
      description: "传统手工艺",
      price: 88, 
      tags: ['传统', '手工'],
      rating: 4.6,
      img: "https://via.placeholder.com/200/66BB6A/FFFFFF?text=竹编",
      link: "/pages/heritage/heritage?id=4" 
    }
  ],

  // 活动数据
  activities: [
    { 
      id: 1, 
      name: "中秋乌篷船巡游", 
      time: "9月15日", 
      place: "大港码头",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/lzj.png",
      link: "/pages/activity-detail/activity-detail?id=1" 
    },
    { 
      id: 2, 
      name: "红松茸采摘节", 
      time: "10月20日", 
      place: "登峰村基地",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/hsr.png",
      link: "/pages/activity-detail/activity-detail?id=2" 
    },
    { 
      id: 3, 
      name: "潮剧表演", 
      time: "每周六", 
      place: "南溪文化广场",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/cj1.png",
      link: "/pages/activity-detail/activity-detail?id=3" 
    },
    { 
      id: 4, 
      name: "龙舟竞渡", 
      time: "端午节", 
      place: "南溪水道",
      img: "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/activities/jd1.png",
      link: "/pages/activity-detail/activity-detail?id=4" 
    }
  ]
}
