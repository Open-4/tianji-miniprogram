var store = require('../../utils/store');

Page({
  data: {
    posts: [],
    showPostModal: false,
    newPostContent: '',
    currentTab: 'feed',
    birthInfo1: '',
    birthInfo2: '',
    matchResult: null
  },

  onLoad: function () {
    this.loadPosts();
  },

  onShow: function () {
    this.loadPosts();
  },

  onPullDownRefresh: function () {
    this.loadPosts();
    wx.stopPullDownRefresh();
  },

  loadPosts: function () {
    var posts = store.getCommunityPosts();
    this.setData({ posts: posts });
  },

  switchTab: function (e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab });
  },

  showPostInput: function () {
    this.setData({ showPostModal: true });
  },

  hidePostModal: function () {
    this.setData({ showPostModal: false, newPostContent: '' });
  },

  onPostInput: function (e) {
    this.setData({ newPostContent: e.detail.value });
  },

  submitPost: function () {
    var content = this.data.newPostContent.trim();
    if (!content) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }

    var profile = store.getUserProfile();
    var posts = store.addPost({
      author: profile.nickname || '天机用户',
      avatar: '',
      content: content,
      tag: '讨论'
    });

    this.setData({ posts: posts, showPostModal: false, newPostContent: '' });
    wx.showToast({ title: '发布成功', icon: 'success' });
  },

  toggleLike: function (e) {
    var postId = e.currentTarget.dataset.id;
    var posts = store.toggleLike(postId);
    this.setData({ posts: posts });
  },

  onMatchInput1: function (e) {
    this.setData({ birthInfo1: e.detail.value });
  },

  onMatchInput2: function (e) {
    this.setData({ birthInfo2: e.detail.value });
  },

  doMatch: function () {
    var input1 = this.data.birthInfo1.trim();
    var input2 = this.data.birthInfo2.trim();

    if (!input1 || !input2) {
      wx.showToast({ title: '请输入双方生辰', icon: 'none' });
      return;
    }

    var bazi1 = this.parseBirthInput(input1);
    var bazi2 = this.parseBirthInput(input2);

    if (!bazi1 || !bazi2) {
      wx.showToast({ title: '格式：年/月/日，如1990/5/15', icon: 'none' });
      return;
    }

    var result = this.calculateMatch(bazi1, bazi2);
    this.setData({ matchResult: result });
  },

  parseBirthInput: function (input) {
    var parts = input.split('/');
    if (parts.length !== 3) return null;
    var year = parseInt(parts[0]);
    var month = parseInt(parts[1]);
    var day = parseInt(parts[2]);
    if (!year || !month || !day) return null;
    if (year < 1900 || year > 2100) return null;
    if (month < 1 || month > 12) return null;
    if (day < 1 || day > 31) return null;

    var baziUtil = require('../../utils/bazi');
    try {
      return baziUtil.calculateBazi(year, month, day, 12);
    } catch (e) {
      return null;
    }
  },

  calculateMatch: function (bazi1, bazi2) {
    var wx1 = bazi1.dayMasterWuxing;
    var wx2 = bazi2.dayMasterWuxing;
    var shengMap = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
    var keMap = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

    var score = 60;
    var comment = '';

    if (wx1 === wx2) {
      score += 15;
      comment = '日主同属' + wx1 + '，志趣相投';
    } else if (shengMap[wx1] === wx2 || shengMap[wx2] === wx1) {
      score += 20;
      comment = wx1 + '与' + wx2 + '相生，互相滋养';
    } else if (keMap[wx1] === wx2 || keMap[wx2] === wx1) {
      score -= 10;
      comment = wx1 + '与' + wx2 + '相克，需多包容';
    }

    var missing1 = bazi1.missing || [];
    var missing2 = bazi2.missing || [];
    var complementCount = 0;
    for (var i = 0; i < missing1.length; i++) {
      if (missing2.indexOf(missing1[i]) === -1) {
        complementCount++;
      }
    }
    if (complementCount > 0) {
      score += complementCount * 5;
      comment += '；五行互补，彼此增益';
    }

    var liuheMap = { '鼠': '牛', '牛': '鼠', '虎': '猪', '兔': '狗', '龙': '鸡', '蛇': '猴', '马': '羊', '羊': '马', '猴': '蛇', '鸡': '龙', '狗': '兔', '猪': '虎' };
    var sx1 = bazi1.shengxiao;
    var sx2 = bazi2.shengxiao;
    if (sx1 && sx2 && liuheMap[sx1] === sx2) {
      score += 10;
      comment += '；生肖六合，上等婚配';
    }

    score = Math.max(10, Math.min(99, score));
    var level = '需多磨合';
    if (score >= 85) level = '天作之合';
    else if (score >= 70) level = '上等婚配';
    else if (score >= 55) level = '中等婚配';

    return {
      score: score,
      level: level,
      comment: comment,
      bazi1: { dayMaster: bazi1.dayMaster, dayMasterWuxing: wx1, shengxiao: sx1 },
      bazi2: { dayMaster: bazi2.dayMaster, dayMasterWuxing: wx2, shengxiao: sx2 }
    };
  },

  onShareAppMessage: function () {
    return {
      title: '天机社区 - 和万千易学爱好者交流',
      path: '/pages/community/community'
    };
  }
});
