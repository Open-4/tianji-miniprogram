const { requestPayment, getCoinBalance } = require('../../utils/payment');

Page({
  data: {
    balance: 0,
    packages: [
      { skuId: 'C001', price: '6', coins: 70, bonus: '', desc: '70天机币' },
      { skuId: 'C002', price: '30', coins: 380, bonus: '送80', desc: '380天机币' },
      { skuId: 'C003', price: '98', coins: 1300, bonus: '送320', desc: '1300天机币' }
    ],
    transactions: [],
    loading: false
  },

  onLoad() {
    this.loadBalance();
  },

  onShow() {
    this.loadBalance();
  },

  async loadBalance() {
    try {
      const res = await getCoinBalance();
      if (res.code === 0) {
        this.setData({
          balance: res.data.balance,
          transactions: res.data.recentTransactions || []
        });
      }
    } catch (e) {
      console.error('loadBalance error:', e);
    }
  },

  async recharge(e) {
    const { skuid } = e.currentTarget.dataset;
    if (this.data.loading) return;
    this.setData({ loading: true });

    try {
      const result = await requestPayment(skuid, 'wechat');
      if (result.success) {
        wx.showToast({ title: '充值成功', icon: 'success' });
        this.loadBalance();
      }
    } catch (err) {
      if (err.message !== '用户取消支付') {
        wx.showToast({ title: err.message || '充值失败', icon: 'none' });
      }
    } finally {
      this.setData({ loading: false });
    }
  },

  formatTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
});
