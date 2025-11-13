/**
 * 溪小柚通用组件
 * 支持多种场景、动画、话术
 */

const { XI_XIAOYOU_IMAGES, getImageByScene, getDialogByScene } = require('../../utils/xiXiaoyouConfig');

Component({
  properties: {
    // 场景类型
    scene: {
      type: String,
      value: 'welcome',
      observer(newVal) {
        this.updateScene(newVal);
      }
    },
    // 是否显示
    show: {
      type: Boolean,
      value: true
    },
    // 是否显示话术
    showDialog: {
      type: Boolean,
      value: true
    },
    // 自定义话术
    customDialog: {
      type: String,
      value: ''
    },
    // 动画类型
    animation: {
      type: String,
      value: 'fade' // fade, bounce, slide, scale
    },
    // 是否循环动画
    loop: {
      type: Boolean,
      value: false
    },
    // 大小
    size: {
      type: String,
      value: 'medium' // small, medium, large
    },
    // 点击回调
    clickable: {
      type: Boolean,
      value: false
    }
  },

  data: {
    imageUrl: '',
    dialog: '',
    animationClass: '',
    isAnimating: false
  },

  lifetimes: {
    attached() {
      this.updateScene(this.properties.scene);
    }
  },

  methods: {
    /**
     * 更新场景
     */
    updateScene(scene) {
      const imageUrl = getImageByScene(scene);
      const dialog = this.properties.customDialog || getDialogByScene(scene);
      
      this.setData({
        imageUrl,
        dialog
      });

      // 触发动画
      this.playAnimation();
    },

    /**
     * 播放动画
     */
    playAnimation() {
      const { animation, loop } = this.properties;
      
      if (!animation) return;

      this.setData({
        isAnimating: true,
        animationClass: `xi-xiaoyou-${animation}`
      });

      if (!loop) {
        setTimeout(() => {
          this.setData({
            isAnimating: false,
            animationClass: ''
          });
        }, 1000);
      }
    },

    /**
     * 点击处理
     */
    onTap() {
      if (this.properties.clickable) {
        this.triggerEvent('tap', {
          scene: this.properties.scene
        });
      }
    },

    /**
     * 外部调用：触发特定动画
     */
    triggerAnimation(animationType) {
      this.setData({
        animation: animationType
      });
      this.playAnimation();
    },

    /**
     * 外部调用：更新话术
     */
    updateDialog(newDialog) {
      this.setData({
        dialog: newDialog
      });
    },

    /**
     * 外部调用：切换场景
     */
    switchScene(newScene) {
      this.setData({
        scene: newScene
      });
      this.updateScene(newScene);
    }
  }
});
