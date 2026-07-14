const cloud = require('wx-server-sdk');
const { ORDER_STATUS, COLLECTION } = require('../common/constants');
const { success, fail } = require('../common/pay-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { date } = event;

  const targetDate = date || getTodayStr();
  const startOfDay = new Date(`${targetDate}T00:00:00+08:00`);
  const endOfDay = new Date(`${targetDate}T23:59:59+08:00`);

  const ordersRes = await db.collection(COLLECTION.ORDERS)
    .where({
      status: ORDER_STATUS.PAID,
      paidAt: db.command.gte(startOfDay).and(db.command.lte(endOfDay)),
      payType: 'wechat'
    })
    .limit(1000)
    .get();

  const orders = ordersRes.data;
  const totalFen = orders.reduce((sum, o) => sum + o.priceFen, 0);

  const result = {
    date: targetDate,
    orderCount: orders.length,
    totalFen,
    totalYuan: (totalFen / 100).toFixed(2),
    orders: orders.map(o => ({
      orderNo: o.orderNo,
      skuId: o.skuId,
      priceFen: o.priceFen,
      transactionId: o.transactionId,
      paidAt: o.paidAt
    }))
  };

  console.log(`Reconciliation for ${targetDate}: ${orders.length} orders, ${totalFen} fen`);

  return success(result);
};

function getTodayStr() {
  const now = new Date();
  const offset = 8 * 60;
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const beijing = new Date(utc + offset * 60000);
  const y = beijing.getFullYear();
  const m = String(beijing.getMonth() + 1).padStart(2, '0');
  const d = String(beijing.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
