/**
 * Cache Layer with TTL Management
 * Database-backed cache for AI reading responses
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const cacheCollection = db.collection('ai_cache');

const CACHE_TTL = {
  DAILY_FORTUNE: 24 * 60 * 60 * 1000, // 24 hours
  QA_READING: 7 * 24 * 60 * 60 * 1000, // 7 days
  BAZI_ANALYSIS: 30 * 24 * 60 * 60 * 1000 // 30 days
};

function generateCacheKey(openid, bazi, date, questionType) {
  const baziStr = `${bazi.fourPillars.year}-${bazi.fourPillars.month}-${bazi.fourPillars.day}-${bazi.fourPillars.hour}`;
  const dateStr = date ? `${date.year}-${date.month}-${date.day}` : 'none';
  const raw = `${openid}:${baziStr}:${dateStr}:${questionType}`;

  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

async function getCache(key) {
  try {
    const result = await cacheCollection.where({ key }).get();

    if (result.data.length === 0) {
      return null;
    }

    const cached = result.data[0];
    const now = Date.now();

    if (now > cached.expireAt) {
      await cacheCollection.doc(cached._id).remove();
      return null;
    }

    return cached.value;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
}

async function setCache(key, value, ttl) {
  try {
    const now = Date.now();
    const expireAt = now + ttl;

    const existing = await cacheCollection.where({ key }).get();

    if (existing.data.length > 0) {
      await cacheCollection.doc(existing.data[0]._id).update({
        data: {
          value,
          expireAt,
          updatedAt: now
        }
      });
    } else {
      await cacheCollection.add({
        data: {
          key,
          value,
          expireAt,
          createdAt: now,
          updatedAt: now
        }
      });
    }
  } catch (error) {
    console.error('Cache set error:', error);
  }
}

async function deleteCache(key) {
  try {
    await cacheCollection.where({ key }).remove();
  } catch (error) {
    console.error('Cache delete error:', error);
  }
}

async function cleanupExpiredCache() {
  try {
    const now = Date.now();
    const expired = await cacheCollection.where({
      expireAt: db.command.lt(now)
    }).get();

    for (const item of expired.data) {
      await cacheCollection.doc(item._id).remove();
    }

    return expired.data.length;
  } catch (error) {
    console.error('Cache cleanup error:', error);
    return 0;
  }
}

module.exports = {
  CACHE_TTL,
  generateCacheKey,
  getCache,
  setCache,
  deleteCache,
  cleanupExpiredCache
};
