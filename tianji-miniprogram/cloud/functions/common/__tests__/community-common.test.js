/**
 * Tests for community-related common modules
 * Tests: constants.js, utils.js, content-security.js (pure logic)
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

const {
  ORDER_STATUS, PAY_TYPE, COIN_TXN_TYPE,
  POST_STATUS, COMMENT_STATUS, REPORT_STATUS, CONTENT_MOD_STATUS,
  POST_TAG, VALID_TAGS, SUBSCRIPTION_TYPE, COLLECTION
} = require('../constants');

const { success, fail, generateOrderNo, getTodayStr, addDays } = require('../utils');
const { shouldBlock, shouldReview } = require('../content-security');

// ─── Constants Tests ──────────────────────────────────────────────────────

describe('Constants — Existing', () => {
  it('ORDER_STATUS has all states', () => {
    assert.strictEqual(ORDER_STATUS.PENDING, 'pending');
    assert.strictEqual(ORDER_STATUS.PAID, 'paid');
    assert.strictEqual(ORDER_STATUS.REFUNDED, 'refunded');
    assert.strictEqual(ORDER_STATUS.FAILED, 'failed');
  });

  it('PAY_TYPE has wechat and coin', () => {
    assert.strictEqual(PAY_TYPE.WECHAT, 'wechat');
    assert.strictEqual(PAY_TYPE.COIN, 'coin');
  });

  it('COIN_TXN_TYPE has all types', () => {
    assert.strictEqual(COIN_TXN_TYPE.RECHARGE, 'recharge');
    assert.strictEqual(COIN_TXN_TYPE.CONSUME, 'consume');
    assert.strictEqual(COIN_TXN_TYPE.REFUND, 'refund');
  });
});

describe('Constants — New Community', () => {
  it('POST_STATUS has active/hidden/deleted', () => {
    assert.strictEqual(POST_STATUS.ACTIVE, 'active');
    assert.strictEqual(POST_STATUS.HIDDEN, 'hidden');
    assert.strictEqual(POST_STATUS.DELETED, 'deleted');
  });

  it('COMMENT_STATUS has active/deleted', () => {
    assert.strictEqual(COMMENT_STATUS.ACTIVE, 'active');
    assert.strictEqual(COMMENT_STATUS.DELETED, 'deleted');
  });

  it('REPORT_STATUS has pending/resolved/dismissed', () => {
    assert.strictEqual(REPORT_STATUS.PENDING, 'pending');
    assert.strictEqual(REPORT_STATUS.RESOLVED, 'resolved');
    assert.strictEqual(REPORT_STATUS.DISMISSED, 'dismissed');
  });

  it('CONTENT_MOD_STATUS has pending/approved/rejected', () => {
    assert.strictEqual(CONTENT_MOD_STATUS.PENDING, 'pending');
    assert.strictEqual(CONTENT_MOD_STATUS.APPROVED, 'approved');
    assert.strictEqual(CONTENT_MOD_STATUS.REJECTED, 'rejected');
  });

  it('VALID_TAGS has 5 tags', () => {
    assert.strictEqual(VALID_TAGS.length, 5);
    assert.ok(VALID_TAGS.includes('讨论'));
    assert.ok(VALID_TAGS.includes('还愿'));
    assert.ok(VALID_TAGS.includes('分享'));
    assert.ok(VALID_TAGS.includes('打卡'));
    assert.ok(VALID_TAGS.includes('运势反馈'));
  });

  it('SUBSCRIPTION_TYPE has 3 types', () => {
    assert.strictEqual(SUBSCRIPTION_TYPE.DAILY_FORTUNE, 'dailyFortune');
    assert.strictEqual(SUBSCRIPTION_TYPE.READING_COMPLETE, 'readingComplete');
    assert.strictEqual(SUBSCRIPTION_TYPE.VIP_EXPIRY, 'vipExpiry');
  });
});

describe('Constants — COLLECTION', () => {
  it('has all existing collections', () => {
    assert.strictEqual(COLLECTION.ORDERS, 'orders');
    assert.strictEqual(COLLECTION.VIP_INFO, 'vip_info');
    assert.strictEqual(COLLECTION.COIN_ACCOUNTS, 'coin_accounts');
    assert.strictEqual(COLLECTION.COIN_TRANSACTIONS, 'coin_transactions');
    assert.strictEqual(COLLECTION.REFUND_RECORDS, 'refund_records');
  });

  it('has new community collections', () => {
    assert.strictEqual(COLLECTION.POSTS, 'posts');
    assert.strictEqual(COLLECTION.COMMENTS, 'comments');
    assert.strictEqual(COLLECTION.REPORTS, 'reports');
    assert.strictEqual(COLLECTION.MATCH_RECORDS, 'match_records');
    assert.strictEqual(COLLECTION.SUBSCRIPTIONS, 'subscriptions');
  });

  it('has user-related collections', () => {
    assert.strictEqual(COLLECTION.USERS, 'users');
    assert.strictEqual(COLLECTION.BAZI_PROFILES, 'bazi_profiles');
  });
});

// ─── Utils Tests ──────────────────────────────────────────────────────────

describe('Utils — success/fail', () => {
  it('success returns code 0 with data', () => {
    const r = success({ foo: 'bar' });
    assert.strictEqual(r.code, 0);
    assert.deepStrictEqual(r.data, { foo: 'bar' });
  });

  it('success with null data', () => {
    const r = success(null);
    assert.strictEqual(r.code, 0);
    assert.strictEqual(r.data, null);
  });

  it('fail returns code -1 with message', () => {
    const r = fail('error');
    assert.strictEqual(r.code, -1);
    assert.strictEqual(r.message, 'error');
  });

  it('fail with custom code', () => {
    const r = fail('forbidden', -403);
    assert.strictEqual(r.code, -403);
    assert.strictEqual(r.message, 'forbidden');
  });
});

describe('Utils — generateOrderNo', () => {
  it('starts with TJ', () => {
    assert.ok(generateOrderNo().startsWith('TJ'));
  });

  it('has 16 characters', () => {
    assert.strictEqual(generateOrderNo().length, 16);
  });

  it('contains today date', () => {
    const no = generateOrderNo();
    const now = new Date();
    const y = now.getFullYear();
    assert.ok(no.includes(String(y)));
  });

  it('generates unique values', () => {
    const set = new Set();
    for (let i = 0; i < 100; i++) set.add(generateOrderNo());
    assert.strictEqual(set.size, 100);
  });
});

describe('Utils — getTodayStr', () => {
  it('returns YYYY-MM-DD format', () => {
    assert.match(getTodayStr(), /^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('Utils — addDays', () => {
  it('adds days correctly', () => {
    const d = new Date('2026-07-01');
    const r = addDays(d, 10);
    assert.strictEqual(r.getDate(), 11);
  });

  it('handles month boundary', () => {
    const d = new Date('2026-01-30');
    const r = addDays(d, 5);
    assert.strictEqual(r.getMonth(), 1);
    assert.strictEqual(r.getDate(), 4);
  });
});

// ─── Content Security Pure Logic Tests ────────────────────────────────────

describe('Content Security — shouldBlock', () => {
  it('blocks risky suggestion', () => {
    assert.strictEqual(shouldBlock({ suggestion: 'risky' }), true);
  });

  it('blocks block suggestion', () => {
    assert.strictEqual(shouldBlock({ suggestion: 'block' }), true);
  });

  it('does not block pass', () => {
    assert.strictEqual(shouldBlock({ suggestion: 'pass' }), false);
  });

  it('does not block review', () => {
    assert.strictEqual(shouldBlock({ suggestion: 'review' }), false);
  });

  it('does not block null', () => {
    assert.strictEqual(shouldBlock(null), false);
  });

  it('does not block undefined', () => {
    assert.strictEqual(shouldBlock(undefined), false);
  });
});

describe('Content Security — shouldReview', () => {
  it('flags review suggestion', () => {
    assert.strictEqual(shouldReview({ suggestion: 'review' }), true);
  });

  it('flags risky suggestion', () => {
    assert.strictEqual(shouldReview({ suggestion: 'risky' }), true);
  });

  it('does not flag pass', () => {
    assert.strictEqual(shouldReview({ suggestion: 'pass' }), false);
  });

  it('does not flag null', () => {
    assert.strictEqual(shouldReview(null), false);
  });
});
