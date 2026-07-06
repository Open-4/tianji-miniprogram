const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const { COLLECTION, SUBSCRIPTION_TYPE } = require('../common/constants');
const { success, fail, getTodayStr } = require('../common/utils');

const TEMPLATE_IDS = {
  dailyFortune: process.env.TPL_DAILY_FORTUNE || '',
  readingComplete: process.env.TPL_READING_COMPLETE || '',
  vipExpiry: process.env.TPL_VIP_EXPIRY || ''
};

const PAGE_PATHS = {
  dailyFortune: '/pages/index/index',
  readingComplete: '/pages/ai-reading/ai-reading',
  vipExpiry: '/pages/vip/vip'
};

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('未登录', -401);

  const { action } = event;
  const handlers = {
    subscribe: () => subscribe(OPENID, event),
    unsubscribe: () => unsubscribe(OPENID, event),
    getSubscriptions: () => getSubscriptions(OPENID),
    sendDailyFortune: () => sendDailyFortune(event),
    sendReadingComplete: () => sendReadingComplete(event),
    sendVipExpiry: () => sendVipExpiry(event),
    batchSendDailyFortune: () => batchSendDailyFortune()
  };

  const handler = handlers[action];
  if (!handler) return fail(`未知操作: ${action}`);

  try {
    return await handler();
  } catch (err) {
    console.error(`subscribePush.${action} error:`, err);
    return fail('服务器错误', -500);
  }
};

async function subscribe(openid, event) {
  const { type } = event;
  if (!type) return fail('缺少订阅类型');
  if (!Object.values(SUBSCRIPTION_TYPE).includes(type)) return fail('无效的订阅类型');

  const existing = await db.collection(COLLECTION.SUBSCRIPTIONS)
    .where({ user_openid: openid, type })
    .get();

  if (existing.data.length > 0) {
    await db.collection(COLLECTION.SUBSCRIPTIONS).doc(existing.data[0]._id).update({
      data: { active: true, updated_at: new Date() }
    });
    return success({ message: '已开启订阅' });
  }

  await db.collection(COLLECTION.SUBSCRIPTIONS).add({
    data: {
      user_openid: openid,
      type,
      active: true,
      created_at: new Date(),
      updated_at: new Date()
    }
  });

  return success({ message: '订阅成功' });
}

async function unsubscribe(openid, event) {
  const { type } = event;
  if (!type) return fail('缺少订阅类型');

  await db.collection(COLLECTION.SUBSCRIPTIONS)
    .where({ user_openid: openid, type })
    .update({
      data: { active: false, updated_at: new Date() }
    });

  return success({ message: '已取消订阅' });
}

async function getSubscriptions(openid) {
  const result = await db.collection(COLLECTION.SUBSCRIPTIONS)
    .where({ user_openid: openid, active: true })
    .get();

  const subs = result.data.map(s => ({
    type: s.type,
    active: s.active,
    created_at: s.created_at
  }));

  return success({ subscriptions: subs });
}

async function sendDailyFortune(event) {
  const { toOpenid, fortuneSummary, luckyElement, yiItems, date } = event;
  if (!toOpenid) return fail('缺少目标用户');

  const templateId = TEMPLATE_IDS.dailyFortune;
  if (!templateId) return fail('未配置每日运势模板ID');

  const sub = await db.collection(COLLECTION.SUBSCRIPTIONS)
    .where({
      user_openid: toOpenid,
      type: SUBSCRIPTION_TYPE.DAILY_FORTUNE,
      active: true
    })
    .get();

  if (sub.data.length === 0) {
    return success({ sent: false, reason: '用户未订阅' });
  }

  const today = date || getTodayStr();

  try {
    await cloud.openapi.subscribeMessage.send({
      touser: toOpenid,
      template_id: templateId,
      page: PAGE_PATHS.dailyFortune,
      data: {
        thing1: { value: truncate(fortuneSummary || '今日运势已更新', 20) },
        thing2: { value: truncate(luckyElement || '金', 20) },
        thing3: { value: truncate(yiItems || '出行、签约', 20) },
        date4: { value: today }
      }
    });

    return success({ sent: true });
  } catch (err) {
    console.error('sendDailyFortune error:', err);
    if (err.errCode === 43101) {
      return success({ sent: false, reason: '用户未授权订阅消息' });
    }
    return fail('推送失败: ' + (err.errMsg || '未知错误'));
  }
}

async function sendReadingComplete(event) {
  const { toOpenid, readingType, summary } = event;
  if (!toOpenid) return fail('缺少目标用户');

  const templateId = TEMPLATE_IDS.readingComplete;
  if (!templateId) return fail('未配置解读完成模板ID');

  const typeLabels = {
    daily_fortune: '每日运势',
    bazi_detail: '八字详解',
    ai_chat: 'AI问答',
    match: '合婚报告'
  };

  try {
    await cloud.openapi.subscribeMessage.send({
      touser: toOpenid,
      template_id: templateId,
      page: PAGE_PATHS.readingComplete,
      data: {
        thing1: { value: truncate(typeLabels[readingType] || 'AI解读', 20) },
        thing2: { value: truncate(summary || '您的解读报告已生成', 20) },
        date3: { value: getTodayStr() }
      }
    });

    return success({ sent: true });
  } catch (err) {
    console.error('sendReadingComplete error:', err);
    if (err.errCode === 43101) {
      return success({ sent: false, reason: '用户未授权订阅消息' });
    }
    return fail('推送失败');
  }
}

async function sendVipExpiry(event) {
  const { toOpenid, expireDate, vipLevel } = event;
  if (!toOpenid) return fail('缺少目标用户');

  const templateId = TEMPLATE_IDS.vipExpiry;
  if (!templateId) return fail('未配置VIP到期模板ID');

  const levelNames = { 0: '普通用户', 1: '月卡会员', 2: '年卡会员' };

  try {
    await cloud.openapi.subscribeMessage.send({
      touser: toOpenid,
      template_id: templateId,
      page: PAGE_PATHS.vipExpiry,
      data: {
        thing1: { value: levelNames[vipLevel] || '会员' },
        date2: { value: expireDate || getTodayStr() },
        thing3: { value: '续费享更多权益' }
      }
    });

    return success({ sent: true });
  } catch (err) {
    console.error('sendVipExpiry error:', err);
    if (err.errCode === 43101) {
      return success({ sent: false, reason: '用户未授权订阅消息' });
    }
    return fail('推送失败');
  }
}

async function batchSendDailyFortune() {
  const subscribers = await db.collection(COLLECTION.SUBSCRIPTIONS)
    .where({
      type: SUBSCRIPTION_TYPE.DAILY_FORTUNE,
      active: true
    })
    .limit(100)
    .get();

  const results = { total: subscribers.data.length, sent: 0, failed: 0, skipped: 0 };

  for (const sub of subscribers.data) {
    const userResult = await db.collection(COLLECTION.BAZI_PROFILES)
      .where({ user_openid: sub.user_openid, is_default: true })
      .limit(1)
      .get();

    if (userResult.data.length === 0) {
      results.skipped++;
      continue;
    }

    const profile = userResult.data[0];
    const fortuneSummary = `日主${profile.day_master}，今日宜沉稳行事`;
    const luckyElement = profile.day_master_wuxing || '金';

    try {
      const sendResult = await sendDailyFortune({
        toOpenid: sub.user_openid,
        fortuneSummary,
        luckyElement
      });

      if (sendResult.data && sendResult.data.sent) {
        results.sent++;
      } else {
        results.skipped++;
      }
    } catch (err) {
      results.failed++;
    }
  }

  return success(results);
}

function truncate(str, maxLen) {
  if (!str) return '';
  return str.length > maxLen ? str.substring(0, maxLen) : str;
}
