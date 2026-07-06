const STORAGE_KEY = 'tianji_data';
const MAX_HISTORY = 50;
const MAX_POSTS = 100;

function getStore() {
  try {
    const data = wx.getStorageSync(STORAGE_KEY);
    if (data && typeof data === 'object') return data;
    return {};
  } catch (e) {
    console.error('getStore error:', e);
    return {};
  }
}

function setStore(data) {
  try {
    if (!data || typeof data !== 'object') return false;
    wx.setStorageSync(STORAGE_KEY, data);
    return true;
  } catch (e) {
    console.error('setStore error:', e);
    return false;
  }
}

function getUserBirthInfo() {
  const store = getStore();
  const info = store.birthInfo || null;
  if (info && validateBirthInfo(info)) return info;
  return null;
}

function validateBirthInfo(info) {
  if (!info || typeof info !== 'object') return false;
  const { year, month, day } = info;
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  return true;
}

function setUserBirthInfo(info) {
  if (!validateBirthInfo(info)) {
    console.error('Invalid birthInfo rejected');
    return null;
  }
  const store = getStore();
  store.birthInfo = info;
  setStore(store);
  const app = getApp();
  app.globalData.birthInfo = info;
  app.globalData.hasBirthInfo = true;
  return info;
}

function getHistory() {
  const store = getStore();
  return Array.isArray(store.history) ? store.history : [];
}

function addHistory(record) {
  if (!record || typeof record !== 'object') return;
  const store = getStore();
  const history = Array.isArray(store.history) ? store.history : [];
  history.unshift({
    ...record,
    id: Date.now(),
    time: formatRelativeTime(Date.now())
  });
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  store.history = history;
  setStore(store);
}

function getCommunityPosts() {
  const store = getStore();
  return Array.isArray(store.posts) && store.posts.length > 0
    ? store.posts
    : getDefaultPosts();
}

function addPost(post) {
  if (!post || !post.content || !post.content.trim()) return null;
  const store = getStore();
  const posts = Array.isArray(store.posts) ? store.posts : getDefaultPosts();
  const newPost = {
    ...post,
    id: Date.now(),
    timestamp: Date.now(),
    time: '刚刚',
    likes: 0,
    liked: false,
    comments: Array.isArray(post.comments) ? post.comments : []
  };
  posts.unshift(newPost);
  if (posts.length > MAX_POSTS) posts.length = MAX_POSTS;
  store.posts = posts;
  setStore(store);
  return posts;
}

function toggleLike(postId) {
  const store = getStore();
  const posts = Array.isArray(store.posts) ? store.posts : getDefaultPosts();
  const post = posts.find(p => p.id === postId);
  if (post) {
    post.liked = !post.liked;
    post.likes = Math.max(0, (post.likes || 0) + (post.liked ? 1 : -1));
  }
  store.posts = posts;
  setStore(store);
  return posts;
}

function formatRelativeTime(timestamp) {
  if (!timestamp) return '刚刚';
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '刚刚';
  if (minutes < 60) return minutes + '分钟前';
  if (hours < 24) return hours + '小时前';
  if (days < 7) return days + '天前';
  if (days < 30) return Math.floor(days / 7) + '周前';

  const date = new Date(timestamp);
  return (date.getMonth() + 1) + '月' + date.getDate() + '日';
}

function refreshPostTimestamps() {
  const store = getStore();
  const posts = Array.isArray(store.posts) ? store.posts : [];
  for (const post of posts) {
    if (post.timestamp) {
      post.time = formatRelativeTime(post.timestamp);
    }
  }
  store.posts = posts;
  setStore(store);
  return posts;
}

function getDefaultPosts() {
  const now = Date.now();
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
      time: '1天前',
      likes: 156,
      liked: false,
      comments: []
    }
  ];
}

function getUserProfile() {
  const store = getStore();
  if (store.profile && typeof store.profile === 'object' && store.profile.nickname) {
    return store.profile;
  }
  return {
    nickname: '天机用户',
    avatar: '',
    vipLevel: 0,
    totalReadings: 0
  };
}

function updateUserProfile(updates) {
  if (!updates || typeof updates !== 'object') return getUserProfile();
  const store = getStore();
  const profile = getUserProfile();
  Object.assign(profile, updates);
  store.profile = profile;
  setStore(store);
  return profile;
}

module.exports = {
  getUserBirthInfo,
  setUserBirthInfo,
  getHistory,
  addHistory,
  getCommunityPosts,
  addPost,
  toggleLike,
  getUserProfile,
  updateUserProfile,
  formatRelativeTime,
  refreshPostTimestamps
};
