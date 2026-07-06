const baziUtil = require('../../utils/bazi');
const store = require('../../utils/store');

Page({
  data: {
    baziResult: null,
    fortune: null,
    templateIndex: 0,
    templates: [
      { name: '星空紫', bg: '#1a1a2e', accent: '#a29bfe' },
      { name: '金色年华', bg: '#1a1a2e', accent: '#ffd700' },
      { name: '翡翠绿', bg: '#0a2e1a', accent: '#2ed573' },
      { name: '烈焰红', bg: '#2e0a0a', accent: '#ff4757' },
      { name: '深海蓝', bg: '#0a1a2e', accent: '#3742fa' }
    ]
  },

  onLoad() {
    const app = getApp();
    const birthInfo = app.globalData.birthInfo || store.getUserBirthInfo();
    if (birthInfo) {
      const now = new Date();
      const bazi = baziUtil.calculateBazi(birthInfo.year, birthInfo.month, birthInfo.day, birthInfo.hour);
      const fortune = baziUtil.getFortuneFromBazi(bazi, now);
      this.setData({ baziResult: bazi, fortune: fortune });
    }
  },

  switchTemplate(e) {
    const idx = e.currentTarget.dataset.index;
    this.setData({ templateIndex: idx });
  },

  saveToAlbum() {
    wx.showToast({ title: '长按图片可保存到相册', icon: 'none', duration: 2000 });
  },

  onShareAppMessage() {
    return {
      title: '看看我今天的运势 - 天机',
      path: '/pages/index/index'
    };
  }
});
