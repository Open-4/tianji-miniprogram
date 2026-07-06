// 天机 - 运势云函数
// 路径: cloud/functions/fortune/index.js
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
    case 'getDaily':
      return await getDailyFortune(event, openid);
    case 'getWeekly':
      return await getWeeklyFortune(event, openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function getDailyFortune(event, openid) {
  const { baziProfileId } = event;

  if (!baziProfileId) {
    return { success: false, error: '缺少八字档案ID' };
  }

  // 查询缓存
  const today = new Date().toISOString().slice(0, 10);
  const cacheKey = `${baziProfileId}_${today}`;

  try {
    const cached = await db.collection('daily_fortune_cache')
      .where({ cache_key: cacheKey })
      .limit(1)
      .get();

    if (cached.data && cached.data.length > 0) {
      return { success: true, data: cached.data[0].fortune_data };
    }
  } catch (e) {
    console.error('[fortune] cache query error:', e);
  }

  // TODO: 生成运势数据并缓存
  return {
    success: true,
    data: {
      date: today,
      overall: 0,
      career: 0,
      wealth: 0,
      love: 0,
      health: 0,
      luckyColor: '',
      luckyNumber: 0,
      luckyDirection: '',
      summary: ''
    }
  };
}

async function getWeeklyFortune(event, openid) {
  // TODO: 实现周运势
  return { success: true, data: {} };
}
