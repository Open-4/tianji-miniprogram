/**
 * 天机 - 云数据库集合初始化脚本
 * 执行方式：在微信开发者工具云开发控制台 → 数据库 → 导入
 * 或在云函数中调用此脚本初始化
 */

// 集合定义
const collections = [
  {
    name: 'users',
    indexes: [
      { name: 'openid', fields: [{ name: '_id', direction: 1 }], unique: true },
      { name: 'vipLevel', fields: [{ name: 'vipLevel', direction: 1 }] },
      { name: 'createdAt', fields: [{ name: 'createdAt', direction: -1 }] }
    ]
  },
  {
    name: 'bazi_profiles',
    indexes: [
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }] },
      { name: 'userId_createdAt', fields: [
        { name: 'userId', direction: 1 },
        { name: 'createdAt', direction: -1 }
      ]}
    ]
  },
  {
    name: 'reading_history',
    indexes: [
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }] },
      { name: 'userId_type_createdAt', fields: [
        { name: 'userId', direction: 1 },
        { name: 'type', direction: 1 },
        { name: 'createdAt', direction: -1 }
      ]},
      { name: 'createdAt', fields: [{ name: 'createdAt', direction: -1 }] }
    ]
  },
  {
    name: 'orders',
    indexes: [
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }] },
      { name: 'userId_status', fields: [
        { name: 'userId', direction: 1 },
        { name: 'status', direction: 1 }
      ]},
      { name: 'transactionId', fields: [{ name: 'transactionId', direction: 1 }], unique: true },
      { name: 'createdAt', fields: [{ name: 'createdAt', direction: -1 }] }
    ]
  },
  {
    name: 'community_posts',
    indexes: [
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }] },
      { name: 'status_createdAt', fields: [
        { name: 'status', direction: 1 },
        { name: 'createdAt', direction: -1 }
      ]},
      { name: 'likeCount', fields: [{ name: 'likeCount', direction: -1 }] }
    ]
  },
  {
    name: 'comments',
    indexes: [
      { name: 'postId', fields: [{ name: 'postId', direction: 1 }] },
      { name: 'postId_createdAt', fields: [
        { name: 'postId', direction: 1 },
        { name: 'createdAt', direction: 1 }
      ]},
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }] }
    ]
  },
  {
    name: 'coin_transactions',
    indexes: [
      { name: 'userId_createdAt', fields: [
        { name: 'userId', direction: 1 },
        { name: 'createdAt', direction: -1 }
      ]},
      { name: 'type', fields: [{ name: 'type', direction: 1 }] }
    ]
  },
  {
    name: 'vip_info',
    indexes: [
      { name: 'userId', fields: [{ name: 'userId', direction: 1 }], unique: true }
    ]
  },
  {
    name: 'daily_fortune_cache',
    indexes: [
      { name: 'cache_key', fields: [{ name: 'cache_key', direction: 1 }], unique: true },
      { name: 'expires_at', fields: [{ name: 'expires_at', direction: 1 }] }
    ]
  }
];

// 初始化函数（在云函数中执行）
async function initDatabase() {
  const cloud = require('wx-server-sdk');
  cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
  const db = cloud.database();

  for (const col of collections) {
    try {
      await db.createCollection(col.name);
      console.log(`集合 ${col.name} 创建成功`);
    } catch (e) {
      if (e.errCode === -1) {
        console.log(`集合 ${col.name} 已存在，跳过`);
      } else {
        console.error(`集合 ${col.name} 创建失败:`, e);
      }
    }
  }

  // 创建索引
  for (const col of collections) {
    for (const idx of col.indexes) {
      try {
        await db.collection(col.name).createIndex(idx.name, {
          fields: Object.fromEntries(idx.fields.map(f => [f.name, f.direction])),
          unique: idx.unique || false
        });
        console.log(`索引 ${col.name}.${idx.name} 创建成功`);
      } catch (e) {
        console.log(`索引 ${col.name}.${idx.name} 已存在或创建失败:`, e.message);
      }
    }
  }

  return { success: true, collections: collections.map(c => c.name) };
}

module.exports = { initDatabase, collections };
