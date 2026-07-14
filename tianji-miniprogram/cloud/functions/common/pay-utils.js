const crypto = require('crypto');

function generateOrderNo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
  return `TJ${y}${m}${d}${rand}`;
}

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

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function success(data) {
  return { code: 0, data };
}

function fail(message, code = -1) {
  return { code, message };
}

function verifySignature(event, apiKey) {
  const sign = event.sign;
  if (!sign) return false;

  const sortedKeys = Object.keys(event)
    .filter(k => k !== 'sign' && event[k] !== '' && event[k] !== undefined && event[k] !== null)
    .sort();

  const stringA = sortedKeys.map(k => `${k}=${event[k]}`).join('&');
  const stringSignTemp = `${stringA}&key=${apiKey}`;

  const signType = (event.signType || event.sign_type || 'MD5').toUpperCase();
  let expectedSign;

  if (signType === 'HMAC-SHA256') {
    expectedSign = crypto.createHmac('sha256', apiKey).update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
  } else {
    expectedSign = crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
  }

  return expectedSign === sign;
}

function isValidOrderNo(orderNo) {
  return typeof orderNo === 'string' && /^TJ\d{14}$/.test(orderNo);
}

module.exports = {
  generateOrderNo,
  getTodayStr,
  addDays,
  success,
  fail,
  verifySignature,
  isValidOrderNo
};
