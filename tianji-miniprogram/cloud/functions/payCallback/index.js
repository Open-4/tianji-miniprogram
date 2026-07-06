const cloud = require('wx-server-sdk');
const { SKU_CATALOG } = require('../common/sku-config');
const { ORDER_STATUS, COIN_TXN_TYPE, COLLECTION } = require('../common/constants');
const { verifySignature } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    return await processCallback(event);
  } catch (err) {
    console.error('payCallback unhandled error:', err);
    return { errcode: 0, errmsg: 'OK' };
  }
};

async function processCallback(event) {
  const {
    outTradeNo,
    resultCode,
    returnCode,
    transactionId,
    totalFee,
    sign,
    signType,
    nonceStr,
    timeEnd,
    result_code,
    return_code
  } = event;

  const finalReturnCode = returnCode || return_code;
  const finalResultCode = resultCode || result_code;

  if (finalReturnCode !== 'SUCCESS' || finalResultCode !== 'SUCCESS') {
    console.log('Payment not successful:', finalReturnCode, finalResultCode);
    return { errcode: 0, errmsg: 'OK' };
  }

  if (!outTradeNo || typeof outTradeNo !== 'string') {
    console.error('Missing or invalid outTradeNo');
    return { errcode: 0, errmsg: 'OK' };
  }

  if (!/^TJ\d{14}$/.test(outTradeNo)) {
    console.error('Invalid order number format:', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  if (sign && nonceStr) {
    const apiKey = process.env.PAY_API_KEY;
    if (apiKey) {
      const verified = verifySignature(event, apiKey);
      if (!verified) {
        console.error('Signature verification FAILED for:', outTradeNo);
        return { errcode: 0, errmsg: 'OK' };
      }
      console.log('Signature verified for:', outTradeNo);
    }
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
    console.log('Order already processed (idempotent):', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  if (order.status === ORDER_STATUS.REFUNDED) {
    console.error('Order already refunded, ignoring payment callback:', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  if (totalFee !== undefined && totalFee !== order.priceFen) {
    console.error(`Amount mismatch! Order expects ${order.priceFen}, callback says ${totalFee}. Order: ${outTradeNo}`);
    await db.collection(COLLECTION.ORDERS).doc(order._id).update({
      data: {
        status: ORDER_STATUS.FAILED,
        failReason: `金额不匹配: 期望${order.priceFen}分, 实际${totalFee}分`,
        callbackTotalFee: totalFee
      }
    });
    return { errcode: 0, errmsg: 'OK' };
  }

  const now = new Date();

  await db.collection(COLLECTION.ORDERS).doc(order._id).update({
    data: {
      status: ORDER_STATUS.PAID,
      transactionId: transactionId || null,
      paidAt: now,
      callbackTimeEnd: timeEnd || null
    }
  });

  const skuId = order.skuId;
  const sku = SKU_CATALOG[skuId];

  if (!sku) {
    console.error('SKU config not found for skuId:', skuId, 'order:', outTradeNo);
    return { errcode: 0, errmsg: 'OK' };
  }

  await fulfillSku(order._openid, skuId, sku, outTradeNo, now);

  console.log(`Order fulfilled: ${outTradeNo}, sku=${skuId}, user=${order._openid}`);
  return { errcode: 0, errmsg: 'OK' };
}

async function fulfillSku(openid, skuId, sku, orderNo, now) {
  if (sku.category === 'single') {
    await db.collection(COLLECTION.ORDERS).where({ orderNo }).update({
      data: { fulfilled: true, fulfilledAt: now }
    });
    return;
  }

  if (sku.category === 'pass') {
    await activateVip(openid, sku, now);
    await db.collection(COLLECTION.ORDERS).where({ orderNo }).update({
      data: { fulfilled: true, fulfilledAt: now }
    });
    return;
  }

  if (sku.category === 'coin') {
    await addCoins(openid, sku, skuId, orderNo, now);
    await db.collection(COLLECTION.ORDERS).where({ orderNo }).update({
      data: { fulfilled: true, fulfilledAt: now }
    });
    return;
  }
}

async function activateVip(openid, sku, now) {
  const vipRes = await db.collection(COLLECTION.VIP_INFO)
    .where({ _openid: openid })
    .limit(1)
    .get();

  let baseDate = now;
  if (vipRes.data.length > 0 && vipRes.data[0].expireDate > now) {
    baseDate = new Date(vipRes.data[0].expireDate);
  }

  const newExpire = new Date(baseDate);
  newExpire.setDate(newExpire.getDate() + sku.durationDays);

  const level = sku.vipLevel || 1;
  const vipType = sku.vipType || 'monthly';

  if (vipRes.data.length > 0) {
    await db.collection(COLLECTION.VIP_INFO).where({ _openid: openid }).update({
      data: { level, vipType, expireDate: newExpire, updatedAt: now }
    });
  } else {
    await db.collection(COLLECTION.VIP_INFO).add({
      data: {
        level, vipType,
        startDate: now, expireDate: newExpire,
        dailyQuota: { date: '', fortuneReading: 0, deepReading: 0, matchReading: 0 },
        createdAt: now, updatedAt: now,
        _openid: openid
      }
    });
  }
}

async function addCoins(openid, sku, skuId, orderNo, now) {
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
      data: { balance: newBalance, updatedAt: now, _openid: openid }
    });
  }

  await db.collection(COLLECTION.COIN_TRANSACTIONS).add({
    data: {
      amount: sku.coinAmount,
      type: COIN_TXN_TYPE.RECHARGE,
      skuId, skuName: sku.name,
      orderId: orderNo, balanceAfter: newBalance,
      createdAt: now, _openid: openid
    }
  });
}
