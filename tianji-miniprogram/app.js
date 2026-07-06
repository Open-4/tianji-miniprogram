App({
  globalData: {
    userInfo: null,
    birthInfo: null,
    baziResult: null,
    hasBirthInfo: false,
    isLoggedIn: false,
    openid: null,
    vipLevel: 0,
    coins: 0,
    freeAiQuota: 3,
    freeAiUsed: 0
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      return;
    }
    wx.cloud.init({
      traceUser: true
    });

    const birthInfo = wx.getStorageSync('birthInfo');
    if (birthInfo) {
      this.globalData.birthInfo = birthInfo;
      this.globalData.hasBirthInfo = true;
    }
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isLoggedIn = true;
    }

    this.autoLogin();
  },

  async autoLogin() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'login',
        data: {}
      });
      if (res.result && res.result.success) {
        const { isNewUser, user } = res.result.data;
        this.globalData.userInfo = user;
        this.globalData.openid = user._id;
        this.globalData.isLoggedIn = true;
        this.globalData.vipLevel = user.vipLevel || 0;
        this.globalData.coins = user.coins || 0;
        this.globalData.freeAiQuota = user.freeAiQuota || 3;
        this.globalData.freeAiUsed = user.freeAiUsed || 0;
        wx.setStorageSync('userInfo', user);
        console.log(isNewUser ? '新用户注册成功' : '登录成功');
      }
    } catch (err) {
      console.error('自动登录失败:', err);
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
