var baziUtil = require('../../utils/bazi');
var store = require('../../utils/store');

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

  onLoad: function () {
    var now = new Date();
    var weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    var currentYear = now.getFullYear();
    var years = [];
    for (var i = 1940; i <= currentYear; i++) years.push(i + '年');
    var months = [];
    for (var m = 1; m <= 12; m++) months.push(m + '月');
    var days = [];
    for (var d = 1; d <= 31; d++) days.push(d + '日');
    this.setData({
      today: currentYear + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + weekDays[now.getDay()],
      yearRange: years,
      monthRange: months,
      dayRange: days
    });
    this.checkBirthInfo();
  },

  onShow: function () {
    this.checkBirthInfo();
  },

  onPullDownRefresh: function () {
    if (this.data.hasBirthInfo) {
      this.loadFortune();
    }
    wx.stopPullDownRefresh();
  },

  checkBirthInfo: function () {
    var app = getApp();
    if (app.globalData.hasBirthInfo && app.globalData.birthInfo) {
      this.setData({ hasBirthInfo: true, birthInfo: app.globalData.birthInfo });
      this.loadFortune();
    } else {
      var info = store.getUserBirthInfo();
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

  showBirthInput: function () {
    this.setData({ showBirthForm: true });
  },

  hideBirthForm: function () {
    this.setData({ showBirthForm: false });
  },

  validateDate: function (year, month, day) {
    if (!Number.isInteger(year) || year < 1940 || year > new Date().getFullYear()) return false;
    if (!Number.isInteger(month) || month < 1 || month > 12) return false;
    if (!Number.isInteger(day) || day < 1) return false;
    var maxDay = new Date(year, month, 0).getDate();
    if (day > maxDay) return false;
    var inputDate = new Date(year, month - 1, day);
    var today = new Date();
    today.setHours(23, 59, 59, 999);
    if (inputDate > today) return false;
    return true;
  },

  saveBirthInfo: function () {
    var birthYear = parseInt(this.data.birthYear);
    var birthMonth = parseInt(this.data.birthMonth);
    var birthDay = parseInt(this.data.birthDay);
    var birthHour = parseInt(this.data.birthHour || 12);

    if (!birthYear || !birthMonth || !birthDay) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    if (!this.validateDate(birthYear, birthMonth, birthDay)) {
      wx.showToast({ title: '日期不合法，请检查', icon: 'none' });
      return;
    }

    var info = {
      year: birthYear,
      month: birthMonth,
      day: birthDay,
      hour: birthHour,
      isLunar: this.data.isLunar || false
    };
    store.setUserBirthInfo(info);
    this.setData({ hasBirthInfo: true, birthInfo: info, showBirthForm: false });
    this.loadFortune();
  },

  onYearChange: function (e) {
    this.setData({ birthYear: parseInt(this.data.yearRange[e.detail.value]) });
  },
  onMonthChange: function (e) {
    this.setData({ birthMonth: parseInt(e.detail.value) + 1 });
  },
  onDayChange: function (e) {
    this.setData({ birthDay: parseInt(e.detail.value) + 1 });
  },
  onHourChange: function (e) {
    this.setData({ birthHour: parseInt(e.detail.value) * 2 });
  },
  onLunarChange: function (e) {
    this.setData({ isLunar: e.detail.value.length > 0 });
  },

  loadFortune: function () {
    var info = this.data.birthInfo;
    if (!info) return;

    this.setData({ loading: true });

    try {
      var now = new Date();
      var bazi = baziUtil.calculateBazi(info.year, info.month, info.day, info.hour);
      var fortune = baziUtil.getFortuneFromBazi(bazi, now);
      var yiJi = baziUtil.getYiJi(bazi, now);

      this.setData({
        baziResult: bazi,
        fortune: fortune,
        yiJi: yiJi,
        loading: false
      });

      store.addHistory({
        type: 'daily_fortune',
        bazi: bazi,
        fortune: fortune
      });
    } catch (e) {
      console.error('loadFortune error:', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    }
  },

  goToAiReading: function () {
    wx.navigateTo({ url: '/pages/ai-reading/ai-reading' });
  },

  goToShareCard: function () {
    wx.navigateTo({ url: '/pages/share-card/share-card' });
  },

  goToBazi: function () {
    wx.switchTab({ url: '/pages/bazi/bazi' });
  },

  onShareAppMessage: function () {
    return {
      title: '天机 - AI智能运势，每日为你指点迷津',
      path: '/pages/index/index'
    };
  }
});
