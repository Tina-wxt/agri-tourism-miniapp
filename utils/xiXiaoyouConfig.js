/**
 * 溪小柚形象配置库
 * 统一管理所有溪小柚图片、话术、动画
 */

const XI_XIAOYOU_IMAGES = {
  // 核心头像
  avatar: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_AI对话专用头像.png',
  full2D: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚-2维.png',
  full3D: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_3维.png',

  // 欢迎/问候
  welcome: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/你好呀~我是溪小柚.png',
  welcomeFarm: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_欢迎来我的农场.png',
  welcomeShop: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_欢迎大家购买.png',

  // 功能指向
  guideBoard: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_举导览牌.png',
  pointing: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_功能指向.png',
  rice: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/柚小溪_这是我们南溪镇的水稻.png',

  // 情感反馈
  thinking: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_正在思考（歪头托腮）.png',
  loading: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_加载状态（眼镜扫描特效）.png',
  empty: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_空内容页面（摊手表情）.png',
  error: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_错误提示（抓头无奈）.png',
  expecting: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_正在思考（歪头托腮）.png', // 使用"思考"作为期待表情

  // 成功庆祝
  celebrate: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_庆祝.png',
  checkinSuccess: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_打卡成功庆祝.png',
  paymentSuccess: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_支付成功.png',
  delicious: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/好好吃~.png',
  happy: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/好好吃~.png', // 使用"好好吃~"作为开心表情

  // 商业展示
  basket: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_商城推荐（提竹篮展示）.png',
  basketAlt: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_商城推荐（提竹篮展示）(1).png',
  heritage: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_非遗介绍（龙舟划桨动作）.png',
  guideBoard2: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/溪小柚/溪小柚_举导览牌(1).png'
};

const XI_XIAOYOU_DIALOGS = {
  // AI助手欢迎语
  aiWelcome: [
    "你好呀~我是溪小柚，南溪的本地小向导！有什么想了解的呢？🌊",
    "欢迎来到南溪水乡！我是溪小柚，很高兴为你服务呢~✨",
    "哈喽~我是溪小柚！想听我讲讲南溪的故事吗？🍄"
  ],

  // 打卡相关
  checkin: {
    success: [
      "哇塞！打卡成功啦！+10积分到手！🎉",
      "恭喜你呀~又解锁一个景点徽章！继续加油呢~💪",
      "太棒了！你已经打卡了这么多地方！溪小柚为你骄傲~🌟"
    ],
    guide: "点击下方按钮扫描二维码，就能打卡啦呢~"
  },

  // 订单相关
  order: {
    success: [
      "订单已确认！溪小柚已经通知农户准备新鲜农产啦~🍄",
      "下单成功！坐等收货吧，保证是最新鲜的哦~📦",
      "感谢你的支持！南溪的农产品会很快送到你手里~🚚"
    ],
    guide: "选择你喜欢的农产品，溪小柚帮你推荐最好的~"
  },

  // 推荐相关
  recommend: {
    spot: "这个景点可是南溪必打卡之地！溪小柚强烈推荐哦~🏞️",
    product: "这可是咱们南溪的特产红松茸！营养又美味呢~🍄",
    activity: "这场活动超级有趣！溪小柚也想参加呀~🎭",
    heritage: "这是南溪的非遗文化，龙舟划桨的精妙之处就在这呢~🚣"
  },

  // 状态提示
  status: {
    loading: "溪小柚正在努力查找中，请稍候呢~",
    empty: "这里还空空的呢，溪小柚也没找到内容~😅",
    error: "哎呀，好像出了点小问题呢...溪小柚再试一次~🤔",
    networkError: "网络好像不太稳定呀，要不刷新一下试试？"
  },

  // 功能指引
  guide: {
    ar: "戴上AR眼镜，用手机扫一扫，景点就活起来啦~📱",
    map: "点击地图，溪小柚带你规划最佳路线~🗺️",
    search: "告诉溪小柚你想找什么，我来帮你搜索~🔍",
    points: "积分可以兑换好东西哦！溪小柚帮你看看有什么~💎"
  },

  // 农场欢迎
  farm: "欢迎来到我的农场！这里有最新鲜的南溪农产品~🌾",

  // 商城欢迎
  shop: "欢迎来逛溪小柚的农产商城！都是南溪的特产呢~🛍️"
};

/**
 * 获取随机欢迎语
 */
function getRandomDialog(dialogArray) {
  if (Array.isArray(dialogArray)) {
    return dialogArray[Math.floor(Math.random() * dialogArray.length)];
  }
  return dialogArray;
}

/**
 * 获取场景对应的溪小柚形象
 */
function getImageByScene(scene) {
  const sceneMap = {
    'welcome': XI_XIAOYOU_IMAGES.welcome,
    'ai-avatar': XI_XIAOYOU_IMAGES.avatar,
    'thinking': XI_XIAOYOU_IMAGES.thinking,
    'loading': XI_XIAOYOU_IMAGES.loading,
    'empty': XI_XIAOYOU_IMAGES.empty,
    'error': XI_XIAOYOU_IMAGES.error,
    'checkin-success': XI_XIAOYOU_IMAGES.checkinSuccess,
    'payment-success': XI_XIAOYOU_IMAGES.paymentSuccess,
    'guide-board': XI_XIAOYOU_IMAGES.guideBoard,
    'basket': XI_XIAOYOU_IMAGES.basket,
    'heritage': XI_XIAOYOU_IMAGES.heritage,
    'farm': XI_XIAOYOU_IMAGES.welcomeFarm,
    'shop': XI_XIAOYOU_IMAGES.welcomeShop,
    'delicious': XI_XIAOYOU_IMAGES.delicious,
    'rice': XI_XIAOYOU_IMAGES.rice,
    'celebrate': XI_XIAOYOU_IMAGES.celebrate,
    'full-2d': XI_XIAOYOU_IMAGES.full2D,
    'full-3d': XI_XIAOYOU_IMAGES.full3D
  };
  return sceneMap[scene] || XI_XIAOYOU_IMAGES.full2D;
}

/**
 * 获取场景对应的话术
 */
function getDialogByScene(scene, type = 'default') {
  const dialogMap = {
    'checkin-success': XI_XIAOYOU_DIALOGS.checkin.success,
    'order-success': XI_XIAOYOU_DIALOGS.order.success,
    'ai-welcome': XI_XIAOYOU_DIALOGS.aiWelcome,
    'loading': XI_XIAOYOU_DIALOGS.status.loading,
    'empty': XI_XIAOYOU_DIALOGS.status.empty,
    'error': XI_XIAOYOU_DIALOGS.status.error,
    'farm': XI_XIAOYOU_DIALOGS.farm,
    'shop': XI_XIAOYOU_DIALOGS.shop
  };
  const dialog = dialogMap[scene];
  return getRandomDialog(dialog || '溪小柚在这呢~');
}

module.exports = {
  XI_XIAOYOU_IMAGES,
  XI_XIAOYOU_DIALOGS,
  getRandomDialog,
  getImageByScene,
  getDialogByScene
};
