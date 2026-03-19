{
  "pages": [
    "pages/index/index",
    "pages/guide/guide",
    "pages/map-guide/map-guide",
    "pages/ai-assistant/ai-assistant",
    "pages/voice-call/voice-call",
    "pages/ar-view/ar-view",
    "pages/category/category",
    "pages/cart/cart",
    "pages/user/user",
    "pages/activity-detail/activity-detail",
    "pages/hotel-list/hotel-list",
    "pages/hotel-detail/hotel-detail",
    "pages/hotel-order-list/hotel-order-list",
    "pages/spot-detail/spot-detail",
    "pages/global-search/global-search",
    "pages/forum/forum",
    "pages/publish-post/publish-post",
    "pages/post-detail/post-detail",
    "pages/heritage/heritage",
    "pages/product-detail/product-detail",
    "pages/order-confirm/order-confirm",
    "pages/payment/payment",
    "pages/order-list/order-list",
    "pages/order-detail/order-detail",
    "pages/points-history/points-history",
    "pages/points-exchange/points-exchange",
    "pages/address-list/address-list",
    "pages/address-edit/address-edit",
    "pages/favorites/favorites",
    "pages/coupon/coupon",
    "pages/my-activities/my-activities",
    "pages/search/search",
    "pages/checkin-progress/checkin-progress",
    "pages/leaderboard/leaderboard",
    "pages/traceability/traceability",
    "pages/planting-game/planting-game",
    "pages/qrcode-generator/qrcode-generator",
    "pages/ticket-verify/ticket-verify",
    "pages/culture-knowledge/culture-knowledge",
    "pages/culture-knowledge-detail/culture-knowledge-detail",
    "pages/nanxi-vision/nanxi-vision",
    "pages/my-owned/my-owned",
    "pages/owned-item-detail/owned-item-detail",
    "pages/aftersale/aftersale",
    "pages/help/help",
    "pages/customer-service/customer-service",
    "pages/setting/setting",
    "pages/security/security",
    "pages/user-agreement/user-agreement",
    "pages/privacy-policy/privacy-policy",
    "pages/traffic/traffic",
    "pages/weather/weather",
    "pages/weather-15day/weather-15day",
    "pages/image-viewer/image-viewer",
    "pages/admin/home/home",
    "pages/admin/spot-create/spot-create",
    "pages/admin/product-create/product-create"
  ],
  "window": {
    "backgroundTextStyle": "light",
    "navigationBarBackgroundColor": "#2D5B27",
    "navigationBarTitleText": "南溪水乡文旅",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#f5f5f5"
  },
  "tabBar": {
    "custom": true,
    "color": "#666666",
    "selectedColor": "#2D5B27",
    "backgroundColor": "#ffffff",
    "borderStyle": "white",
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页"
      },
      {
        "pagePath": "pages/guide/guide",
        "text": "导览"
      },
      {
        "pagePath": "pages/category/category",
        "text": "商城"
      },
      {
        "pagePath": "pages/user/user",
        "text": "我的"
      }
    ]
  },
  "usingComponents": {
    "ai-float-button": "/components/ai-float-button/ai-float-button",
    "van-button": "@vant/weapp/button/index",
    "van-card": "@vant/weapp/card/index",
    "van-stepper": "@vant/weapp/stepper/index",
    "van-submit-bar": "@vant/weapp/submit-bar/index",
    "van-tag": "@vant/weapp/tag/index",
    "van-icon": "@vant/weapp/icon/index",
    "van-cell": "@vant/weapp/cell/index",
    "van-cell-group": "@vant/weapp/cell-group/index",
    "van-search": "@vant/weapp/search/index",
    "van-goods-action": "@vant/weapp/goods-action/index",
    "van-goods-action-icon": "@vant/weapp/goods-action-icon/index",
    "van-goods-action-button": "@vant/weapp/goods-action-button/index",
    "van-checkbox": "@vant/weapp/checkbox/index",
    "van-checkbox-group": "@vant/weapp/checkbox-group/index",
    "van-field": "@vant/weapp/field/index",
    "van-toast": "@vant/weapp/toast/index",
    "van-dialog": "@vant/weapp/dialog/index",
    "van-swipe-cell": "@vant/weapp/swipe-cell/index",
    "van-radio": "@vant/weapp/radio/index",
    "van-radio-group": "@vant/weapp/radio-group/index",
    "van-tabs": "@vant/weapp/tabs/index",
    "van-tab": "@vant/weapp/tab/index",
    "van-empty": "@vant/weapp/empty/index",
    "van-divider": "@vant/weapp/divider/index",
    "van-image": "@vant/weapp/image/index",
    "van-switch": "@vant/weapp/switch/index",
    "van-area": "@vant/weapp/area/index",
    "van-popup": "@vant/weapp/popup/index",
    "van-loading": "@vant/weapp/loading/index",
    "van-rate": "@vant/weapp/rate/index"
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents",
  "permission": {
    "scope.userLocation": {
      "desc": "您的位置信息将用于提供更好的服务"
    },
    "scope.record": {
      "desc": "用于语音通话功能，让溪小柚听到您说的话"
    }
  },
  "requiredPrivateInfos": [
    "chooseAddress",
    "getLocation"
  ]
}
