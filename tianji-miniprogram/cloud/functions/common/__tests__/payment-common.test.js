/**
 * Tests for payment system common modules
 * Tests: sku-config.js, constants.js, pay-utils.js
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

const { SKU_CATALOG, VIP_QUOTA, getSku, getVipQuota } = require('../sku-config');
const { ORDER_STATUS, PAY_TYPE, COIN_TXN_TYPE, COLLECTION } = require('../constants');
const { generateOrderNo, getTodayStr, addDays, success, fail } = require('../pay-utils');

// ─── SKU Config Tests ──────────────────────────────────────────────────────

describe('SKU Config', () => {
  it('has exactly 8 SKUs', () => {
    assert.strictEqual(Object.keys(SKU_CATALOG).length, 8);
  });

  it('all SKUs have required fields', () => {
    for (const [id, sku] of Object.entries(SKU_CATALOG)) {
      assert.ok(sku.name, `${id} missing name`);
      assert.ok(typeof sku.priceFen === 'number', `${id} missing priceFen`);
      assert.ok(sku.category, `${id} missing category`);
    }
  });

  it('single-use SKUs have correct prices', () => {
    assert.strictEqual(SKU_CATALOG.S001.priceFen, 300);
    assert.strictEqual(SKU_CATALOG.S001.coinPrice, 30);
    assert.strictEqual(SKU_CATALOG.S002.priceFen, 200);
    assert.strictEqual(SKU_CATALOG.S002.coinPrice, 20);
  });

  it('pass SKUs have correct durations', () => {
    assert.strictEqual(SKU_CATALOG.T001.durationDays, 1);
    assert.strictEqual(SKU_CATALOG.T002.durationDays, 30);
    assert.strictEqual(SKU_CATALOG.T003.durationDays, 365);
  });

  it('pass SKUs have VIP levels', () => {
    assert.strictEqual(SKU_CATALOG.T002.vipLevel, 1);
    assert.strictEqual(SKU_CATALOG.T002.vipType, 'monthly');
    assert.strictEqual(SKU_CATALOG.T003.vipLevel, 2);
    assert.strictEqual(SKU_CATALOG.T003.vipType, 'yearly');
  });

  it('coin SKUs have correct coin amounts with bonus', () => {
    assert.strictEqual(SKU_CATALOG.C001.coinAmount, 70);
    assert.strictEqual(SKU_CATALOG.C002.coinAmount, 380);
    assert.strictEqual(SKU_CATALOG.C003.coinAmount, 1300);
  });

  it('getSku returns correct SKU by ID', () => {
    const sku = getSku('S001');
    assert.strictEqual(sku.name, 'AI深度解读');
    assert.strictEqual(sku.priceFen, 300);
  });

  it('getSku returns null for unknown ID', () => {
    assert.strictEqual(getSku('INVALID'), null);
  });

  it('all prices are in fen (positive integers)', () => {
    for (const sku of Object.values(SKU_CATALOG)) {
      assert.ok(sku.priceFen > 0);
      assert.ok(Number.isInteger(sku.priceFen));
    }
  });
});

// ─── VIP Quota Tests ────────────────────────────────────────────────────────

describe('VIP Quota', () => {
  it('free tier (level 0) has limited quota', () => {
    const quota = getVipQuota(0);
    assert.strictEqual(quota.fortuneReading, 1);
    assert.strictEqual(quota.deepReading, 0);
    assert.strictEqual(quota.matchReading, 0);
  });

  it('monthly VIP (level 1) has moderate quota', () => {
    const quota = getVipQuota(1);
    assert.strictEqual(quota.fortuneReading, 3);
    assert.strictEqual(quota.deepReading, 3);
    assert.strictEqual(quota.matchReading, 2);
  });

  it('yearly VIP (level 2) has unlimited quota', () => {
    const quota = getVipQuota(2);
    assert.strictEqual(quota.fortuneReading, Infinity);
    assert.strictEqual(quota.deepReading, Infinity);
    assert.strictEqual(quota.matchReading, Infinity);
  });

  it('unknown level falls back to free tier', () => {
    const quota = getVipQuota(99);
    assert.strictEqual(quota.fortuneReading, 1);
  });
});

// ─── Constants Tests ────────────────────────────────────────────────────────

describe('Constants', () => {
  it('ORDER_STATUS has all required states', () => {
    assert.strictEqual(ORDER_STATUS.PENDING, 'pending');
    assert.strictEqual(ORDER_STATUS.PAID, 'paid');
    assert.strictEqual(ORDER_STATUS.REFUNDED, 'refunded');
    assert.strictEqual(ORDER_STATUS.FAILED, 'failed');
  });

  it('PAY_TYPE has wechat and coin', () => {
    assert.strictEqual(PAY_TYPE.WECHAT, 'wechat');
    assert.strictEqual(PAY_TYPE.COIN, 'coin');
  });

  it('COIN_TXN_TYPE has all transaction types', () => {
    assert.strictEqual(COIN_TXN_TYPE.RECHARGE, 'recharge');
    assert.strictEqual(COIN_TXN_TYPE.CONSUME, 'consume');
    assert.strictEqual(COIN_TXN_TYPE.REFUND, 'refund');
  });

  it('COLLECTION has all collection names', () => {
    assert.strictEqual(COLLECTION.ORDERS, 'orders');
    assert.strictEqual(COLLECTION.VIP_INFO, 'vip_info');
    assert.strictEqual(COLLECTION.COIN_ACCOUNTS, 'coin_accounts');
    assert.strictEqual(COLLECTION.COIN_TRANSACTIONS, 'coin_transactions');
  });
});

// ─── Pay Utils Tests ────────────────────────────────────────────────────────

describe('Pay Utils', () => {
  describe('generateOrderNo', () => {
    it('starts with TJ prefix', () => {
      const orderNo = generateOrderNo();
      assert.ok(orderNo.startsWith('TJ'));
    });

    it('contains date (YYYYMMDD)', () => {
      const orderNo = generateOrderNo();
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      assert.ok(orderNo.includes(`${y}${m}${d}`));
    });

    it('has 16 characters total (TJ + 8 date + 6 random)', () => {
      const orderNo = generateOrderNo();
      assert.strictEqual(orderNo.length, 16);
    });

    it('generates unique order numbers', () => {
      const orders = new Set();
      for (let i = 0; i < 100; i++) {
        orders.add(generateOrderNo());
      }
      assert.strictEqual(orders.size, 100);
    });
  });

  describe('getTodayStr', () => {
    it('returns YYYY-MM-DD format', () => {
      const today = getTodayStr();
      assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('addDays', () => {
    it('adds days correctly', () => {
      const date = new Date('2026-07-06');
      const result = addDays(date, 30);
      assert.strictEqual(result.getDate(), 5);
      assert.strictEqual(result.getMonth(), 7);
    });

    it('handles month boundary', () => {
      const date = new Date('2026-01-30');
      const result = addDays(date, 5);
      assert.strictEqual(result.getMonth(), 1);
      assert.strictEqual(result.getDate(), 4);
    });

    it('handles year boundary', () => {
      const date = new Date('2026-12-30');
      const result = addDays(date, 10);
      assert.strictEqual(result.getFullYear(), 2027);
      assert.strictEqual(result.getMonth(), 0);
    });
  });

  describe('success/fail helpers', () => {
    it('success returns code 0 with data', () => {
      const result = success({ foo: 'bar' });
      assert.strictEqual(result.code, 0);
      assert.deepStrictEqual(result.data, { foo: 'bar' });
    });

    it('fail returns code -1 with message', () => {
      const result = fail('something wrong');
      assert.strictEqual(result.code, -1);
      assert.strictEqual(result.message, 'something wrong');
    });

    it('fail supports custom error code', () => {
      const result = fail('no quota', -2);
      assert.strictEqual(result.code, -2);
      assert.strictEqual(result.message, 'no quota');
    });
  });
});
