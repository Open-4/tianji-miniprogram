const ORDER_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  REFUNDED: 'refunded',
  FAILED: 'failed'
};

const PAY_TYPE = {
  WECHAT: 'wechat',
  COIN: 'coin'
};

const COIN_TXN_TYPE = {
  RECHARGE: 'recharge',
  CONSUME: 'consume',
  REFUND: 'refund'
};

const POST_STATUS = {
  ACTIVE: 'active',
  HIDDEN: 'hidden',
  DELETED: 'deleted'
};

const COMMENT_STATUS = {
  ACTIVE: 'active',
  DELETED: 'deleted'
};

const REPORT_STATUS = {
  PENDING: 'pending',
  RESOLVED: 'resolved',
  DISMISSED: 'dismissed'
};

const CONTENT_MOD_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

const POST_TAG = {
  DISCUSS: '讨论',
  TESTIMONY: '还愿',
  SHARE: '分享',
  CHECKIN: '打卡',
  FORTUNE_FEEDBACK: '运势反馈'
};

const VALID_TAGS = ['讨论', '还愿', '分享', '打卡', '运势反馈'];

const SUBSCRIPTION_TYPE = {
  DAILY_FORTUNE: 'dailyFortune',
  READING_COMPLETE: 'readingComplete',
  VIP_EXPIRY: 'vipExpiry'
};

const COLLECTION = {
  ORDERS: 'orders',
  VIP_INFO: 'vip_info',
  COIN_ACCOUNTS: 'coin_accounts',
  COIN_TRANSACTIONS: 'coin_transactions',
  REFUND_RECORDS: 'refund_records',
  POSTS: 'posts',
  COMMENTS: 'comments',
  REPORTS: 'reports',
  MATCH_RECORDS: 'match_records',
  SUBSCRIPTIONS: 'subscriptions',
  USERS: 'users',
  BAZI_PROFILES: 'bazi_profiles'
};

module.exports = {
  ORDER_STATUS,
  PAY_TYPE,
  COIN_TXN_TYPE,
  POST_STATUS,
  COMMENT_STATUS,
  REPORT_STATUS,
  CONTENT_MOD_STATUS,
  POST_TAG,
  VALID_TAGS,
  SUBSCRIPTION_TYPE,
  COLLECTION
};
