const cloud = require('wx-server-sdk');
const { COLLECTION } = require('../common/constants');
const { success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();

  const accountRes = await db.collection(COLLECTION.COIN_ACCOUNTS)
    .where({ _openid: OPENID })
    .limit(1)
    .get();

  const balance = accountRes.data.length > 0 ? accountRes.data[0].balance : 0;

  const txnRes = await db.collection(COLLECTION.COIN_TRANSACTIONS)
    .where({ _openid: OPENID })
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get();

  const recentTransactions = txnRes.data.map(t => ({
    id: t._id,
    amount: t.amount,
    type: t.type,
    skuId: t.skuId,
    orderId: t.orderId,
    balanceAfter: t.balanceAfter,
    createdAt: t.createdAt
  }));

  return success({
    balance,
    recentTransactions
  });
};
