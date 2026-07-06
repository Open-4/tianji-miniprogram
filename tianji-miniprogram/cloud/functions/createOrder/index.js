const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const { getSku, SKU_CATALOG } = require('../common/sku-config');
const { ORDER_STATUS, PAY_TYPE, COIN_TXN_TYPE, COLLECTION } = require('../common/constants');
const { generateOrderNo, success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { skuId, payType } = event;

  if (!skuId || typeof skuId !== 'string') {
    return fail('缺少商品ID');
  }

  const sku = getSku(skuId);
  if (!sku) {
    return fail('SKU不存在');
  }

  if (payType !== PAY_TYPE.WECHAT && payType !== PAY_TYPE.COIN) {
    return fail('无效的支付方式');
  }

  if (payType === PAY_TYPE.COIN && !sku.coinPrice) {
    return fail('该商品不支持天机币支付');
  }

  const orderNo = generateOrderNo();
  const now = new Date();

  if (payType === PAY_TYPE.COIN) {
    return handleCoinPayment(OPENID, orderNo, skuId, sku, now);
  }

  return handleWechatPayment(OPENID, orderNo, skuId, sku, now);
};

async function handleWechatPayment(openid, orderNo, skuId, sku, now) {
  const orderData = {
    orderNo,
    skuId,
    skuName: sku.name,
    priceFen: sku.priceFen,
    payType: PAY_TYPE.WECHAT,
    status: ORDER_STATUS.PENDING,
    transactionId: null,
    createdAt: now,
    paidAt: null,
    _openid: openid
  };

  const addResult = await db.collection(COLLECTION.ORDERS).add({ data: orderData });
  const orderId = addResult._id;

  const mchId = process.env.MCH_ID;
  if (!mchId) {
    await db.collection(COLLECTION.ORDERS).doc(orderId).update({
      data: { status: ORDER_STATUS.FAILED, failReason: '商户号未配置' }
    });
    return fail('支付系统未配置商户号');
  }

  try {
    const payResult = await cloud.cloudPay.unifiedOrder({
      body: `天机-${sku.name}`,
      outTradeNo: orderNo,
      spbillCreateIp: '127.0.0.1',
      subMchId: mchId,
      totalFee: sku.priceFen,
      envId: cloud.DYNAMIC_CURRENT_ENV,
      functionName: 'payCallback',
      nonceStr: generateNonceStr(),
      tradeType: 'JSAPI'
    });

    if (payResult.errcode !== undefined && payResult.errcode !== 0) {
      console.error('Unified order API error:', payResult);
      await db.collection(COLLECTION.ORDERS).doc(orderId).update({
        data: { status: ORDER_STATUS.FAILED, failReason: payResult.errmsg || '统一下单失败' }
      });
      return fail(payResult.errmsg || '调用支付接口失败');
    }

    if (payResult.payment) {
      return success({
        orderNo,
        payment: payResult.payment
      });
    }

    await db.collection(COLLECTION.ORDERS).doc(orderId).update({
      data: { status: ORDER_STATUS.FAILED, failReason: '无支付参数返回' }
    });
    return fail('调用支付接口失败：无支付参数');
  } catch (err) {
    console.error('Unified order exception:', err);
    try {
      await db.collection(COLLECTION.ORDERS).doc(orderId).update({
        data: { status: ORDER_STATUS.FAILED, failReason: err.message || '系统异常' }
      });
    } catch (updateErr) {
      console.error('Failed to update order status:', updateErr);
    }
    return fail('创建订单失败，请重试');
  }
}

async function handleCoinPayment(openid, orderNo, skuId, sku, now) {
  const coinPrice = sku.coinPrice;

  const transaction = db.startTransaction();
  let newBalance;

  try {
    const accountRes = await transaction.collection(COLLECTION.COIN_ACCOUNTS)
      .where({ _openid: openid })
      .limit(1)
      .get();

    const currentBalance = accountRes.data.length > 0 ? accountRes.data[0].balance : 0;

    if (currentBalance < coinPrice) {
      await transaction.rollback();
      return fail('余额不足', -2);
    }

    newBalance = currentBalance - coinPrice;

    if (accountRes.data.length > 0) {
      const updateResult = await transaction.collection(COLLECTION.COIN_ACCOUNTS)
        .where({ _openid: openid, balance: currentBalance })
        .update({ data: { balance: newBalance, updatedAt: now } });

      if (updateResult.stats.updated === 0) {
        await transaction.rollback();
        return fail('账户状态异常，请重试');
      }
    } else {
      await transaction.rollback();
      return fail('请先充值', -2);
    }

    await transaction.collection(COLLECTION.COIN_TRANSACTIONS).add({
      data: {
        amount: -coinPrice,
        type: COIN_TXN_TYPE.CONSUME,
        skuId,
        skuName: sku.name,
        orderId: orderNo,
        balanceAfter: newBalance,
        createdAt: now,
        _openid: openid
      }
    });

    await transaction.collection(COLLECTION.ORDERS).add({
      data: {
        orderNo,
        skuId,
        skuName: sku.name,
        priceFen: sku.priceFen,
        payType: PAY_TYPE.COIN,
        status: ORDER_STATUS.PAID,
        transactionId: null,
        createdAt: now,
        paidAt: now,
        fulfilled: false,
        _openid: openid
      }
    });

    await transaction.commit();
  } catch (err) {
    try { await transaction.rollback(); } catch (e) { /* ignore */ }
    console.error('Coin payment transaction failed:', err);
    return fail('支付失败，请重试');
  }

  await fulfillOrder(openid, skuId, sku, orderNo, now);

  return success({ orderNo, newBalance });
}

async function fulfillOrder(openid, skuId, sku, orderNo, now) {
  now = now || new Date();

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
        dailyQuota: { date: '', fortuneReading: 0, deepReading: 0, matchReading: 0 },
        createdAt: now,
        updatedAt: now,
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
      skuId,
      skuName: sku.name,
      orderId: orderNo,
      balanceAfter: newBalance,
      createdAt: now,
      _openid: openid
    }
  });
}

function generateNonceStr() {
  return crypto.randomBytes(16).toString('hex');
}

module.exports = { fulfillOrder, handleCoinPayment, handleWechatPayment };
