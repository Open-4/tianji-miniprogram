const cloud = require('wx-server-sdk');
const { getSku } = require('../common/sku-config');
const { ORDER_STATUS, COIN_TXN_TYPE, COLLECTION } = require('../common/constants');
const { success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { orderNo, reason } = event;

  if (!orderNo) {
    return fail('缺少订单号');
  }

  const orderRes = await db.collection(COLLECTION.ORDERS)
    .where({ orderNo })
    .limit(1)
    .get();

  if (orderRes.data.length === 0) {
    return fail('订单不存在');
  }

  const order = orderRes.data[0];

  if (order.status !== ORDER_STATUS.PAID) {
    return fail('订单状态不允许退款');
  }

  const now = new Date();

  await db.collection(COLLECTION.ORDERS).doc(order._id).update({
    data: {
      status: ORDER_STATUS.REFUNDED,
      refundReason: reason || '用户申请退款',
      refundedAt: now
    }
  });

  const sku = Object.values(require('../common/sku-config').SKU_CATALOG)
    .find(s => s.name === order.skuId);

  if (sku) {
    await reverseFulfillment(order._openid, sku, orderNo, now);
  }

  if (order.payType === 'wechat' && order.transactionId) {
    try {
      await cloud.cloudPay.refund({
        subMchId: process.env.MCH_ID,
        outTradeNo: orderNo,
        outRefundNo: `R${orderNo}`,
        totalFee: order.priceFen,
        refundFee: order.priceFen
      });
    } catch (err) {
      console.error('WeChat refund API failed:', err);
    }
  }

  await db.collection(COLLECTION.REFUND_RECORDS).add({
    data: {
      orderNo,
      skuId: order.skuId,
      priceFen: order.priceFen,
      reason: reason || '用户申请退款',
      status: 'processed',
      createdAt: now
    }
  });

  return success({ orderNo, message: '退款已处理' });
};

async function reverseFulfillment(openid, sku, orderNo, now) {
  if (sku.category === 'coin') {
    const accountRes = await db.collection(COLLECTION.COIN_ACCOUNTS)
      .where({ _openid: openid })
      .limit(1)
      .get();

    if (accountRes.data.length > 0) {
      const currentBalance = accountRes.data[0].balance;
      const newBalance = Math.max(0, currentBalance - sku.coinAmount);

      await db.collection(COLLECTION.COIN_ACCOUNTS).where({ _openid: openid }).update({
        data: { balance: newBalance, updatedAt: now }
      });

      await db.collection(COLLECTION.COIN_TRANSACTIONS).add({
        data: {
          amount: -sku.coinAmount,
          type: COIN_TXN_TYPE.REFUND,
          skuId: sku.name,
          orderId: orderNo,
          balanceAfter: newBalance,
          createdAt: now
        }
      });
    }
  } else if (sku.category === 'pass') {
    const vipRes = await db.collection(COLLECTION.VIP_INFO)
      .where({ _openid: openid })
      .limit(1)
      .get();

    if (vipRes.data.length > 0) {
      const vipInfo = vipRes.data[0];
      const currentExpire = new Date(vipInfo.expireDate);
      const newExpire = new Date(currentExpire);
      newExpire.setDate(newExpire.getDate() - sku.durationDays);

      if (newExpire < now) {
        await db.collection(COLLECTION.VIP_INFO).where({ _openid: openid }).update({
          data: { level: 0, vipType: null, expireDate: now, updatedAt: now }
        });
      } else {
        await db.collection(COLLECTION.VIP_INFO).where({ _openid: openid }).update({
          data: { expireDate: newExpire, updatedAt: now }
        });
      }
    }
  }
}
