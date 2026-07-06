const cloud = require('wx-server-sdk');
const { getSku } = require('../common/sku-config');
const { ORDER_STATUS, PAY_TYPE, COIN_TXN_TYPE, COLLECTION } = require('../common/constants');
const { generateOrderNo, success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { skuId, payType } = event;

  const sku = getSku(skuId);
  if (!sku) {
    return fail('SKU不存在');
  }

  if (payType !== PAY_TYPE.WECHAT && payType !== PAY_TYPE.COIN) {
    return fail('无效的支付方式');
  }

  const orderNo = generateOrderNo();
  const now = new Date();

  if (payType === PAY_TYPE.COIN) {
    return handleCoinPayment(OPENID, orderNo, sku, now);
  }

  return handleWechatPayment(OPENID, orderNo, sku, now);
};

async function handleWechatPayment(openid, orderNo, sku, now) {
  const order = {
    orderNo,
    skuId: sku.name,
    priceFen: sku.priceFen,
    payType: PAY_TYPE.WECHAT,
    status: ORDER_STATUS.PENDING,
    transactionId: null,
    createdAt: now,
    paidAt: null
  };

  await db.collection(COLLECTION.ORDERS).add({ data: order });

  try {
    const payResult = await cloud.cloudPay.unifiedOrder({
      body: `天机-${sku.name}`,
      outTradeNo: orderNo,
      spbillCreateIp: '127.0.0.1',
      subMchId: process.env.MCH_ID,
      totalFee: sku.priceFen,
      envId: cloud.DYNAMIC_CURRENT_ENV,
      functionName: 'payCallback',
      nonceStr: generateNonceStr(),
      tradeType: 'JSAPI'
    });

    if (payResult.payment) {
      return success({
        orderNo,
        payment: payResult.payment
      });
    }

    return fail('调用支付接口失败');
  } catch (err) {
    console.error('Unified order failed:', err);
    await db.collection(COLLECTION.ORDERS).doc(order._id).update({
      data: { status: ORDER_STATUS.FAILED }
    });
    return fail('创建订单失败');
  }
}

async function handleCoinPayment(openid, orderNo, sku, now) {
  const coinPrice = sku.coinPrice;

  const accountRes = await db.collection(COLLECTION.COIN_ACCOUNTS)
    .where({ _openid: openid })
    .limit(1)
    .get();

  const balance = accountRes.data.length > 0 ? accountRes.data[0].balance : 0;

  if (balance < coinPrice) {
    return fail('余额不足', -2);
  }

  const newBalance = balance - coinPrice;

  const transaction = db.startTransaction();

  try {
    await transaction.collection(COLLECTION.COIN_ACCOUNTS)
      .where({ _openid: openid })
      .update({ data: { balance: newBalance, updatedAt: now } });

    await transaction.collection(COLLECTION.COIN_TRANSACTIONS).add({
      data: {
        amount: -coinPrice,
        type: COIN_TXN_TYPE.CONSUME,
        skuId: sku.name,
        orderId: orderNo,
        balanceAfter: newBalance,
        createdAt: now
      }
    });

    await transaction.collection(COLLECTION.ORDERS).add({
      data: {
        orderNo,
        skuId: sku.name,
        priceFen: sku.priceFen,
        payType: PAY_TYPE.COIN,
        status: ORDER_STATUS.PAID,
        transactionId: null,
        createdAt: now,
        paidAt: now
      }
    });

    await transaction.commit();

    await fulfillOrder(openid, sku, orderNo);

    return success({ orderNo, newBalance });
  } catch (err) {
    await transaction.rollback();
    console.error('Coin payment failed:', err);
    return fail('支付失败，请重试');
  }
}

async function fulfillOrder(openid, sku, orderNo) {
  if (sku.category === 'single') {
    await db.collection(COLLECTION.ORDERS).where({ orderNo }).update({
      data: { fulfilled: true }
    });
  } else if (sku.category === 'pass') {
    const vipInfo = await db.collection(COLLECTION.VIP_INFO)
      .where({ _openid: openid })
      .limit(1)
      .get();

    const now = new Date();
    let startDate = now;
    let currentExpire = now;

    if (vipInfo.data.length > 0 && vipInfo.data[0].expireDate > now) {
      currentExpire = new Date(vipInfo.data[0].expireDate);
      startDate = new Date(vipInfo.data[0].startDate);
    }

    const newExpire = new Date(currentExpire);
    newExpire.setDate(newExpire.getDate() + sku.durationDays);

    if (vipInfo.data.length > 0) {
      await db.collection(COLLECTION.VIP_INFO).where({ _openid: openid }).update({
        data: {
          level: sku.vipLevel || 1,
          vipType: sku.vipType || 'monthly',
          expireDate: newExpire,
          updatedAt: now
        }
      });
    } else {
      await db.collection(COLLECTION.VIP_INFO).add({
        data: {
          level: sku.vipLevel || 1,
          vipType: sku.vipType || 'monthly',
          startDate: startDate,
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
  } else if (sku.category === 'coin') {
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
  }
}

function generateNonceStr() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

module.exports = { fulfillOrder };
