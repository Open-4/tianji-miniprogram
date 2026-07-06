App({
  globalData: {
    userInfo: null,
    birthInfo: null,
    baziResult: null,
    hasBirthInfo: false
  },

  onLaunch() {
    const birthInfo = wx.getStorageSync('birthInfo');
    if (birthInfo) {
      this.globalData.birthInfo = birthInfo;
      this.globalData.hasBirthInfo = true;
    }
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
    }
  },

  setBirthInfo(info) {
    this.globalData.birthInfo = info;
    this.globalData.hasBirthInfo = true;
    wx.setStorageSync('birthInfo', info);
  },

  setUserInfo(info) {
    this.globalData.userInfo = info;
    wx.setStorageSync('userInfo', info);
  }
});
