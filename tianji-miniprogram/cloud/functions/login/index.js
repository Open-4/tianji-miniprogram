// 天机 - 登录云函数
// 路径: cloud/functions/login/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const unionid = wxContext.UNIONID;

  if (!openid) {
    return { success: false, error: '获取openid失败' };
  }

  // 查询用户是否已存在
  const userResult = await db.collection('users').doc(openid).get().catch(() => null);

  if (userResult && userResult.data) {
    // 老用户：更新最后登录时间
    await db.collection('users').doc(openid).update({
      data: {
        lastLoginAt: db.serverDate(),
        unionid: unionid || userResult.data.unionid
      }
    });
    return {
      success: true,
      data: {
        isNewUser: false,
        user: userResult.data
      }
    };
  } else {
    // 新用户：创建用户记录
    const newUser = {
      _id: openid,
      nickname: event.nickname || '天机用户',
      avatarUrl: event.avatarUrl || '',
      phone: null,
      vipLevel: 0,
      vipExpireAt: null,
      coins: 0,
      freeAiQuota: 3,
      freeAiUsed: 0,
      birthInfo: null,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
      lastLoginAt: db.serverDate(),
      unionid: unionid || null
    };

    await db.collection('users').doc(openid).set({ data: newUser });

    return {
      success: true,
      data: {
        isNewUser: true,
        user: newUser
      }
    };
  }
};
