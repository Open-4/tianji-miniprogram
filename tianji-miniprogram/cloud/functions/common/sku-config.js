const SKU_CATALOG = {
  S001: { name: 'AI深度解读', priceFen: 300, coinPrice: 30, category: 'single', action: 'deep_reading' },
  S002: { name: '合婚报告', priceFen: 200, coinPrice: 20, category: 'single', action: 'match_reading' },
  T001: { name: '日卡', priceFen: 500, coinPrice: 50, category: 'pass', durationDays: 1 },
  T002: { name: '月卡', priceFen: 1500, coinPrice: 150, category: 'pass', durationDays: 30, vipLevel: 1, vipType: 'monthly' },
  T003: { name: '年卡', priceFen: 9800, coinPrice: 980, category: 'pass', durationDays: 365, vipLevel: 2, vipType: 'yearly' },
  C001: { name: '天机币6元', priceFen: 600, coinAmount: 70, category: 'coin' },
  C002: { name: '天机币30元', priceFen: 3000, coinAmount: 380, category: 'coin' },
  C003: { name: '天机币98元', priceFen: 9800, coinAmount: 1300, category: 'coin' }
};

const VIP_QUOTA = {
  0: { fortuneReading: 1, deepReading: 0, matchReading: 0 },
  1: { fortuneReading: 3, deepReading: 3, matchReading: 2 },
  2: { fortuneReading: Infinity, deepReading: Infinity, matchReading: Infinity }
};

function getSku(skuId) {
  return SKU_CATALOG[skuId] || null;
}

function getVipQuota(level) {
  return VIP_QUOTA[level] || VIP_QUOTA[0];
}

module.exports = {
  SKU_CATALOG,
  VIP_QUOTA,
  getSku,
  getVipQuota
};
