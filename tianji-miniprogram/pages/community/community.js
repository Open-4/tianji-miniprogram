const store = require('../../utils/store');
const baziUtil = require('../../utils/bazi');

Page({
  data: {
    posts: [],
    showPostModal: false,
    newPostContent: '',
    currentTab: 'feed',
    matchPerson1: { year: '', month: '', day: '' },
    matchPerson2: { year: '', month: '', day: '' },
    matchResult: null,
    matchLoading: false
  },

  onLoad() {
    this.loadPosts();
  },

  onShow() {
    this.loadPosts();
  },

  onPullDownRefresh() {
    store.refreshPostTimestamps();
    this.loadPosts();
    wx.stopPullDownRefresh();
  },

  loadPosts() {
    const posts = store.getCommunityPosts();
    this.setData({ posts });
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab, matchResult: null });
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
    if (content.length > 500) {
      wx.showToast({ title: '内容不能超过500字', icon: 'none' });
      return;
    }

    const profile = store.getUserProfile();
    const posts = store.addPost({
      author: profile.nickname || '天机用户',
      avatar: '',
      content: content,
      tag: '讨论'
    });

    if (!posts) {
      wx.showToast({ title: '发布失败', icon: 'none' });
      return;
    }

    this.setData({ posts, showPostModal: false, newPostContent: '' });
    wx.showToast({ title: '发布成功', icon: 'success' });
  },

  toggleLike(e) {
    const postId = e.currentTarget.dataset.id;
    const posts = store.toggleLike(postId);
    this.setData({ posts });
  },

  onMatchInput1(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ['matchPerson1.' + field]: e.detail.value });
  },

  onMatchInput2(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ['matchPerson2.' + field]: e.detail.value });
  },

  doMatch() {
    const p1 = this.data.matchPerson1;
    const p2 = this.data.matchPerson2;
    const y1 = parseInt(p1.year), m1 = parseInt(p1.month), d1 = parseInt(p1.day);
    const y2 = parseInt(p2.year), m2 = parseInt(p2.month), d2 = parseInt(p2.day);

    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) {
      wx.showToast({ title: '请填写双方完整生辰', icon: 'none' });
      return;
    }
    if (y1 < 1900 || y1 > 2026 || y2 < 1900 || y2 > 2026) {
      wx.showToast({ title: '年份需在1900-2026之间', icon: 'none' });
      return;
    }
    if (m1 < 1 || m1 > 12 || m2 < 1 || m2 > 12) {
      wx.showToast({ title: '月份需在1-12之间', icon: 'none' });
      return;
    }
    if (d1 < 1 || d1 > new Date(y1, m1, 0).getDate() || d2 < 1 || d2 > new Date(y2, m2, 0).getDate()) {
      wx.showToast({ title: '日期不合法', icon: 'none' });
      return;
    }

    this.setData({ matchLoading: true });

    setTimeout(() => {
      try {
        const bazi1 = baziUtil.calculateBazi(y1, m1, d1, 12);
        const bazi2 = baziUtil.calculateBazi(y2, m2, d2, 12);
        const result = this.calculateMatch(bazi1, bazi2);
        this.setData({ matchResult: result, matchLoading: false });
      } catch (err) {
        console.error('Match error:', err);
        this.setData({ matchLoading: false });
        wx.showToast({ title: '匹配计算失败', icon: 'none' });
      }
    }, 800);
  },

  calculateMatch(bazi1, bazi2) {
    const wx1 = bazi1.dayMasterWuxing;
    const wx2 = bazi2.dayMasterWuxing;
    const shengMap = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
    const keMap = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

    let score = 60;
    let comment = '';

    if (wx1 === wx2) {
      score += 15;
      comment = '日主同属' + wx1 + '，志趣相投';
    } else if (shengMap[wx1] === wx2 || shengMap[wx2] === wx1) {
      score += 20;
      comment = wx1 + '与' + wx2 + '相生，互相滋养';
    } else if (keMap[wx1] === wx2 || keMap[wx2] === wx1) {
      score -= 10;
      comment = wx1 + '与' + wx2 + '相克，需多包容';
    } else {
      comment = wx1 + '与' + wx2 + '关系平和';
    }

    const missing1 = bazi1.missing || [];
    const missing2 = bazi2.missing || [];
    for (let i = 0; i < missing1.length; i++) {
      if (missing2.indexOf(missing1[i]) === -1) score += 5;
    }
    for (let i = 0; i < missing2.length; i++) {
      if (missing1.indexOf(missing2[i]) === -1) score += 5;
    }

    const liuheMap = { '鼠': '牛', '牛': '鼠', '虎': '猪', '兔': '狗', '龙': '鸡', '蛇': '猴', '马': '羊', '羊': '马', '猴': '蛇', '鸡': '龙', '狗': '兔', '猪': '虎' };
    if (liuheMap[bazi1.shengxiao] === bazi2.shengxiao) {
      score += 10;
      comment += '。生肖六合，缘分天成';
    }

    score = Math.max(10, Math.min(99, score));
    let level = '需多磨合';
    if (score >= 85) level = '天作之合';
    else if (score >= 70) level = '上等婚配';
    else if (score >= 55) level = '中等婚配';

    return {
      score, level, comment,
      bazi1: { dayMaster: bazi1.dayMaster, wuxing: wx1, shengxiao: bazi1.shengxiao },
      bazi2: { dayMaster: bazi2.dayMaster, wuxing: wx2, shengxiao: bazi2.shengxiao }
    };
  },

  onShareAppMessage() {
    return {
      title: '天机社区 - 和万千易学爱好者交流',
      path: '/pages/community/community'
    };
  }
});
