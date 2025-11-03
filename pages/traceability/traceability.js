// pages/traceability/traceability.js
const app = getApp()

Page({
  data: {
    showAIFloat: false,
    loading: true,
    product: null,
    currentImageIndex: 0
  },

  onLoad(options) {
    const code = options.code
    if (code) {
      this.loadTraceabilityData(code)
    } else {
      wx.showToast({
        title: '无效的溯源码',
        icon: 'none'
      })
    }
  },

  onShow() {
    this.setData({
      showAIFloat: app.globalData.showAIFloat
    })
  },

  // 加载溯源数据
  loadTraceabilityData(code) {
    wx.showLoading({ title: '查询中...' })
    
    // 模拟溯源数据
    setTimeout(() => {
      const mockData = {
        productCode: code,
        name: '登峰村红松茸',
        category: '菌类',
        origin: '广东省云浮市郁南县登峰村',
        farm: '南溪生态农场',
        farmLicense: '粤农认字2024001号',
        planting: {
          date: '2024-03-15',
          location: '洪山洞自然保护区松茸培育基地',
          variety: '云南红松茸优选品种',
          area: '5亩',
          expectedYield: '500kg'
        },
        fertilization: [
          { 
            date: '2024-04-01', 
            type: '有机肥', 
            amount: '50kg',
            operator: '张师傅',
            remark: '基肥施用，增强土壤有机质'
          },
          { 
            date: '2024-05-10', 
            type: '生物菌肥', 
            amount: '30kg',
            operator: '李师傅',
            remark: '促进菌丝生长，增强抗病性'
          },
          { 
            date: '2024-06-15', 
            type: '微量元素肥', 
            amount: '10kg',
            operator: '王师傅',
            remark: '补充微量元素，提升品质'
          }
        ],
        pestControl: [
          {
            date: '2024-05-20',
            method: '生物防治',
            agent: '枯草芽孢杆菌',
            operator: '张师傅',
            remark: '预防病害，无化学农药'
          }
        ],
        harvest: {
          date: '2024-07-20',
          operator: '采摘小组',
          weight: '480kg',
          grade: 'A级',
          remark: '品质优良，符合有机标准'
        },
        inspection: {
          date: '2024-07-22',
          agency: '广东省农产品质量检测中心',
          number: 'GDNJ2024-0722-001',
          result: '合格',
          items: [
            { name: '农药残留', result: '未检出', standard: '≤0.01mg/kg' },
            { name: '重金属（铅）', result: '0.05mg/kg', standard: '≤0.2mg/kg' },
            { name: '重金属（镉）', result: '0.02mg/kg', standard: '≤0.1mg/kg' },
            { name: '大肠菌群', result: '<10CFU/g', standard: '≤100CFU/g' }
          ],
          certificate: 'https://via.placeholder.com/800x600/4CAF50/FFFFFF?text=质检证书'
        },
        photos: [
          'https://via.placeholder.com/800x600/D2691E/FFFFFF?text=播种期',
          'https://via.placeholder.com/800x600/8B4513/FFFFFF?text=生长期',
          'https://via.placeholder.com/800x600/A0522D/FFFFFF?text=成熟期',
          'https://via.placeholder.com/800x600/CD853F/FFFFFF?text=采摘期'
        ],
        certifications: [
          { name: '有机认证', code: 'CN-ORG-001-2024', date: '2024-01-15' },
          { name: '绿色食品认证', code: 'LB-02-2401001', date: '2024-02-20' },
          { name: 'GAP认证', code: 'GAP-GD-2024-001', date: '2024-03-10' }
        ]
      }
      
      wx.hideLoading()
      this.setData({
        product: mockData,
        loading: false
      })
    }, 1000)
  },

  // 预览图片
  previewImage(e) {
    const { index } = e.currentTarget.dataset
    wx.previewImage({
      current: this.data.product.photos[index],
      urls: this.data.product.photos
    })
  },

  // 查看证书
  viewCertificate() {
    wx.previewImage({
      urls: [this.data.product.inspection.certificate]
    })
  },

  // 联系农场
  contactFarm() {
    wx.makePhoneCall({
      phoneNumber: '0766-7594321',
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        })
      }
    })
  },

  // 前往购买
  goToBuy() {
    wx.switchTab({
      url: '/pages/category/category'
    })
  }
})

