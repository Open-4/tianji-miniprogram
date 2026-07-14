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

const COLLECTION = {
  ORDERS: 'orders',
  VIP_INFO: 'vip_info',
  COIN_ACCOUNTS: 'coin_accounts',
  COIN_TRANSACTIONS: 'coin_transactions',
  REFUND_RECORDS: 'refund_records'
};

module.exports = {
  ORDER_STATUS,
  PAY_TYPE,
  COIN_TXN_TYPE,
  COLLECTION
};
