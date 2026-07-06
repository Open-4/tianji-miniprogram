App({
  globalData: {
    userInfo: null,
    birthInfo: null,
    baziResult: null,
    hasBirthInfo: false,
    isLoggedIn: false,
    openid: null,
    sessionId: null
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      return;
    }

    wx.cloud.init({
      env: 'tianji-prod',
      traceUser: true
    });

    const birthInfo = wx.getStorageSync('birthInfo');
    if (birthInfo) {
      this.globalData.birthInfo = birthInfo;
      this.globalData.hasBirthInfo = true;
    }

    this.login();
  },

  login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (loginRes) => {
          if (!loginRes.code) {
            reject(new Error('wx.login获取code失败'));
            return;
          }
          wx.cloud.callFunction({
            name: 'login',
            success: (res) => {
              if (res.result.code === 0) {
                const data = res.result.data;
                this.globalData.isLoggedIn = true;
                this.globalData.openid = data.openid;
                this.globalData.sessionId = data.sessionId;
                this.globalData.userInfo = data.profile;
                wx.setStorageSync('openid', data.openid);
                wx.setStorageSync('sessionId', data.sessionId);
                wx.setStorageSync('userInfo', data.profile);
                resolve(res.result);
              } else {
                reject(new Error(res.result.message || '登录失败'));
              }
            },
            fail: (err) => {
              console.error('云函数login调用失败', err);
              reject(err);
            }
          });
        },
        fail: (err) => {
          console.error('wx.login失败', err);
          reject(err);
        }
      });
    });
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
