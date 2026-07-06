const STORAGE_KEY = 'tianji_data';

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

function getUserBirthInfo() {
  const store = getStore();
  return store.birthInfo || null;
}

function setUserBirthInfo(info) {
  const store = getStore();
  store.birthInfo = info;
  setStore(store);
  const app = getApp();
  app.globalData.birthInfo = info;
  app.globalData.hasBirthInfo = true;
}

function getHistory() {
  const store = getStore();
  return store.history || [];
}

function addHistory(record) {
  const store = getStore();
  const history = store.history || [];
  history.unshift({
    ...record,
    id: Date.now(),
    time: new Date().toLocaleString()
  });
  if (history.length > 50) history.pop();
  store.history = history;
  setStore(store);
}

function getCommunityPosts() {
  const store = getStore();
  return store.posts || getDefaultPosts();
}

function addPost(post) {
  const store = getStore();
  const posts = store.posts || getDefaultPosts();
  posts.unshift({
    ...post,
    id: Date.now(),
    time: '刚刚',
    likes: 0,
    liked: false,
    comments: []
  });
  store.posts = posts;
  setStore(store);
  return posts;
}

function toggleLike(postId) {
  const store = getStore();
  const posts = store.posts || getDefaultPosts();
  const post = posts.find(p => p.id === postId);
  if (post) {
    post.liked = !post.liked;
    post.likes += post.liked ? 1 : -1;
  }
  store.posts = posts;
  setStore(store);
  return posts;
}

function getDefaultPosts() {
  return [
    {
      id: 1,
      author: '星辰大海',
      avatar: '',
      content: '今天算了一下八字，说我今年事业运超旺！已经拿到offer了，来还愿！',
      tag: '还愿',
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
      time: '昨天',
      likes: 156,
      liked: false,
      comments: []
    }
  ];
}

function getUserProfile() {
  const store = getStore();
  return store.profile || {
    nickname: '天机用户',
    avatar: '',
    vipLevel: 0,
    totalReadings: 0
  };
}

function updateUserProfile(updates) {
  const store = getStore();
  const profile = store.profile || getUserProfile();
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
  updateUserProfile
};
