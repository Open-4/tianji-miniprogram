/**
 * DB-Dependent Tests for LLM Integration Modules
 * Injects wx-server-sdk mock into require cache, clears target module caches,
 * then loads fresh instances that use the mock.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

// ============================================================
// Mock State
// ============================================================

let mockWhereResult = { data: [] };
let mockAddCalled = false;
let mockUpdateCalled = false;
let mockRemoveCalled = false;
let mockAddData = null;
let mockUpdateData = null;
let mockMsgSecCheckResult = { result: { suggest: 'pass' } };
let mockMsgSecCheckShouldThrow = false;

const mockCollection = {
  where(query) {
    return {
      async get() { return mockWhereResult; },
      async remove() { mockRemoveCalled = true; return { stats: { removed: 1 } }; }
    };
  },
  doc(id) {
    return {
      async update(opts) { mockUpdateCalled = true; mockUpdateData = opts.data; },
      async remove() { mockRemoveCalled = true; }
    };
  },
  async add(opts) { mockAddCalled = true; mockAddData = opts.data; }
};

const mockDbCommand = {
  lt(val) { return { $lt: val }; },
  inc(val) { return { $inc: val }; }
};

const mockCloud = {
  init() {},
  DYNAMIC_CURRENT_ENV: 'test-env',
  database() {
    return {
      collection(name) { return mockCollection; },
      command: mockDbCommand,
      serverDate() { return new Date(); }
    };
  },
  getWXContext() { return { OPENID: 'test-openid-123' }; },
  openapi: {
    security: {
      async msgSecCheck(opts) {
        if (mockMsgSecCheckShouldThrow) {
          throw new Error('msgSecCheck API error');
        }
        return mockMsgSecCheckResult;
      }
    }
  }
};

// ============================================================
// Inject mock and clear target module caches
// ============================================================

// Resolve the stub wx-server-sdk path
const wxSdkPath = require.resolve('wx-server-sdk');

// Replace it in require cache with our mock
require.cache[wxSdkPath] = {
  id: wxSdkPath,
  filename: wxSdkPath,
  loaded: true,
  exports: mockCloud
};

// Clear cached target modules so they reload with the mock
const modulesToClear = [
  '../common/cache',
  '../common/rate-limiter',
  '../common/content-safety',
  '../common/llm-provider',
  '../common/prompts/daily-fortune',
  '../common/prompts/bazi-analysis',
  '../common/prompts/qa-reading',
  '../ai-reading/index',
  '../ai-reading/stream'
];

for (const mod of modulesToClear) {
  try {
    const resolved = require.resolve(mod);
    delete require.cache[resolved];
  } catch (e) {
    // Module not yet cached, skip
  }
}

// Now require the modules fresh — they'll get our mock cloud
const { getCache, setCache, deleteCache, cleanupExpiredCache } = require('../common/cache');
const { checkQuota, consumeQuota, getUserUsageStats, cleanupOldQuotas } = require('../common/rate-limiter');
const { checkInputSafety, checkOutputSafety } = require('../common/content-safety');

// ============================================================
// Helper
// ============================================================

function resetMock() {
  mockWhereResult = { data: [] };
  mockAddCalled = false;
  mockUpdateCalled = false;
  mockRemoveCalled = false;
  mockAddData = null;
  mockUpdateData = null;
  mockMsgSecCheckResult = { result: { suggest: 'pass' } };
  mockMsgSecCheckShouldThrow = false;
}

// ============================================================
// 1. Cache Tests (DB-dependent)
// ============================================================

describe('getCache', () => {
  it('returns null when no entry found', async () => {
    resetMock();
    const result = await getCache('nonexistent');
    assert.equal(result, null);
  });

  it('returns value when entry exists and not expired', async () => {
    resetMock();
    mockWhereResult = {
      data: [{ _id: 'd1', key: 'k1', value: { x: 1 }, expireAt: Date.now() + 999999 }]
    };
    const result = await getCache('k1');
    assert.deepEqual(result, { x: 1 });
  });

  it('returns null and removes expired entry', async () => {
    resetMock();
    mockWhereResult = {
      data: [{ _id: 'd1', key: 'k1', value: { x: 1 }, expireAt: Date.now() - 1000 }]
    };
    const result = await getCache('k1');
    assert.equal(result, null);
    assert.ok(mockRemoveCalled);
  });

  it('returns null on DB error', async () => {
    resetMock();
    const orig = mockCollection.where;
    mockCollection.where = () => { throw new Error('fail'); };
    const result = await getCache('err');
    assert.equal(result, null);
    mockCollection.where = orig;
  });
});

describe('setCache', () => {
  it('adds new entry when key missing', async () => {
    resetMock();
    await setCache('new', { v: 1 }, 3600000);
    assert.ok(mockAddCalled);
    assert.equal(mockAddData.key, 'new');
    assert.ok(mockAddData.expireAt > Date.now());
  });

  it('updates existing entry', async () => {
    resetMock();
    mockWhereResult = { data: [{ _id: 'existing' }] };
    await setCache('existing', { v: 2 }, 3600000);
    assert.ok(mockUpdateCalled);
    assert.deepEqual(mockUpdateData.value, { v: 2 });
  });
});

describe('deleteCache', () => {
  it('calls remove', async () => {
    resetMock();
    await deleteCache('del-key');
    assert.ok(mockRemoveCalled);
  });
});

describe('cleanupExpiredCache', () => {
  it('returns count of removed entries', async () => {
    resetMock();
    mockWhereResult = { data: [{ _id: 'a' }, { _id: 'b' }] };
    const count = await cleanupExpiredCache();
    assert.equal(count, 2);
  });

  it('returns 0 when nothing expired', async () => {
    resetMock();
    const count = await cleanupExpiredCache();
    assert.equal(count, 0);
  });
});

// ============================================================
// 2. Rate Limiter Tests (DB-dependent)
// ============================================================

describe('checkQuota', () => {
  it('full quota when no record', async () => {
    resetMock();
    const r = await checkQuota('u1');
    assert.equal(r.allowed, true);
    assert.equal(r.remaining, 3);
    assert.equal(r.used, 0);
  });

  it('partial quota', async () => {
    resetMock();
    mockWhereResult = { data: [{ usedCount: 1 }] };
    const r = await checkQuota('u1');
    assert.equal(r.allowed, true);
    assert.equal(r.remaining, 2);
    assert.equal(r.used, 1);
  });

  it('denied when exhausted', async () => {
    resetMock();
    mockWhereResult = { data: [{ usedCount: 3 }] };
    const r = await checkQuota('u1');
    assert.equal(r.allowed, false);
    assert.equal(r.remaining, 0);
  });

  it('fail-open on DB error', async () => {
    resetMock();
    const orig = mockCollection.where;
    mockCollection.where = () => { throw new Error('fail'); };
    const r = await checkQuota('u1');
    assert.equal(r.allowed, true);
    mockCollection.where = orig;
  });
});

describe('consumeQuota', () => {
  it('creates new record when none exists', async () => {
    resetMock();
    const r = await consumeQuota('u1');
    assert.equal(r, true);
    assert.ok(mockAddCalled);
    assert.equal(mockAddData.usedCount, 1);
  });

  it('increments existing record', async () => {
    resetMock();
    mockWhereResult = { data: [{ _id: 'q1' }] };
    const r = await consumeQuota('u1');
    assert.equal(r, true);
    assert.ok(mockUpdateCalled);
  });

  it('returns false on error', async () => {
    resetMock();
    const orig = mockCollection.where;
    mockCollection.where = () => { throw new Error('fail'); };
    const r = await consumeQuota('u1');
    assert.equal(r, false);
    mockCollection.where = orig;
  });
});

describe('getUserUsageStats', () => {
  it('zero usage when no record', async () => {
    resetMock();
    const s = await getUserUsageStats('u1');
    assert.equal(s.usedToday, 0);
    assert.equal(s.remainingToday, 3);
  });

  it('actual usage from record', async () => {
    resetMock();
    mockWhereResult = { data: [{ usedCount: 2 }] };
    const s = await getUserUsageStats('u1');
    assert.equal(s.usedToday, 2);
    assert.equal(s.remainingToday, 1);
  });
});

// ============================================================
// 3. Content Safety (DB-dependent — msgSecCheck)
// ============================================================

describe('checkInputSafety', () => {
  it('passes safe text', async () => {
    resetMock();
    const r = await checkInputSafety('今天运势如何');
    assert.equal(r.safe, true);
  });

  it('rejects unsafe text', async () => {
    resetMock();
    mockMsgSecCheckResult = { result: { suggest: 'reject' } };
    const r = await checkInputSafety('敏感内容');
    assert.equal(r.safe, false);
    assert.ok(r.reason);
  });

  it('passes empty/null text', async () => {
    resetMock();
    assert.equal((await checkInputSafety('')).safe, true);
    assert.equal((await checkInputSafety(null)).safe, true);
  });

  it('fail-open on API error', async () => {
    resetMock();
    mockMsgSecCheckShouldThrow = true;
    const r = await checkInputSafety('text');
    assert.equal(r.safe, true);
  });
});

describe('checkOutputSafety', () => {
  it('replaces sensitive words', async () => {
    resetMock();
    const r = await checkOutputSafety('你命中注定会发财');
    assert.equal(r.safe, true);
    assert.ok(!r.filteredText.includes('命中注定'));
    assert.ok(r.filteredText.includes('有可能'));
  });

  it('replaces multiple sensitive words', async () => {
    resetMock();
    const r = await checkOutputSafety('必然离婚，因果报应');
    assert.ok(!r.filteredText.includes('必然'));
    assert.ok(!r.filteredText.includes('离婚'));
    assert.ok(!r.filteredText.includes('因果报应'));
  });

  it('rejects when msgSecCheck fails after replacement', async () => {
    resetMock();
    mockMsgSecCheckResult = { result: { suggest: 'reject' } };
    const r = await checkOutputSafety('some text');
    assert.equal(r.safe, false);
  });

  it('passes empty text', async () => {
    resetMock();
    const r = await checkOutputSafety('');
    assert.equal(r.safe, true);
  });

  it('fail-open on API error', async () => {
    resetMock();
    mockMsgSecCheckShouldThrow = true;
    const r = await checkOutputSafety('text');
    assert.equal(r.safe, true);
  });
});
