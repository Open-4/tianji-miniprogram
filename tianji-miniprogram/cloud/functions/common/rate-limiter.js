/**
 * Rate Limiting Middleware
 * User-level daily quota enforcement
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const quotaCollection = db.collection('user_quotas');

const FREE_DAILY_LIMIT = 3;

async function checkQuota(openid) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const result = await quotaCollection.where({
      openid,
      date: todayTimestamp
    }).get();

    if (result.data.length === 0) {
      return {
        allowed: true,
        remaining: FREE_DAILY_LIMIT,
        used: 0,
        limit: FREE_DAILY_LIMIT
      };
    }

    const quota = result.data[0];
    const used = quota.usedCount || 0;
    const remaining = Math.max(0, FREE_DAILY_LIMIT - used);

    return {
      allowed: remaining > 0,
      remaining,
      used,
      limit: FREE_DAILY_LIMIT
    };
  } catch (error) {
    console.error('Quota check error:', error);
    return {
      allowed: true,
      remaining: FREE_DAILY_LIMIT,
      used: 0,
      limit: FREE_DAILY_LIMIT
    };
  }
}

async function consumeQuota(openid) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const result = await quotaCollection.where({
      openid,
      date: todayTimestamp
    }).get();

    if (result.data.length === 0) {
      await quotaCollection.add({
        data: {
          openid,
          date: todayTimestamp,
          usedCount: 1,
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
      });
    } else {
      await quotaCollection.doc(result.data[0]._id).update({
        data: {
          usedCount: db.command.inc(1),
          updatedAt: Date.now()
        }
      });
    }

    return true;
  } catch (error) {
    console.error('Quota consume error:', error);
    return false;
  }
}

function getUpgradePrompt() {
  return {
    code: 429,
    message: '今日免费次数已用完，升级日卡解锁无限次',
    upgradeInfo: {
      productName: 'AI解读日卡',
      price: 500,
      priceLabel: '¥5.00',
      benefits: [
        '无限次AI解读',
        '优先响应速度',
        '专属解读模板'
      ]
    }
  };
}

async function getUserUsageStats(openid) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const result = await quotaCollection.where({
      openid,
      date: todayTimestamp
    }).get();

    if (result.data.length === 0) {
      return {
        usedToday: 0,
        remainingToday: FREE_DAILY_LIMIT,
        limit: FREE_DAILY_LIMIT
      };
    }

    const used = result.data[0].usedCount || 0;
    return {
      usedToday: used,
      remainingToday: Math.max(0, FREE_DAILY_LIMIT - used),
      limit: FREE_DAILY_LIMIT
    };
  } catch (error) {
    console.error('Usage stats error:', error);
    return {
      usedToday: 0,
      remainingToday: FREE_DAILY_LIMIT,
      limit: FREE_DAILY_LIMIT
    };
  }
}

async function cleanupOldQuotas(daysToKeep = 7) {
  try {
    const cutoff = Date.now() - daysToKeep * 24 * 60 * 60 * 1000;
    const oldRecords = await quotaCollection.where({
      date: db.command.lt(cutoff)
    }).get();

    for (const record of oldRecords.data) {
      await quotaCollection.doc(record._id).remove();
    }

    return oldRecords.data.length;
  } catch (error) {
    console.error('Quota cleanup error:', error);
    return 0;
  }
}

module.exports = {
  FREE_DAILY_LIMIT,
  checkQuota,
  consumeQuota,
  getUpgradePrompt,
  getUserUsageStats,
  cleanupOldQuotas
};
