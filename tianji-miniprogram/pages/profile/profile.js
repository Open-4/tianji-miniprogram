const store = require('../../utils/store');

Page({
  data: {
    profile: null,
    birthInfo: null,
    hasBirthInfo: false,
    history: [],
    showEditBirth: false,
    vipInfo: {
      level: 0,
      balance: 0,
      levelName: '普通用户'
    }
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const profile = store.getUserProfile();
    const history = store.getHistory();
    const app = getApp();
    const birthInfo = app.globalData.birthInfo || store.getUserBirthInfo();

    this.setData({
      profile,
      history: history.slice(0, 10),
      birthInfo,
      hasBirthInfo: !!birthInfo,
      vipInfo: {
        level: profile.vipLevel || 0,
        balance: profile.balance || 0,
        levelName: profile.vipLevel >= 2 ? '黄金会员' : profile.vipLevel >= 1 ? '白银会员' : '普通用户'
      }
    });
  },

  editBirthInfo() {
    this.setData({ showEditBirth: true });
  },

  goToBazi() {
    wx.switchTab({ url: '/pages/bazi/bazi' });
  },

  goToHistory() {
    wx.showToast({ title: '历史记录功能开发中', icon: 'none' });
  },

  recharge() {
    wx.showToast({ title: '充值功能开发中', icon: 'none' });
  },

  subscribe() {
    wx.showToast({ title: '会员功能即将上线', icon: 'none' });
  },

  onShareAppMessage() {
    return {
      title: '天机 - AI智能运势平台',
      path: '/pages/index/index'
    };
  }
});
