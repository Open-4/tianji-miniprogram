function success(data) {
  return { code: 0, data };
}

function fail(message, code = -1) {
  return { code, message };
}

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

module.exports = {
  success,
  fail,
  generateOrderNo,
  getTodayStr,
  addDays
};
