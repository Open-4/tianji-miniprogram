const cloud = require('wx-server-sdk');
const { getVipQuota } = require('../common/sku-config');
const { COLLECTION } = require('../common/constants');
const { getTodayStr, success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const ACTION_MAP = {
  fortune_reading: 'fortuneReading',
  deep_reading: 'deepReading',
  match_reading: 'matchReading'
};

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { action } = event;

  if (!action || !ACTION_MAP[action]) {
    return fail('无效的操作类型');
  }

  const todayStr = getTodayStr();

  const vipRes = await db.collection(COLLECTION.VIP_INFO)
    .where({ _openid: OPENID })
    .limit(1)
    .get();

  if (vipRes.data.length === 0) {
    return handleFreeTier(OPENID, action, todayStr);
  }

  const vipInfo = vipRes.data[0];
  const now = new Date();
  const expireDate = new Date(vipInfo.expireDate);

  if (expireDate < now) {
    return handleFreeTier(OPENID, action, todayStr);
  }

  const level = vipInfo.level;
  const quota = getVipQuota(level);
  const actionKey = ACTION_MAP[action];
  const dailyQuota = vipInfo.dailyQuota || { date: '', fortuneReading: 0, deepReading: 0, matchReading: 0 };

  if (dailyQuota.date !== todayStr) {
    dailyQuota.date = todayStr;
    dailyQuota.fortuneReading = 0;
    dailyQuota.deepReading = 0;
    dailyQuota.matchReading = 0;

    await db.collection(COLLECTION.VIP_INFO).doc(vipInfo._id).update({
      data: { dailyQuota, updatedAt: now }
    });
  }

  const maxAllowed = quota[actionKey];
  const used = dailyQuota[actionKey];

  if (maxAllowed !== Infinity && used >= maxAllowed) {
    return fail('今日免费额度已用完', -2);
  }

  dailyQuota[actionKey] = used + 1;
  await db.collection(COLLECTION.VIP_INFO).doc(vipInfo._id).update({
    data: { dailyQuota, updatedAt: new Date() }
  });

  return success({
    isVip: true,
    level,
    hasQuota: true,
    quotaRemaining: {
      fortune_reading: maxAllowed === Infinity ? -1 : Math.max(0, maxAllowed - dailyQuota.fortuneReading),
      deep_reading: maxAllowed === Infinity ? -1 : Math.max(0, quota.deepReading - dailyQuota.deepReading),
      match_reading: maxAllowed === Infinity ? -1 : Math.max(0, quota.matchReading - dailyQuota.matchReading)
    },
    expireDate: vipInfo.expireDate
  });
};

async function handleFreeTier(openid, action, todayStr) {
  const quota = getVipQuota(0);
  const actionKey = ACTION_MAP[action];
  const maxAllowed = quota[actionKey];

  if (maxAllowed <= 0) {
    return fail('此功能需要VIP会员', -3);
  }

  const vipRes = await db.collection(COLLECTION.VIP_INFO)
    .where({ _openid: openid })
    .limit(1)
    .get();

  if (vipRes.data.length === 0) {
    await db.collection(COLLECTION.VIP_INFO).add({
      data: {
        level: 0,
        vipType: null,
        startDate: null,
        expireDate: null,
        dailyQuota: {
          date: todayStr,
          fortuneReading: action === 'fortune_reading' ? 1 : 0,
          deepReading: action === 'deep_reading' ? 1 : 0,
          matchReading: action === 'match_reading' ? 1 : 0
        },
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  } else {
    const vipInfo = vipRes.data[0];
    const dailyQuota = vipInfo.dailyQuota || { date: '', fortuneReading: 0, deepReading: 0, matchReading: 0 };

    if (dailyQuota.date !== todayStr) {
      dailyQuota.date = todayStr;
      dailyQuota.fortuneReading = 0;
      dailyQuota.deepReading = 0;
      dailyQuota.matchReading = 0;
    }

    const used = dailyQuota[actionKey];
    if (used >= maxAllowed) {
      return fail('今日免费额度已用完', -2);
    }

    dailyQuota[actionKey] = used + 1;
    await db.collection(COLLECTION.VIP_INFO).doc(vipInfo._id).update({
      data: { dailyQuota, updatedAt: new Date() }
    });
  }

  return success({
    isVip: false,
    level: 0,
    hasQuota: true,
    quotaRemaining: {
      fortune_reading: Math.max(0, quota.fortuneReading - (action === 'fortune_reading' ? 1 : 0)),
      deep_reading: Math.max(0, quota.deepReading - (action === 'deep_reading' ? 1 : 0)),
      match_reading: Math.max(0, quota.matchReading - (action === 'match_reading' ? 1 : 0))
    },
    expireDate: null
  });
}
