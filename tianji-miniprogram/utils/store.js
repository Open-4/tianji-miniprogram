var STORAGE_KEY = 'tianji_data';
var MAX_HISTORY = 50;
var MAX_POSTS = 100;

function getStore() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || {};
  } catch (e) {
    return {};
  }
}

function setStore(data) {
  try {
    wx.setStorageSync(STORAGE_KEY, data);
  } catch (e) {
    console.error('存储失败', e);
  }
}

function validateBirthInfo(info) {
  if (!info || typeof info !== 'object') return false;
  var year = info.year;
  var month = info.month;
  var day = info.day;
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  return true;
}

function formatRelativeTime(timestamp) {
  if (!timestamp) return '刚刚';
  var now = Date.now();
  var diff = now - timestamp;
  var seconds = Math.floor(diff / 1000);
  var minutes = Math.floor(seconds / 60);
  var hours = Math.floor(minutes / 60);
  var days = Math.floor(hours / 24);
  if (seconds < 60) return '刚刚';
  if (minutes < 60) return minutes + '分钟前';
  if (hours < 24) return hours + '小时前';
  if (days < 7) return days + '天前';
  if (days < 30) return Math.floor(days / 7) + '周前';
  var date = new Date(timestamp);
  return (date.getMonth() + 1) + '月' + date.getDate() + '日';
}

function refreshPostTimestamps(posts) {
  if (!Array.isArray(posts)) return posts;
  return posts.map(function (p) {
    if (typeof p.timestamp === 'number') {
      return Object.assign({}, p, { time: formatRelativeTime(p.timestamp) });
    }
    return p;
  });
}

function getUserBirthInfo() {
  var store = getStore();
  var info = store.birthInfo || null;
  if (info && !validateBirthInfo(info)) return null;
  return info;
}

function setUserBirthInfo(info) {
  if (!validateBirthInfo(info)) return false;
  var store = getStore();
  store.birthInfo = info;
  setStore(store);
  var app = getApp();
  app.globalData.birthInfo = info;
  app.globalData.hasBirthInfo = true;
  return true;
}

function getHistory() {
  var store = getStore();
  return store.history || [];
}

function addHistory(record) {
  if (!record || typeof record !== 'object') return;
  var store = getStore();
  var history = store.history || [];
  history.unshift(Object.assign({}, record, {
    id: Date.now(),
    timestamp: Date.now(),
    time: new Date().toLocaleString()
  }));
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  store.history = history;
  setStore(store);
}

function getCommunityPosts() {
  var store = getStore();
  var posts = store.posts || getDefaultPosts();
  return refreshPostTimestamps(posts);
}

function addPost(post) {
  if (!post || !post.content) return getCommunityPosts();
  var store = getStore();
  var posts = store.posts || getDefaultPosts();
  posts.unshift(Object.assign({}, post, {
    id: Date.now(),
    timestamp: Date.now(),
    time: '刚刚',
    likes: 0,
    liked: false,
    comments: []
  }));
  if (posts.length > MAX_POSTS) posts.length = MAX_POSTS;
  store.posts = posts;
  setStore(store);
  return refreshPostTimestamps(posts);
}

function toggleLike(postId) {
  if (!postId) return getCommunityPosts();
  var store = getStore();
  var posts = store.posts || getDefaultPosts();
  var post = posts.find(function (p) { return p.id === postId; });
  if (post) {
    post.liked = !post.liked;
    post.likes += post.liked ? 1 : -1;
    if (post.likes < 0) post.likes = 0;
  }
  store.posts = posts;
  setStore(store);
  return refreshPostTimestamps(posts);
}

function getDefaultPosts() {
  var now = Date.now();
  return [
    {
      id: 1,
      author: '星辰大海',
      avatar: '',
      content: '今天算了一下八字，说我今年事业运超旺！已经拿到offer了，来还愿！',
      tag: '还愿',
      timestamp: now - 2 * 3600 * 1000,
      time: '2小时前',
      likes: 42,
      liked: false,
      comments: [
        { author: '幸运星', content: '恭喜恭喜！接好运！' },
        { author: '小白', content: '请问是在这里算的吗？' }
      ]
    },
    {
      id: 2,
      author: '易学爱好者',
      avatar: '',
      content: '分享一下五行缺水的调理方法：多穿黑色蓝色衣服，佩戴水晶，家中北方摆放鱼缸。亲测有效！',
      tag: '分享',
      timestamp: now - 5 * 3600 * 1000,
      time: '5小时前',
      likes: 88,
      liked: false,
      comments: [
        { author: '小鱼儿', content: '正好缺水，谢谢分享！' }
      ]
    },
    {
      id: 3,
      author: '月光宝盒',
      avatar: '',
      content: '天蝎座本月运势真的准！上周说会有贵人相助，今天就遇到了大机会。',
      tag: '运势反馈',
      timestamp: now - 24 * 3600 * 1000,
      time: '昨天',
      likes: 156,
      liked: false,
      comments: []
    }
  ];
}

function getUserProfile() {
  var store = getStore();
  return store.profile || {
    nickname: '天机用户',
    avatar: '',
    vipLevel: 0,
    totalReadings: 0
  };
}

function updateUserProfile(updates) {
  if (!updates || typeof updates !== 'object') return getUserProfile();
  var store = getStore();
  var profile = store.profile || getUserProfile();
  Object.assign(profile, updates);
  store.profile = profile;
  setStore(store);
  return profile;
}

module.exports = {
  getUserBirthInfo: getUserBirthInfo,
  setUserBirthInfo: setUserBirthInfo,
  getHistory: getHistory,
  addHistory: addHistory,
  getCommunityPosts: getCommunityPosts,
  addPost: addPost,
  toggleLike: toggleLike,
  getUserProfile: getUserProfile,
  updateUserProfile: updateUserProfile,
  formatRelativeTime: formatRelativeTime,
  refreshPostTimestamps: refreshPostTimestamps,
  validateBirthInfo: validateBirthInfo
};
