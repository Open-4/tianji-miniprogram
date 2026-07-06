const assert = require('assert');

const storageData = {};
global.wx = {
  getStorageSync(key) {
    return storageData[key] !== undefined ? storageData[key] : '';
  },
  setStorageSync(key, value) {
    storageData[key] = value;
  }
};

global.getApp = function () {
  return {
    globalData: { birthInfo: null, hasBirthInfo: false }
  };
};

const store = require('../utils/store');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS: ' + name);
  } catch (e) {
    failed++;
    console.log('  FAIL: ' + name);
    console.log('    ' + e.message);
  }
}

console.log('\n=== formatRelativeTime ===');

test('returns 刚刚 for null/undefined', () => {
  assert.strictEqual(store.formatRelativeTime(null), '刚刚');
  assert.strictEqual(store.formatRelativeTime(undefined), '刚刚');
});

test('returns 刚刚 for recent timestamps (< 60s)', () => {
  assert.strictEqual(store.formatRelativeTime(Date.now() - 5000), '刚刚');
  assert.strictEqual(store.formatRelativeTime(Date.now() - 30000), '刚刚');
});

test('returns X分钟前 for timestamps within an hour', () => {
  assert.strictEqual(store.formatRelativeTime(Date.now() - 5 * 60 * 1000), '5分钟前');
  assert.strictEqual(store.formatRelativeTime(Date.now() - 30 * 60 * 1000), '30分钟前');
});

test('returns X小时前 for timestamps within a day', () => {
  assert.strictEqual(store.formatRelativeTime(Date.now() - 2 * 3600 * 1000), '2小时前');
  assert.strictEqual(store.formatRelativeTime(Date.now() - 12 * 3600 * 1000), '12小时前');
});

test('returns X天前 for timestamps within a week', () => {
  assert.strictEqual(store.formatRelativeTime(Date.now() - 3 * 24 * 3600 * 1000), '3天前');
  assert.strictEqual(store.formatRelativeTime(Date.now() - 6 * 24 * 3600 * 1000), '6天前');
});

test('returns X周前 for timestamps within 30 days', () => {
  assert.strictEqual(store.formatRelativeTime(Date.now() - 14 * 24 * 3600 * 1000), '2周前');
  assert.strictEqual(store.formatRelativeTime(Date.now() - 21 * 24 * 3600 * 1000), '3周前');
});

test('returns X月Y日 for timestamps older than 30 days', () => {
  const ts = new Date(2026, 0, 15).getTime();
  const result = store.formatRelativeTime(ts);
  assert.strictEqual(result, '1月15日');
});

console.log('\n=== refreshPostTimestamps ===');

test('updates post time fields from timestamps', () => {
  delete storageData['tianji_data'];
  const now = Date.now();
  const posts = [
    { id: 1, timestamp: now - 5000, time: '旧时间', content: 'test' },
    { id: 2, timestamp: now - 3 * 3600 * 1000, time: '旧时间', content: 'test2' }
  ];
  storageData['tianji_data'] = { posts };

  const refreshed = store.refreshPostTimestamps();
  assert.strictEqual(refreshed[0].time, '刚刚');
  assert.strictEqual(refreshed[1].time, '3小时前');
});

test('handles empty store gracefully', () => {
  delete storageData['tianji_data'];
  const result = store.refreshPostTimestamps();
  assert.deepStrictEqual(result, []);
});

console.log('\n=== getUserBirthInfo + setUserBirthInfo ===');

test('rejects invalid birth info', () => {
  delete storageData['tianji_data'];
  assert.strictEqual(store.setUserBirthInfo(null), null);
  assert.strictEqual(store.setUserBirthInfo({ year: 1800, month: 1, day: 1 }), null);
  assert.strictEqual(store.setUserBirthInfo({ year: 2026, month: 13, day: 1 }), null);
  assert.strictEqual(store.setUserBirthInfo({ year: 2026, month: 1, day: 32 }), null);
  assert.strictEqual(store.getUserBirthInfo(), null);
});

test('accepts valid birth info', () => {
  delete storageData['tianji_data'];
  const info = { year: 1990, month: 6, day: 15 };
  const result = store.setUserBirthInfo(info);
  assert.deepStrictEqual(result, info);
  assert.deepStrictEqual(store.getUserBirthInfo(), info);
});

console.log('\n=== addPost ===');

test('rejects empty post', () => {
  delete storageData['tianji_data'];
  assert.strictEqual(store.addPost(null), null);
  assert.strictEqual(store.addPost({ content: '' }), null);
  assert.strictEqual(store.addPost({ content: '   ' }), null);
});

test('adds valid post with timestamp', () => {
  delete storageData['tianji_data'];
  const before = Date.now();
  const posts = store.addPost({ author: '测试', content: '测试内容', tag: '讨论' });
  assert.ok(posts.length > 0);
  assert.ok(posts[0].timestamp >= before);
  assert.strictEqual(posts[0].time, '刚刚');
  assert.strictEqual(posts[0].content, '测试内容');
});

console.log('\n=== toggleLike ===');

test('toggles like state', () => {
  delete storageData['tianji_data'];
  const posts = store.addPost({ author: '测试', content: '点赞测试', tag: '讨论' });
  const postId = posts[0].id;
  assert.strictEqual(posts[0].liked, false);
  assert.strictEqual(posts[0].likes, 0);

  const liked = store.toggleLike(postId);
  assert.strictEqual(liked[0].liked, true);
  assert.strictEqual(liked[0].likes, 1);

  const unliked = store.toggleLike(postId);
  assert.strictEqual(unliked[0].liked, false);
  assert.strictEqual(unliked[0].likes, 0);
});

console.log('\n=== getCommunityPosts (default posts) ===');

test('returns default posts with dynamic timestamps', () => {
  delete storageData['tianji_data'];
  const posts = store.getCommunityPosts();
  assert.ok(posts.length >= 3);
  for (const post of posts) {
    assert.ok(post.timestamp > 0, 'post should have a real timestamp');
    assert.ok(typeof post.time === 'string' && post.time.length > 0);
  }
});

console.log('\n---');
console.log('Results: ' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
