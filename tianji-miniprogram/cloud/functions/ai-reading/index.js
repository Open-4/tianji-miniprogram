// 天机 - AI解读云函数
// 路径: cloud/functions/ai-reading/index.js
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
    case 'chat':
      return await aiChat(event, openid);
    case 'getHistory':
      return await getHistory(event, openid);
    case 'getDetail':
      return await getDetail(event, openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function aiChat(event, openid) {
  const { question, baziProfileId, type } = event;

  if (!question || !baziProfileId) {
    return { success: false, error: '缺少问题或档案ID' };
  }

  const user = await db.collection('users').doc(openid).get();
  const userData = user.data;
  const freeQuota = userData.freeAiQuota || 3;
  const freeUsed = userData.freeAiUsed || 0;
  const coins = userData.coins || 0;

  const isFree = freeUsed < freeQuota;
  const coinCost = isFree ? 0 : 10;

  if (!isFree && coins < coinCost) {
    return { success: false, error: '天机币不足', code: 'INSUFFICIENT_COINS' };
  }

  // TODO: 调用AI引擎生成解读
  const answer = '';

  const readingRecord = {
    userId: openid,
    baziProfileId,
    type: type || 'ai_chat',
    question,
    answer,
    coinCost,
    isFree,
    createdAt: db.serverDate()
  };
  await db.collection('reading_history').add({ data: readingRecord });

  if (isFree) {
    await db.collection('users').doc(openid).update({
      data: { freeAiUsed: freeUsed + 1 }
    });
  } else {
    await db.collection('users').doc(openid).update({
      data: { coins: coins - coinCost }
    });
  }

  return {
    success: true,
    data: {
      answer,
      coinCost,
      isFree,
      readingId: readingRecord._id
    }
  };
}

async function getHistory(event, openid) {
  const { type, page = 1, pageSize = 20 } = event;

  const where = { userId: openid };
  if (type) {
    where.type = type;
  }

  try {
    const result = await db.collection('reading_history')
      .where(where)
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function getDetail(event, openid) {
  const { readingId } = event;

  if (!readingId) {
    return { success: false, error: '缺少解读ID' };
  }

  try {
    const result = await db.collection('reading_history').doc(readingId).get();
    if (result.data && result.data.userId === openid) {
      return { success: true, data: result.data };
    }
    return { success: false, error: '记录不存在或无权限' };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}
