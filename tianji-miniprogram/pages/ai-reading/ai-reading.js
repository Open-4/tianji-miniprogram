const aiEngine = require('../../utils/ai-engine');
const store = require('../../utils/store');

const SEND_COOLDOWN_MS = 2000;

Page({
  data: {
    messages: [],
    inputValue: '',
    loading: false,
    baziResult: null,
    hasBirthInfo: false,
    freeCount: 1,
    usedCount: 0,
    lastSendTime: 0
  },

  onLoad(options) {
    const app = getApp();
    const birthInfo = app.globalData.birthInfo || store.getUserBirthInfo();
    if (birthInfo) {
      const baziUtil = require('../../utils/bazi');
      const bazi = baziUtil.calculateBazi(birthInfo.year, birthInfo.month, birthInfo.day, birthInfo.hour);
      this.setData({ baziResult: bazi, hasBirthInfo: true });

      const greeting = this.generateGreeting(bazi);
      this.setData({
        messages: [{ role: 'assistant', content: greeting }]
      });
    } else {
      this.setData({
        messages: [{ role: 'assistant', content: '请先在首页设置你的生辰信息，才能进行AI解读哦~' }]
      });
    }
  },

  generateGreeting(bazi) {
    return '你好！我是天机AI命理师。\n\n根据你的八字命盘，日主' + bazi.dayMaster + '属' + bazi.dayMasterWuxing + '，' + (bazi.missing.length > 0 ? '五行缺' + bazi.missing.join('、') : '五行俱全') + '。\n\n你可以问我关于事业、财运、感情、健康等方面的问题，每次解读仅需1元。也可以购买日卡（5元）无限追问。\n\n请问你想了解什么？';
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  sendMessage() {
    if (this.data.loading) {
      wx.showToast({ title: '请等待回复', icon: 'none' });
      return;
    }

    const now = Date.now();
    if (now - this.data.lastSendTime < SEND_COOLDOWN_MS) {
      wx.showToast({ title: '发送太频繁', icon: 'none' });
      return;
    }

    const content = this.data.inputValue.trim();
    if (!content) return;

    if (!this.data.hasBirthInfo) {
      wx.showToast({ title: '请先设置生辰信息', icon: 'none' });
      return;
    }

    if (content.length > 200) {
      wx.showToast({ title: '问题不能超过200字', icon: 'none' });
      return;
    }

    const messages = [...this.data.messages, { role: 'user', content }];
    this.setData({ messages, inputValue: '', loading: true, lastSendTime: now });

    setTimeout(() => {
      try {
        const reply = aiEngine.generateAIReading('general', this.data.baziResult, content);
        messages.push({ role: 'assistant', content: reply });
        this.setData({ messages, loading: false, usedCount: this.data.usedCount + 1 });

        store.addHistory({
          type: 'ai_reading',
          question: content,
          answer: reply
        });
      } catch (err) {
        console.error('AI reading error:', err);
        messages.push({ role: 'assistant', content: '抱歉，解读过程出现问题，请稍后重试。' });
        this.setData({ messages, loading: false });
      }
    }, 1500);
  },

  buyDayPass() {
    wx.showModal({
      title: 'AI无限问答日卡',
      content: '购买日卡后，今天可以无限次追问AI命理师，仅需5元。',
      confirmText: '立即购买',
      confirmColor: '#ffd700',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '支付功能开发中', icon: 'none' });
        }
      }
    });
  },

  onShareAppMessage() {
    return {
      title: '天机AI命理师 - 有问必答',
      path: '/pages/ai-reading/ai-reading'
    };
  }
});
