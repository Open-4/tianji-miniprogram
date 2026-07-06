// 天机 - 八字计算云函数
// 路径: cloud/functions/bazi/index.js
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
    case 'calculate':
      return await calculateBazi(event, openid);
    case 'getProfile':
      return await getProfile(event, openid);
    case 'saveProfile':
      return await saveProfile(event, openid);
    case 'listProfiles':
      return await listProfiles(openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function calculateBazi(event, openid) {
  const { year, month, day, hour, isLunar, gender } = event;

  if (!year || !month || !day || hour === undefined) {
    return { success: false, error: '缺少出生时间参数' };
  }

  // TODO: 接入八字计算引擎
  return {
    success: true,
    data: {
      fourPillars: { year: '', month: '', day: '', hour: '' },
      fiveElements: { gold: 0, wood: 0, water: 0, fire: 0, earth: 0 },
      missingElements: [],
      dayMaster: '',
      zodiac: '',
      westernZodiac: ''
    }
  };
}

async function getProfile(event, openid) {
  const { profileId } = event;

  if (!profileId) {
    return { success: false, error: '缺少档案ID' };
  }

  try {
    const result = await db.collection('bazi_profiles').doc(profileId).get();
    if (result.data && result.data.userId === openid) {
      return { success: true, data: result.data };
    }
    return { success: false, error: '档案不存在或无权限' };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function saveProfile(event, openid) {
  const { profileData } = event;

  if (!profileData) {
    return { success: false, error: '缺少档案数据' };
  }

  try {
    const now = db.serverDate();
    const data = {
      ...profileData,
      userId: openid,
      updatedAt: now
    };

    if (profileData._id) {
      await db.collection('bazi_profiles').doc(profileData._id).update({ data });
      return { success: true, data: { _id: profileData._id } };
    } else {
      data.createdAt = now;
      const result = await db.collection('bazi_profiles').add({ data });
      return { success: true, data: { _id: result._id } };
    }
  } catch (e) {
    return { success: false, error: '保存失败: ' + e.message };
  }
}

async function listProfiles(openid) {
  try {
    const result = await db.collection('bazi_profiles')
      .where({ userId: openid })
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}
