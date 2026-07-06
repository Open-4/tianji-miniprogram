const store = require('../../utils/store');

Page({
  data: {
    posts: [],
    showPostModal: false,
    newPostContent: '',
    currentTab: 'feed'
  },

  onLoad() {
    this.loadPosts();
  },

  onShow() {
    this.loadPosts();
  },

  loadPosts() {
    const posts = store.getCommunityPosts();
    this.setData({ posts });
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab });
  },

  showPostInput() {
    this.setData({ showPostModal: true });
  },

  hidePostModal() {
    this.setData({ showPostModal: false, newPostContent: '' });
  },

  onPostInput(e) {
    this.setData({ newPostContent: e.detail.value });
  },

  submitPost() {
    const content = this.data.newPostContent.trim();
    if (!content) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }

    const profile = store.getUserProfile();
    const posts = store.addPost({
      author: profile.nickname || '天机用户',
      avatar: '',
      content: content,
      tag: '讨论'
    });

    this.setData({ posts, showPostModal: false, newPostContent: '' });
    wx.showToast({ title: '发布成功', icon: 'success' });
  },

  toggleLike(e) {
    const postId = e.currentTarget.dataset.id;
    const posts = store.toggleLike(postId);
    this.setData({ posts });
  },

  onShareAppMessage() {
    return {
      title: '天机社区 - 和万千易学爱好者交流',
      path: '/pages/community/community'
    };
  }
});
