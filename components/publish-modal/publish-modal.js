// components/publish-modal/publish-modal.js
Component({
  properties: {
    show: {
      type: Boolean,
      value: false
    },
    mode: {
      type: String,
      value: 'create'
    },
    draft: {
      type: Object,
      value: null
    }
  },

  observers: {
    'show, mode, draft'(show, mode, draft) {
      if (!show) return
      if (mode === 'edit' && draft && draft.id) {
        this.applyDraft(draft)
      } else {
        this.resetForm()
      }
    }
  },

  data: {
    title: '',
    content: '',
    images: [],
    publishing: false,
    locating: false,
    locationText: '',
    locationDetail: null,
    tagOptions: [
      { name: '古迹文保', selected: false },
      { name: '公园自然', selected: false },
      { name: '宗教人文', selected: false },
      { name: '古村古镇', selected: false },
      { name: '红色教育', selected: false }
    ]
  },

  methods: {
    resetForm() {
      this.setData({
        title: '',
        content: '',
        images: [],
        publishing: false,
        locating: false,
        locationText: '',
        locationDetail: null,
        tagOptions: this.data.tagOptions.map((item) => ({ ...item, selected: false }))
      })
    },

    applyDraft(draft) {
      const pickedTags = draft.tags || []
      const baseTags = this.data.tagOptions.map((item) => ({
        ...item,
        selected: pickedTags.includes(item.name)
      }))

      const extraTags = pickedTags
        .filter((name) => !baseTags.some((item) => item.name === name))
        .map((name) => ({ name, selected: true }))

      const images = (draft.images && draft.images.length ? draft.images : draft.image ? [draft.image] : [])
        .filter(Boolean)
        .map((url) => ({ url, name: url }))

      this.setData({
        title: draft.title || '',
        content: draft.content || '',
        images,
        publishing: false,
        locating: false,
        locationText: draft.location || '',
        locationDetail: draft.locationDetail || null,
        tagOptions: [...baseTags, ...extraTags]
      })
    },

    onClose() {
      this.resetForm()
      this.triggerEvent('close')
    },

    onTitleInput(e) {
      this.setData({ title: e.detail.value })
    },

    onContentInput(e) {
      this.setData({ content: e.detail.value })
    },

    toggleTag(e) {
      const { index } = e.currentTarget.dataset
      const next = [...this.data.tagOptions]
      next[index] = {
        ...next[index],
        selected: !next[index].selected
      }
      this.setData({ tagOptions: next })
    },

    openLocationPicker() {
      wx.getLocation({
        type: 'gcj02',
        isHighAccuracy: true,
        highAccuracyExpireTime: 5000,
        success: (loc) => {
          wx.navigateTo({
            url: `/pages/location-picker/location-picker?lat=${loc.latitude}&lng=${loc.longitude}`,
            success: (navRes) => {
              navRes.eventChannel.on('locationSelected', (payload) => {
                this.setData({
                  locationText: payload.displayText,
                  locationDetail: payload.detail,
                  locating: false
                })
              })
            },
            fail: () => {
              this.setData({ locating: false })
            }
          })
        },
        fail: () => {
          this.setData({ locating: false })
          wx.showToast({
            title: '定位失败，请检查权限',
            icon: 'none'
          })
        }
      })
    },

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

    onDeleteImage(e) {
      const { index } = e.detail
      const fileList = this.data.images
      fileList.splice(index, 1)
      this.setData({ images: fileList })
    },

    async onSubmit() {
      const { title, content, images, tagOptions, locationText, locationDetail } = this.data
      const selectedTags = tagOptions.filter((item) => item.selected).map((item) => item.name)

      if (!title.trim()) {
        wx.showToast({ title: '请先填写标题', icon: 'none' })
        return
      }
      if (!content.trim() || content.trim().length < 8) {
        wx.showToast({ title: '请至少输入8个字', icon: 'none' })
        return
      }
      if (!selectedTags.length) {
        wx.showToast({ title: '请至少选择一个标签', icon: 'none' })
        return
      }
      if (!locationText) {
        wx.showToast({ title: '请先标记地点', icon: 'none' })
        return
      }

      this.setData({ publishing: true })
      try {
        const imgUrls = (images || [])
          .map((img) => img.url || img.path || img.tempFilePath || '')
          .filter(Boolean)

        if (this.properties.mode === 'edit' && this.properties.draft && this.properties.draft.id) {
          const oldPost = this.properties.draft
          const id = String(oldPost.id)
          const updatedPost = {
            ...oldPost,
            title: title.trim(),
            content: content.trim(),
            image: imgUrls[0] || '',
            images: imgUrls,
            tags: selectedTags,
            location: locationText,
            locationDetail,
            updateTime: new Date().toISOString()
          }

          const mapUpdate = (list = []) =>
            list.map((item) => (String(item.id) === id ? updatedPost : item))

          wx.setStorageSync('myPosts', mapUpdate(wx.getStorageSync('myPosts') || []))
          wx.setStorageSync('communityPosts', mapUpdate(wx.getStorageSync('communityPosts') || []))

          wx.showToast({ title: '修改成功', icon: 'success' })
          this.triggerEvent('success', { post: updatedPost, isEdit: true })
          this.onClose()
          return
        }

        const newPost = {
          id: `local_${Date.now()}`,
          title: title.trim(),
          content: content.trim(),
          image: imgUrls[0] || '',
          images: imgUrls,
          tags: selectedTags,
          location: locationText,
          locationDetail,
          likes: Math.floor(Math.random() * 10) + 1,
          favorites: 0,
          comments: 0,
          views: 0,
          time: '刚刚',
          userName: '我',
          userAvatar: '/images/default-avatar.png'
        }

        let myPosts = wx.getStorageSync('myPosts') || []
        myPosts.unshift(newPost)
        wx.setStorageSync('myPosts', myPosts)

        let communityPosts = wx.getStorageSync('communityPosts') || []
        communityPosts.unshift(newPost)
        wx.setStorageSync('communityPosts', communityPosts)

        wx.showToast({ title: '发布成功', icon: 'success' })
        this.triggerEvent('success', { post: newPost, isEdit: false })
        this.onClose()
      } catch (error) {
        console.error('发布失败:', error)
        wx.showToast({ title: '发布失败', icon: 'none' })
      } finally {
        this.setData({ publishing: false })
      }
    }
  }
})
