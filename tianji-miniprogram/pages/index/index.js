const baziUtil = require('../../utils/bazi');
const store = require('../../utils/store');

const YEAR_MIN = 1900;
const YEAR_MAX = 2026;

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
    for (let i = YEAR_MIN; i <= YEAR_MAX; i++) years.push(i + '年');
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

  validateDate(year, month, day) {
    if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) {
      return '年份需在' + YEAR_MIN + '-' + YEAR_MAX + '之间';
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return '月份需在1-12之间';
    }
    if (!Number.isInteger(day) || day < 1) {
      return '日期不合法';
    }
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day > daysInMonth) {
      return year + '年' + month + '月最多' + daysInMonth + '天';
    }
    const inputDate = new Date(year, month - 1, day);
    const now = new Date();
    if (inputDate > now) {
      return '不能使用未来日期';
    }
    return null;
  },

  saveBirthInfo() {
    const { birthYear, birthMonth, birthDay, birthHour, isLunar } = this.data;

    const year = parseInt(birthYear);
    const month = parseInt(birthMonth);
    const day = parseInt(birthDay);
    const hour = parseInt(birthHour || 12);

    if (!year || !month || !day) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    const error = this.validateDate(year, month, day);
    if (error) {
      wx.showToast({ title: error, icon: 'none' });
      return;
    }

    const info = {
      year,
      month,
      day,
      hour,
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
    this.setData({
      birthHourIndex: parseInt(e.detail.value),
      birthHour: parseInt(e.detail.value) * 2
    });
  },
  onLunarChange(e) {
    this.setData({ isLunar: e.detail.value.length > 0 });
  },

  loadFortune() {
    const info = this.data.birthInfo;
    if (!info) return;

    this.setData({ loading: true });

    try {
      const now = new Date();
      const bazi = baziUtil.calculateBazi(info.year, info.month, info.day, info.hour);
      const fortune = baziUtil.getFortuneFromBazi(bazi, now);
      const yiJi = baziUtil.getYiJi(bazi, now);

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
    } catch (err) {
      console.error('loadFortune error:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '运势加载失败', icon: 'none' });
    }
  },

  onPullDownRefresh() {
    this.loadFortune();
    wx.stopPullDownRefresh();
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
      path: '/pages/index/index',
      imageUrl: '/images/share-fortune.png'
    };
  }
});
