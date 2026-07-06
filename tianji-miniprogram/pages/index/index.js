const baziUtil = require('../../utils/bazi');
const store = require('../../utils/store');

Page({
  data: {
    hasBirthInfo: false,
    showBirthForm: false,
    birthInfo: null,
    baziResult: null,
    fortune: null,
    yiJi: null,
    today: '',
    lunarDate: '',
    loading: false,
    yearRange: [],
    monthRange: [],
    dayRange: [],
    hourRange: ['子时(23-1点)', '丑时(1-3点)', '寅时(3-5点)', '卯时(5-7点)', '辰时(7-9点)', '巳时(9-11点)', '午时(11-13点)', '未时(13-15点)', '申时(15-17点)', '酉时(17-19点)', '戌时(19-21点)', '亥时(21-23点)'],
    birthYear: '',
    birthMonth: '',
    birthDay: '',
    birthHour: 12,
    birthHourIndex: 6,
    isLunar: false
  },

  onLoad() {
    const now = new Date();
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const years = [];
    for (let i = 1940; i <= 2026; i++) years.push(i + '年');
    const months = [];
    for (let i = 1; i <= 12; i++) months.push(i + '月');
    const days = [];
    for (let i = 1; i <= 31; i++) days.push(i + '日');
    this.setData({
      today: `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${weekDays[now.getDay()]}`,
      yearRange: years,
      monthRange: months,
      dayRange: days
    });
    this.checkBirthInfo();
  },

  onShow() {
    this.checkBirthInfo();
  },

  checkBirthInfo() {
    const app = getApp();
    if (app.globalData.hasBirthInfo && app.globalData.birthInfo) {
      this.setData({ hasBirthInfo: true, birthInfo: app.globalData.birthInfo });
      this.loadFortune();
    } else {
      const info = store.getUserBirthInfo();
      if (info) {
        app.globalData.birthInfo = info;
        app.globalData.hasBirthInfo = true;
        this.setData({ hasBirthInfo: true, birthInfo: info });
        this.loadFortune();
      } else {
        this.setData({ showBirthForm: true });
      }
    }
  },

  showBirthInput() {
    this.setData({ showBirthForm: true });
  },

  hideBirthForm() {
    this.setData({ showBirthForm: false });
  },

  saveBirthInfo() {
    const { birthYear, birthMonth, birthDay, birthHour, isLunar } = this.data;
    if (!birthYear || !birthMonth || !birthDay) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    const info = {
      year: parseInt(birthYear),
      month: parseInt(birthMonth),
      day: parseInt(birthDay),
      hour: parseInt(birthHour || 12),
      isLunar: isLunar || false
    };
    store.setUserBirthInfo(info);
    this.setData({ hasBirthInfo: true, birthInfo: info, showBirthForm: false });
    this.loadFortune();
  },

  onYearChange(e) {
    this.setData({ birthYear: parseInt(this.data.yearRange[e.detail.value]) });
  },
  onMonthChange(e) {
    this.setData({ birthMonth: parseInt(e.detail.value) + 1 });
  },
  onDayChange(e) {
    this.setData({ birthDay: parseInt(e.detail.value) + 1 });
  },
  onHourChange(e) {
    this.setData({ birthHour: parseInt(e.detail.value) * 2 });
  },
  onLunarChange(e) {
    this.setData({ isLunar: e.detail.value.length > 0 });
  },

  loadFortune() {
    const info = this.data.birthInfo;
    if (!info) return;

    const now = new Date();
    const bazi = baziUtil.calculateBazi(info.year, info.month, info.day, info.hour);
    const fortune = baziUtil.getFortuneFromBazi(bazi, now);
    const yiJi = baziUtil.getYiJi(bazi, now);

    this.setData({
      baziResult: bazi,
      fortune: fortune,
      yiJi: yiJi
    });

    store.addHistory({
      type: 'daily_fortune',
      bazi: bazi,
      fortune: fortune
    });
  },

  goToAiReading() {
    wx.navigateTo({ url: '/pages/ai-reading/ai-reading' });
  },

  goToShareCard() {
    wx.navigateTo({ url: '/pages/share-card/share-card' });
  },

  goToBazi() {
    wx.switchTab({ url: '/pages/bazi/bazi' });
  },

  onShareAppMessage() {
    return {
      title: '天机 - AI智能运势，每日为你指点迷津',
      path: '/pages/index/index'
    };
  }
});
