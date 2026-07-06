const { describe, it } = require('node:test');
const assert = require('node:assert');

// Mock wx global for store module
global.wx = {
  getStorageSync: function () { return {}; },
  setStorageSync: function () {},
  removeStorageSync: function () {}
};

global.getApp = function () {
  return {
    globalData: {
      birthInfo: null,
      hasBirthInfo: false
    }
  };
};

const store = require('../store');

describe('validateBirthInfo', function () {
  it('should accept valid birth info', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: 5, day: 15 }), true);
  });

  it('should reject null/undefined', function () {
    assert.strictEqual(store.validateBirthInfo(null), false);
    assert.strictEqual(store.validateBirthInfo(undefined), false);
  });

  it('should reject non-object', function () {
    assert.strictEqual(store.validateBirthInfo('1990/5/15'), false);
    assert.strictEqual(store.validateBirthInfo(123), false);
  });

  it('should reject year out of range', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1899, month: 1, day: 1 }), false);
    assert.strictEqual(store.validateBirthInfo({ year: 2101, month: 1, day: 1 }), false);
  });

  it('should reject month out of range', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: 0, day: 1 }), false);
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: 13, day: 1 }), false);
  });

  it('should reject day out of range', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: 1, day: 0 }), false);
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: 1, day: 32 }), false);
  });

  it('should reject non-integer values', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1990.5, month: 5, day: 15 }), false);
    assert.strictEqual(store.validateBirthInfo({ year: 1990, month: '5', day: 15 }), false);
  });

  it('should accept boundary values', function () {
    assert.strictEqual(store.validateBirthInfo({ year: 1900, month: 1, day: 1 }), true);
    assert.strictEqual(store.validateBirthInfo({ year: 2100, month: 12, day: 31 }), true);
  });
});

describe('formatRelativeTime', function () {
  it('should return 刚刚 for null/undefined', function () {
    assert.strictEqual(store.formatRelativeTime(null), '刚刚');
    assert.strictEqual(store.formatRelativeTime(undefined), '刚刚');
  });

  it('should return 刚刚 for recent timestamps', function () {
    var now = Date.now();
    assert.strictEqual(store.formatRelativeTime(now - 5000), '刚刚');
    assert.strictEqual(store.formatRelativeTime(now - 30000), '刚刚');
  });

  it('should return minutes for < 1 hour', function () {
    var now = Date.now();
    assert.strictEqual(store.formatRelativeTime(now - 5 * 60 * 1000), '5分钟前');
    assert.strictEqual(store.formatRelativeTime(now - 30 * 60 * 1000), '30分钟前');
  });

  it('should return hours for < 1 day', function () {
    var now = Date.now();
    assert.strictEqual(store.formatRelativeTime(now - 2 * 3600 * 1000), '2小时前');
    assert.strictEqual(store.formatRelativeTime(now - 12 * 3600 * 1000), '12小时前');
  });

  it('should return days for < 7 days', function () {
    var now = Date.now();
    assert.strictEqual(store.formatRelativeTime(now - 3 * 24 * 3600 * 1000), '3天前');
    assert.strictEqual(store.formatRelativeTime(now - 6 * 24 * 3600 * 1000), '6天前');
  });

  it('should return weeks for < 30 days', function () {
    var now = Date.now();
    assert.strictEqual(store.formatRelativeTime(now - 10 * 24 * 3600 * 1000), '1周前');
    assert.strictEqual(store.formatRelativeTime(now - 20 * 24 * 3600 * 1000), '2周前');
  });
});

describe('refreshPostTimestamps', function () {
  it('should convert numeric timestamps to relative strings', function () {
    var now = Date.now();
    var posts = [
      { id: 1, time: '刚刚', timestamp: now - 5000 },
      { id: 2, time: '5小时前', timestamp: now - 5 * 3600 * 1000 }
    ];
    var result = store.refreshPostTimestamps(posts);
    assert.strictEqual(result[0].time, '刚刚');
    assert.strictEqual(result[1].time, '5小时前');
  });

  it('should handle non-array input', function () {
    assert.strictEqual(store.refreshPostTimestamps(null), null);
    assert.strictEqual(store.refreshPostTimestamps(undefined), undefined);
  });

  it('should keep string timestamps unchanged', function () {
    var posts = [{ id: 1, time: '昨天' }];
    var result = store.refreshPostTimestamps(posts);
    assert.strictEqual(result[0].time, '昨天');
  });
});
