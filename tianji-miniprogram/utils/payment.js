function requestPayment(skuId, payType) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'createOrder',
      data: { skuId, payType }
    }).then(res => {
      const result = res.result;
      if (result.code !== 0) {
        reject(new Error(result.message || '创建订单失败'));
        return;
      }

      if (payType === 'coin') {
        resolve({ success: true, orderNo: result.data.orderNo, newBalance: result.data.newBalance });
        return;
      }

      const payment = result.data.payment;
      wx.requestPayment({
        timeStamp: payment.timeStamp,
        nonceStr: payment.nonceStr,
        package: payment.package,
        signType: payment.signType || 'RSA',
        paySign: payment.paySign,
        success: () => {
          resolve({ success: true, orderNo: result.data.orderNo });
        },
        fail: (err) => {
          if (err.errMsg && err.errMsg.indexOf('cancel') > -1) {
            reject(new Error('用户取消支付'));
          } else {
            reject(new Error('支付失败'));
          }
        }
      });
    }).catch(err => {
      console.error('requestPayment error:', err);
      reject(err);
    });
  });
}

function checkVipStatus(action) {
  return wx.cloud.callFunction({
    name: 'checkVip',
    data: { action }
  }).then(res => res.result);
}

function getCoinBalance() {
  return wx.cloud.callFunction({
    name: 'getCoinBalance',
    data: {}
  }).then(res => res.result);
}

module.exports = {
  requestPayment,
  checkVipStatus,
  getCoinBalance
};
