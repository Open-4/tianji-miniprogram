const baziUtil = require('../../utils/bazi');
const store = require('../../utils/store');

Page({
  data: {
    hasBirthInfo: false,
    birthInfo: null,
    baziResult: null,
    showResult: false,
    yearRange: [],
    monthRange: [],
    dayRange: [],
    hourRange: ['子时 (23-1点)', '丑时 (1-3点)', '寅时 (3-5点)', '卯时 (5-7点)', '辰时 (7-9点)', '巳时 (9-11点)', '午时 (11-13点)', '未时 (13-15点)', '申时 (15-17点)', '酉时 (17-19点)', '戌时 (19-21点)', '亥时 (21-23点)'],
    birthYear: '',
    birthMonth: '',
    birthDay: '',
    birthHourIndex: 6,
    isLunar: false,
    wuxingPercent: []
  },

  onLoad() {
    const years = [];
    for (let i = 1940; i <= 2026; i++) years.push(i);
    const months = [];
    for (let i = 1; i <= 12; i++) months.push(i + '月');
    const days = [];
    for (let i = 1; i <= 31; i++) days.push(i + '日');

    this.setData({ yearRange: years, monthRange: months, dayRange: days });

    const app = getApp();
    if (app.globalData.hasBirthInfo) {
      this.setData({
        hasBirthInfo: true,
        birthInfo: app.globalData.birthInfo
      });
      this.calculate();
    }
  },

  onYearChange(e) {
    this.setData({ birthYear: this.data.yearRange[e.detail.value] });
  },
  onMonthChange(e) {
    this.setData({ birthMonth: e.detail.value + 1 });
  },
  onDayChange(e) {
    this.setData({ birthDay: e.detail.value + 1 });
  },
  onHourChange(e) {
    this.setData({ birthHourIndex: e.detail.value });
  },
  onLunarChange(e) {
    this.setData({ isLunar: e.detail.value.length > 0 });
  },

  calculate() {
    const info = this.data.birthInfo || {
      year: parseInt(this.data.birthYear),
      month: parseInt(this.data.birthMonth),
      day: parseInt(this.data.birthDay),
      hour: parseInt(this.data.birthHourIndex) * 2,
      isLunar: this.data.isLunar
    };

    if (!info.year || !info.month || !info.day) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    const bazi = baziUtil.calculateBazi(info.year, info.month, info.day, info.hour);

    const total = Object.values(bazi.wuxing).reduce((a, b) => a + b, 0);
    const wuxingPercent = Object.entries(bazi.wuxing).map(([key, val]) => ({
      name: key,
      count: val,
      percent: total > 0 ? Math.round(val / total * 100) : 0
    }));

    this.setData({
      baziResult: bazi,
      showResult: true,
      wuxingPercent: wuxingPercent
    });

    if (!this.data.birthInfo) {
      store.setUserBirthInfo(info);
      this.setData({ hasBirthInfo: true, birthInfo: info });
    }

    store.addHistory({
      type: 'bazi',
      bazi: bazi
    });
  },

  startCalculate() {
    this.calculate();
  },

  goToAiReading() {
    wx.navigateTo({ url: '/pages/ai-reading/ai-reading' });
  },

  resetForm() {
    this.setData({ showResult: false, baziResult: null });
  },

  onShareAppMessage() {
    return {
      title: '天机八字速算 - 探索你的命运密码',
      path: '/pages/bazi/bazi'
    };
  }
});
