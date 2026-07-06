const cloud = require('wx-server-sdk');
const { getSku } = require('../common/sku-config');
const { ORDER_STATUS, COIN_TXN_TYPE, COLLECTION } = require('../common/constants');
const { getTodayStr } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { outTradeNo, resultCode, returnCode, transactionId } = event;

  if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') {
    console.log('Payment not successful:', returnCode, resultCode);
    return { errcode: 0, errmsg: 'OK' };
  }

  const orderRes = await db.collection(COLLECTION.ORDERS)
    .where({ orderNo: outTradeNo })
    .limit(1)
    .get();

  if (orderRes.data.length === 0) {
    console.error('Order not found:', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  const order = orderRes.data[0];

  if (order.status === ORDER_STATUS.PAID) {
    console.log('Order already processed:', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  const now = new Date();

  await db.collection(COLLECTION.ORDERS).doc(order._id).update({
    data: {
      status: ORDER_STATUS.PAID,
      transactionId: transactionId,
      paidAt: now
    }
  });

  const sku = Object.values(require('../common/sku-config').SKU_CATALOG)
    .find(s => s.name === order.skuId);

  if (!sku) {
    console.error('SKU not found for order:', order.skuId);
    return { errcode: 0, errmsg: 'OK' };
  }

  await fulfillSku(order._openid, sku, outTradeNo, now);

  console.log('Order fulfilled:', outTradeNo);
  return { errcode: 0, errmsg: 'OK' };
};

async function fulfillSku(openid, sku, orderNo, now) {
  if (sku.category === 'single') {
    console.log(`Fulfilling single-use: ${sku.name} for ${openid}`);
  } else if (sku.category === 'pass') {
    await activateVip(openid, sku, now);
  } else if (sku.category === 'coin') {
    await addCoins(openid, sku, orderNo, now);
  }
}

async function activateVip(openid, sku, now) {
  const vipInfo = await db.collection(COLLECTION.VIP_INFO)
    .where({ _openid: openid })
    .limit(1)
    .get();

  let baseDate = now;
  if (vipInfo.data.length > 0 && vipInfo.data[0].expireDate > now) {
    baseDate = new Date(vipInfo.data[0].expireDate);
  }

  const newExpire = new Date(baseDate);
  newExpire.setDate(newExpire.getDate() + sku.durationDays);

  const level = sku.vipLevel || 1;
  const vipType = sku.vipType || 'monthly';

  if (vipInfo.data.length > 0) {
    await db.collection(COLLECTION.VIP_INFO).where({ _openid: openid }).update({
      data: {
        level,
        vipType,
        expireDate: newExpire,
        updatedAt: now
      }
    });
  } else {
    await db.collection(COLLECTION.VIP_INFO).add({
      data: {
        level,
        vipType,
        startDate: now,
        expireDate: newExpire,
        dailyQuota: {
          date: '',
          fortuneReading: 0,
          deepReading: 0,
          matchReading: 0
        },
        createdAt: now,
        updatedAt: now
      }
    });
  }

  console.log(`VIP activated: level=${level}, type=${vipType}, expire=${newExpire.toISOString()}`);
}

async function addCoins(openid, sku, orderNo, now) {
  const accountRes = await db.collection(COLLECTION.COIN_ACCOUNTS)
    .where({ _openid: openid })
    .limit(1)
    .get();

  const currentBalance = accountRes.data.length > 0 ? accountRes.data[0].balance : 0;
  const newBalance = currentBalance + sku.coinAmount;

  if (accountRes.data.length > 0) {
    await db.collection(COLLECTION.COIN_ACCOUNTS).where({ _openid: openid }).update({
      data: { balance: newBalance, updatedAt: now }
    });
  } else {
    await db.collection(COLLECTION.COIN_ACCOUNTS).add({
      data: { balance: newBalance, updatedAt: now }
    });
  }

  await db.collection(COLLECTION.COIN_TRANSACTIONS).add({
    data: {
      amount: sku.coinAmount,
      type: COIN_TXN_TYPE.RECHARGE,
      skuId: sku.name,
      orderId: orderNo,
      balanceAfter: newBalance,
      createdAt: now
    }
  });

  console.log(`Coins added: +${sku.coinAmount}, new balance=${newBalance}`);
}
