const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const COLLECTIONS = {
  users: {
    indexes: [
      { fields: [{ fieldPath: 'openid', order: 'asc' }], unique: true },
      { fields: [{ fieldPath: 'vipLevel', order: 'desc' }] }
    ]
  },
  bazi_profiles: {
    indexes: [
      { fields: [{ fieldPath: 'openid', order: 'asc' }, { fieldPath: 'createdAt', order: 'desc' }] }
    ]
  },
  reading_history: {
    indexes: [
      { fields: [{ fieldPath: 'openid', order: 'asc' }, { fieldPath: 'createdAt', order: 'desc' }] },
      { fields: [{ fieldPath: 'type', order: 'asc' }] }
    ]
  },
  orders: {
    indexes: [
      { fields: [{ fieldPath: 'openid', order: 'asc' }, { fieldPath: 'createdAt', order: 'desc' }] },
      { fields: [{ fieldPath: 'status', order: 'asc' }] }
    ]
  },
  community_posts: {
    indexes: [
      { fields: [{ fieldPath: 'createdAt', order: 'desc' }] },
      { fields: [{ fieldPath: 'likesCount', order: 'desc' }] }
    ]
  }
};

exports.main = async (event, context) => {
  const results = {};

  for (const [name, config] of Object.entries(COLLECTIONS)) {
    try {
      const checkRes = await db.collection(name).limit(1).get();
      results[name] = { status: 'exists', recordCount: checkRes.data.length };
    } catch (err) {
      if (err.errCode === -502005) {
        results[name] = { status: 'not_found', message: '请在云开发控制台手动创建集合: ' + name };
      } else {
        results[name] = { status: 'error', message: err.message };
      }
    }
  }

  return {
    code: 0,
    data: {
      collections: results,
      note: '云数据库集合需在控制台手动创建，索引信息见 schema 文档'
    }
  };
};
