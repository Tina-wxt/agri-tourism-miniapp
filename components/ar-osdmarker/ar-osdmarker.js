Component({
    behaviors: [require('../common/share-behavior')],
    properties: {
      markerImg: {
        type: String,
        value: ''
      },
      modelPath: {
        type: String,
        value: 'https://mmbizwxaminiprogram-1258344707.cos.ap-guangzhou.myqcloud.com/xr-frame/demo/butterfly/index.glb'
      },
      modelRotation: {
        type: String,
        value: "0 0 0"
      }
    },
    data: {
      loaded: false,
      arReady: false
    },
    lifetimes: {
      attached() {
        console.log('OSDMarker组件加载，markerImg:', this.properties.markerImg);
      }
    },
    methods: {
      // 场景准备就绪
      handleReady({ detail }) {
        this.scene = detail.value;
      },
      // 资源加载进度
      handleAssetsProgress({ detail }) {
        console.log('assets progress', detail.value);
      },
      handleAssetsLoaded({ detail }) {
        this.setData({ loaded: true });
      },
      handleARReady({ detail }) {
        this.setData({ arReady: true });
      },
      // AR 追踪器状态变化
      handleARTracker({ detail }) {
        console.log('OSD Tracker 状态变更:', detail);
        this.triggerEvent('arTrackerState', detail);
      }
    }
  });