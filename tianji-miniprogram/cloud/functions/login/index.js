const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const unionid = wxContext.UNIONID || null;

  try {
    const userRes = await db.collection('users').where({ openid }).get();

    if (userRes.data.length > 0) {
      const user = userRes.data[0];
      await db.collection('users').doc(user._id).update({
        data: { lastLoginAt: db.serverDate() }
      });
      return {
        code: 0,
        data: {
          openid,
          sessionId: `${openid}_${Date.now()}`,
          isNewUser: false,
          profile: {
            nickname: user.nickname,
            avatar: user.avatar,
            vipLevel: user.vipLevel,
            tianjiCoins: user.tianjiCoins
          }
        }
      };
    }

    const newUser = {
      openid,
      unionid,
      nickname: '天机用户',
      avatar: '',
      vipLevel: 0,
      tianjiCoins: 100,
      createdAt: db.serverDate(),
      lastLoginAt: db.serverDate()
    };

    await db.collection('users').add({ data: newUser });

    return {
      code: 0,
      data: {
        openid,
        sessionId: `${openid}_${Date.now()}`,
        isNewUser: true,
        profile: {
          nickname: newUser.nickname,
          avatar: newUser.avatar,
          vipLevel: newUser.vipLevel,
          tianjiCoins: newUser.tianjiCoins
        }
      }
    };
  } catch (err) {
    console.error('login error:', err);
    return { code: -1, message: '登录失败', error: err.message };
  }
};
