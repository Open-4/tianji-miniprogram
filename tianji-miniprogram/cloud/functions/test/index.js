// 天机 - 测试云函数
// 路径: cloud/functions/test/index.js
// 用途: 验证云开发环境是否正常
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const startTime = Date.now();

  const result = {
    success: true,
    message: '天机云开发环境初始化成功',
    data: {
      openid: wxContext.OPENID || 'N/A',
      appid: wxContext.APPID || 'N/A',
      env: wxContext.ENV || 'N/A',
      timestamp: new Date().toISOString(),
      latency: 0
    }
  };

  // 测试数据库连接
  try {
    const collections = ['users', 'bazi_profiles', 'reading_history', 'orders', 'community_posts', 'comments'];
    const dbStatus = {};

    for (const name of collections) {
      try {
        await db.collection(name).count();
        dbStatus[name] = 'ok';
      } catch (e) {
        dbStatus[name] = 'error: ' + e.message;
      }
    }

    result.data.dbStatus = dbStatus;
  } catch (e) {
    result.data.dbStatus = { error: e.message };
  }

  result.data.latency = Date.now() - startTime;
  return result;
};
