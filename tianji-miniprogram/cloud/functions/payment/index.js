// 天机 - 支付云函数
// 路径: cloud/functions/payment/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return { success: false, error: '获取openid失败' };
  }

  const { action } = event;

  switch (action) {
    case 'createOrder':
      return await createOrder(event, openid);
    case 'payCallback':
      return await payCallback(event);
    case 'getOrders':
      return await getOrders(event, openid);
    case 'getOrderDetail':
      return await getOrderDetail(event, openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function createOrder(event, openid) {
  const { productId, productName, productType, amountCny, coinAmount, payChannel } = event;

  if (!productId || !productName || !productType || !payChannel) {
    return { success: false, error: '缺少订单参数' };
  }

  const orderNo = 'TJ' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();

  const order = {
    orderNo,
    userId: openid,
    productId,
    productName,
    productType,
    amountCny: amountCny || 0,
    coinAmount: coinAmount || 0,
    payChannel,
    status: 'pending',
    createdAt: db.serverDate()
  };

  try {
    const result = await db.collection('orders').add({ data: order });

    if (payChannel === 'coin') {
      const user = await db.collection('users').doc(openid).get();
      const coins = user.data.coins || 0;
      if (coins < (amountCny || 0)) {
        return { success: false, error: '天机币不足', code: 'INSUFFICIENT_COINS' };
      }
      await db.collection('users').doc(openid).update({
        data: { coins: coins - amountCny }
      });
      await db.collection('orders').doc(result._id).update({
        data: { status: 'paid', paidAt: db.serverDate() }
      });
      return { success: true, data: { orderNo, status: 'paid' } };
    }

    // TODO: 微信支付 - 调用统一下单接口
    return { success: true, data: { orderNo, status: 'pending' } };
  } catch (e) {
    return { success: false, error: '创建订单失败: ' + e.message };
  }
}

async function payCallback(event) {
  // TODO: 处理微信支付回调
  return { success: true };
}

async function getOrders(event, openid) {
  const { status, page = 1, pageSize = 20 } = event;

  const where = { userId: openid };
  if (status) {
    where.status = status;
  }

  try {
    const result = await db.collection('orders')
      .where(where)
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function getOrderDetail(event, openid) {
  const { orderNo } = event;

  if (!orderNo) {
    return { success: false, error: '缺少订单号' };
  }

  try {
    const result = await db.collection('orders')
      .where({ orderNo, userId: openid })
      .limit(1)
      .get();
    if (result.data && result.data.length > 0) {
      return { success: true, data: result.data[0] };
    }
    return { success: false, error: '订单不存在' };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}
