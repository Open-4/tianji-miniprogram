const store = require('../../utils/store');
const { getCoinBalance } = require('../../utils/payment');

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
      hasBirthInfo: !!birthInfo
    });

    this.loadCloudData();
  },

  async loadCloudData() {
    try {
      const coinRes = await getCoinBalance();
      if (coinRes.code === 0) {
        const balance = coinRes.data.balance;
        const profile = store.getUserProfile();
        store.updateUserProfile({ balance });
        this.setData({
          'vipInfo.balance': balance
        });
      }
    } catch (e) {
      console.error('loadCloudData error:', e);
    }

    try {
      const vipRes = await wx.cloud.callFunction({
        name: 'checkVip',
        data: { action: 'fortune_reading' }
      });
      if (vipRes.result && vipRes.result.code === 0) {
        const data = vipRes.result.data;
        const level = data.level || 0;
        const levelName = level >= 2 ? '黄金会员' : level >= 1 ? '白银会员' : '普通用户';
        store.updateUserProfile({ vipLevel: level });
        this.setData({
          'vipInfo.level': level,
          'vipInfo.levelName': levelName,
          'vipInfo.expireDate': data.expireDate || null
        });
      }
    } catch (e) {
      console.error('loadVipData error:', e);
    }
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
    wx.navigateTo({ url: '/pages/recharge/recharge' });
  },

  subscribe() {
    wx.navigateTo({ url: '/pages/vip/vip' });
  },

  onShareAppMessage() {
    return {
      title: '天机 - AI智能运势平台',
      path: '/pages/index/index'
    };
  }
});
