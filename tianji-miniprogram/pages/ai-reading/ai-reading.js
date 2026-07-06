var aiEngine = require('../../utils/ai-engine');
var store = require('../../utils/store');

var SEND_COOLDOWN_MS = 2000;
var MAX_INPUT_LENGTH = 200;

Page({
  data: {
    messages: [],
    inputValue: '',
    loading: false,
    baziResult: null,
    hasBirthInfo: false,
    freeCount: 1,
    usedCount: 0
  },

  lastSendTime: 0,

  onLoad: function () {
    var app = getApp();
    var birthInfo = app.globalData.birthInfo || store.getUserBirthInfo();
    if (birthInfo) {
      var baziUtil = require('../../utils/bazi');
      var bazi = baziUtil.calculateBazi(birthInfo.year, birthInfo.month, birthInfo.day, birthInfo.hour);
      this.setData({ baziResult: bazi, hasBirthInfo: true });

      var greeting = this.generateGreeting(bazi);
      this.setData({
        messages: [{ role: 'assistant', content: greeting }]
      });
    } else {
      this.setData({
        messages: [{ role: 'assistant', content: '请先在首页设置你的生辰信息，才能进行AI解读哦~' }]
      });
    }
  },

  generateGreeting: function (bazi) {
    return '你好！我是天机AI命理师。\n\n根据你的八字命盘，日主' + bazi.dayMaster + '属' + bazi.dayMasterWuxing + '，' + (bazi.missing.length > 0 ? '五行缺' + bazi.missing.join('、') : '五行俱全') + '。\n\n你可以问我关于事业、财运、感情、健康等方面的问题，每次解读仅需1元。也可以购买日卡（5元）无限追问。\n\n请问你想了解什么？';
  },

  onInput: function (e) {
    this.setData({ inputValue: e.detail.value });
  },

  sendMessage: function () {
    var content = this.data.inputValue.trim();
    if (!content) return;

    if (!this.data.hasBirthInfo) {
      wx.showToast({ title: '请先设置生辰信息', icon: 'none' });
      return;
    }

    if (this.data.loading) {
      wx.showToast({ title: '请等待回复', icon: 'none' });
      return;
    }

    var now = Date.now();
    if (now - this.lastSendTime < SEND_COOLDOWN_MS) {
      wx.showToast({ title: '发送太频繁，请稍后再试', icon: 'none' });
      return;
    }

    if (content.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入内容过长（最多' + MAX_INPUT_LENGTH + '字）', icon: 'none' });
      return;
    }

    this.lastSendTime = now;
    var messages = this.data.messages.concat([{ role: 'user', content: content }]);
    this.setData({ messages: messages, inputValue: '', loading: true });

    var self = this;
    var baziResult = this.data.baziResult;

    setTimeout(function () {
      try {
        var reply = aiEngine.generateAIReading('general', baziResult, content);
        messages.push({ role: 'assistant', content: reply });
        self.setData({ messages: messages, loading: false, usedCount: self.data.usedCount + 1 });

        store.addHistory({
          type: 'ai_reading',
          question: content,
          answer: reply
        });
      } catch (e) {
        console.error('AI generation error:', e);
        messages.push({ role: 'assistant', content: '抱歉，生成解读时出现问题，请重试。' });
        self.setData({ messages: messages, loading: false });
      }
    }, 1500);
  },

  buyDayPass: function () {
    wx.showModal({
      title: 'AI无限问答日卡',
      content: '购买日卡后，今天可以无限次追问AI命理师，仅需5元。',
      confirmText: '立即购买',
      confirmColor: '#ffd700',
      success: function (res) {
        if (res.confirm) {
          wx.showToast({ title: '支付功能开发中', icon: 'none' });
        }
      }
    });
  },

  onShareAppMessage: function () {
    return {
      title: '天机AI命理师 - 有问必答',
      path: '/pages/ai-reading/ai-reading'
    };
  }
});
