// components/publish-modal/publish-modal.js
Component({
  properties: {
    // 是否显示弹窗
    show: {
      type: Boolean,
      value: false
    }
  },

  data: {
    content: '',
    images: [],
    publishing: false
  },

  methods: {
    // 关闭弹窗
    onClose() {
      this.setData({
        content: '',
        images: [],
        publishing: false
      })
      this.triggerEvent('close')
    },

    // 内容输入
    onContentInput(e) {
      this.setData({ content: e.detail.value })
    },

    // 图片上传
    onAfterRead(e) {
      const { file } = e.detail
      const fileList = this.data.images
      
      if (Array.isArray(file)) {
        fileList.push(...file)
      } else {
        fileList.push(file)
      }
      
      this.setData({ images: fileList })
    },

    // 删除图片
    onDeleteImage(e) {
      const { index } = e.detail
      const fileList = this.data.images
      fileList.splice(index, 1)
      this.setData({ images: fileList })
    },

    // 提交发布
    async onSubmit() {
      const { content, images } = this.data
      
      if (!content.trim() || content.trim().length < 8) {
        wx.showToast({
          title: '请至少输入8个字',
          icon: 'none'
        })
        return
      }

      this.setData({ publishing: true })

      try {
        const imgUrls = (images || [])
          .map((img) => img.url || img.path || img.tempFilePath || '')
          .filter(Boolean)

        // 创建新笔记数据（图片可选，便于快速发布）
        const newPost = {
          id: `local_${Date.now()}`,
          title:
            content.trim().substring(0, 20) +
            (content.trim().length > 20 ? '…' : ''),
          content: content.trim(),
          image: imgUrls[0] || '',
          images: imgUrls,
          location: '南溪水乡',
          likes: Math.floor(Math.random() * 10) + 1,
          time: '刚刚',
          userName: '我',
          userAvatar: '/images/default-avatar.png'
        }

        // 保存到本地存储
        let myPosts = wx.getStorageSync('myPosts') || []
        myPosts.unshift(newPost)
        wx.setStorageSync('myPosts', myPosts)

        // 同时保存到首页种草数据
        let communityPosts = wx.getStorageSync('communityPosts') || []
        communityPosts.unshift(newPost)
        wx.setStorageSync('communityPosts', communityPosts)

        wx.showToast({
          title: '发布成功',
          icon: 'success'
        })

        // 触发发布成功事件，传递新笔记数据
        this.triggerEvent('success', { post: newPost })

        // 关闭弹窗
        this.onClose()

      } catch (error) {
        console.error('发布失败:', error)
        wx.showToast({
          title: '发布失败',
          icon: 'none'
        })
      } finally {
        this.setData({ publishing: false })
      }
    }
  }
})