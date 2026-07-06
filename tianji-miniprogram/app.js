App({
  globalData: {
    userInfo: null,
    birthInfo: null,
    baziResult: null,
    hasBirthInfo: false
  },

  onLaunch: function () {
    this.initCloud();
    this.loadStoredData();
  },

  initCloud: function () {
    try {
      if (wx.cloud) {
        wx.cloud.init({ env: 'prod-xxx', traceUser: true });
      }
    } catch (e) {
      console.error('Cloud init failed:', e);
    }
  },

  loadStoredData: function () {
    var birthInfo = this.safeGetStorage('birthInfo');
    if (birthInfo && this.validateBirthInfo(birthInfo)) {
      this.globalData.birthInfo = birthInfo;
      this.globalData.hasBirthInfo = true;
    } else if (birthInfo) {
      console.warn('Stored birthInfo invalid, clearing');
      this.safeSetStorage('birthInfo', null);
    }

    var userInfo = this.safeGetStorage('userInfo');
    if (userInfo && typeof userInfo === 'object') {
      this.globalData.userInfo = userInfo;
    }
  },

  safeGetStorage: function (key) {
    try {
      var data = wx.getStorageSync(key);
      if (data === '' || data === undefined || data === null) return null;
      return data;
    } catch (e) {
      console.error('Storage read error [' + key + ']:', e);
      return null;
    }
  },

  safeSetStorage: function (key, value) {
    try {
      if (value === null || value === undefined) {
        wx.removeStorageSync(key);
      } else {
        wx.setStorageSync(key, value);
      }
    } catch (e) {
      console.error('Storage write error [' + key + ']:', e);
    }
  },

  validateBirthInfo: function (info) {
    if (!info || typeof info !== 'object') return false;
    var year = info.year;
    var month = info.month;
    var day = info.day;
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
    if (!Number.isInteger(month) || month < 1 || month > 12) return false;
    if (!Number.isInteger(day) || day < 1 || day > 31) return false;
    return true;
  },

  login: function () {
    return new Promise(function (resolve, reject) {
      wx.login({
        success: function (res) {
          if (res.code) {
            resolve(res.code);
          } else {
            reject(new Error('wx.login failed: ' + res.errMsg));
          }
        },
        fail: function (err) {
          reject(err);
        }
      });
    });
  },

  setBirthInfo: function (info) {
    if (!this.validateBirthInfo(info)) {
      console.error('Invalid birthInfo:', info);
      return false;
    }
    this.globalData.birthInfo = info;
    this.globalData.hasBirthInfo = true;
    this.safeSetStorage('birthInfo', info);
    return true;
  },

  setUserInfo: function (info) {
    this.globalData.userInfo = info;
    this.safeSetStorage('userInfo', info);
  }
});
