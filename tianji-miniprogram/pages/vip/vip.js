const { requestPayment } = require('../../utils/payment');

Page({
  data: {
    currentVip: null,
    plans: [
      { skuId: 'T001', name: '日卡', price: '5', duration: '1天', desc: '体验VIP全部功能', tag: '' },
      { skuId: 'T002', name: '月卡', price: '15', duration: '30天', desc: '每日3次深度解读 + 3次运势', tag: '热门' },
      { skuId: 'T003', name: '年卡', price: '98', duration: '365天', desc: '无限使用全部功能', tag: '最划算' }
    ],
    benefits: [
      { icon: '🔮', title: '深度解读', desc: '每日3次AI深度解读（月卡）/ 无限（年卡）' },
      { icon: '💑', title: '合婚报告', desc: '每月2次合婚配对（月卡）/ 无限（年卡）' },
      { icon: '🌟', title: '运势摘要', desc: '每日3次详细运势（月卡）/ 无限（年卡）' },
      { icon: '🏅', title: '专属标识', desc: '社区VIP专属徽章' }
    ],
    loading: false
  },

  onLoad() {
    this.loadVipStatus();
  },

  async loadVipStatus() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'checkVip',
        data: { action: 'fortune_reading' }
      });
      if (res.result.code === 0) {
        this.setData({ currentVip: res.result.data });
      }
    } catch (e) {
      console.error('loadVipStatus error:', e);
    }
  },

  async buyVip(e) {
    const { skuid } = e.currentTarget.dataset;
    if (this.data.loading) return;
    this.setData({ loading: true });

    try {
      const result = await requestPayment(skuid, 'wechat');
      if (result.success) {
        wx.showToast({ title: '开通成功', icon: 'success' });
        this.loadVipStatus();
      }
    } catch (err) {
      if (err.message !== '用户取消支付') {
        wx.showToast({ title: err.message || '支付失败', icon: 'none' });
      }
    } finally {
      this.setData({ loading: false });
    }
  },

  onShareAppMessage() {
    return {
      title: '天机VIP — 解锁全部AI玄学功能',
      path: '/pages/vip/vip'
    };
  }
});
