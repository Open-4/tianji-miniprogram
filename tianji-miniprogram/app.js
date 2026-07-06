App({
  globalData: {
    userInfo: null,
    birthInfo: null,
    baziResult: null,
    hasBirthInfo: false,
    openid: null,
    isLoggedIn: false
  },

  onLaunch() {
    this.initCloud();
    this.loadStoredData();
  },

  initCloud() {
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true
      });
    }
  },

  loadStoredData() {
    try {
      const birthInfo = this.safeGetStorage('birthInfo');
      if (birthInfo && this.validateBirthInfo(birthInfo)) {
        this.globalData.birthInfo = birthInfo;
        this.globalData.hasBirthInfo = true;
      }
    } catch (e) {
      console.warn('birthInfo load failed:', e);
    }

    try {
      const userInfo = this.safeGetStorage('userInfo');
      if (userInfo && typeof userInfo === 'object' && userInfo.nickname) {
        this.globalData.userInfo = userInfo;
      }
    } catch (e) {
      console.warn('userInfo load failed:', e);
    }
  },

  safeGetStorage(key) {
    try {
      const data = wx.getStorageSync(key);
      if (data === '' || data === undefined || data === null) return null;
      return data;
    } catch (e) {
      console.error('Storage read error [' + key + ']:', e);
      return null;
    }
  },

  safeSetStorage(key, value) {
    try {
      wx.setStorageSync(key, value);
      return true;
    } catch (e) {
      console.error('Storage write error [' + key + ']:', e);
      return false;
    }
  },

  validateBirthInfo(info) {
    if (!info || typeof info !== 'object') return false;
    const { year, month, day } = info;
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
    if (!Number.isInteger(month) || month < 1 || month > 12) return false;
    if (!Number.isInteger(day) || day < 1 || day > 31) return false;
    return true;
  },

  login() {
    return new Promise((resolve, reject) => {
      if (this.globalData.isLoggedIn && this.globalData.openid) {
        resolve(this.globalData.openid);
        return;
      }
      wx.login({
        success: (res) => {
          if (res.code) {
            if (wx.cloud) {
              this.globalData.isLoggedIn = true;
              resolve(res.code);
            } else {
              reject(new Error('wx.cloud not available'));
            }
          } else {
            reject(new Error('wx.login failed: ' + res.errMsg));
          }
        },
        fail: (err) => {
          reject(err);
        }
      });
    });
  },

  setBirthInfo(info) {
    if (!this.validateBirthInfo(info)) {
      console.error('Invalid birthInfo:', info);
      return false;
    }
    this.globalData.birthInfo = info;
    this.globalData.hasBirthInfo = true;
    return this.safeSetStorage('birthInfo', info);
  },

  setUserInfo(info) {
    if (!info || typeof info !== 'object') return false;
    this.globalData.userInfo = info;
    return this.safeSetStorage('userInfo', info);
  }
});
