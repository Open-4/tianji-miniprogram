// 天机 - 用户管理云函数
// 路径: cloud/functions/user/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return { success: false, error: '获取openid失败' };
  }

  const { action } = event;

  switch (action) {
    case 'getProfile':
      return await getProfile(openid);
    case 'updateProfile':
      return await updateProfile(event, openid);
    case 'updateBirthInfo':
      return await updateBirthInfo(event, openid);
    case 'getCoins':
      return await getCoins(openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function getProfile(openid) {
  try {
    const result = await db.collection('users').doc(openid).get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function updateProfile(event, openid) {
  const { nickname, avatarUrl, gender, phone } = event;

  const updateData = { updatedAt: db.serverDate() };
  if (nickname !== undefined) updateData.nickname = nickname;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
  if (gender !== undefined) updateData.gender = gender;
  if (phone !== undefined) updateData.phone = phone;

  try {
    await db.collection('users').doc(openid).update({ data: updateData });
    return { success: true };
  } catch (e) {
    return { success: false, error: '更新失败: ' + e.message };
  }
}

async function updateBirthInfo(event, openid) {
  const { birthInfo } = event;

  if (!birthInfo) {
    return { success: false, error: '缺少出生信息' };
  }

  try {
    await db.collection('users').doc(openid).update({
      data: {
        birthInfo,
        updatedAt: db.serverDate()
      }
    });
    return { success: true };
  } catch (e) {
    return { success: false, error: '更新失败' };
  }
}

async function getCoins(openid) {
  try {
    const result = await db.collection('users').doc(openid).get();
    return {
      success: true,
      data: {
        coins: result.data.coins || 0,
        vipLevel: result.data.vipLevel || 0
      }
    };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}
