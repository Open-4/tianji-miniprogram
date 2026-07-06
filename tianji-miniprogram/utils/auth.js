const AUTH_STORAGE_KEYS = {
  OPENID: 'openid',
  SESSION_ID: 'sessionId',
  USER_INFO: 'userInfo'
};

function getOpenid() {
  return wx.getStorageSync(AUTH_STORAGE_KEYS.OPENID) || null;
}

function getSessionId() {
  return wx.getStorageSync(AUTH_STORAGE_KEYS.SESSION_ID) || null;
}

function isLoggedIn() {
  const app = getApp();
  return app.globalData.isLoggedIn && !!getOpenid();
}

function getUserInfo() {
  const app = getApp();
  return app.globalData.userInfo || wx.getStorageSync(AUTH_STORAGE_KEYS.USER_INFO) || null;
}

function requireLogin() {
  return new Promise((resolve, reject) => {
    if (isLoggedIn()) {
      resolve(getUserInfo());
      return;
    }
    const app = getApp();
    app.login().then(res => {
      resolve(res.data.profile);
    }).catch(err => {
      reject(err);
    });
  });
}

module.exports = {
  getOpenid,
  getSessionId,
  isLoggedIn,
  getUserInfo,
  requireLogin
};
