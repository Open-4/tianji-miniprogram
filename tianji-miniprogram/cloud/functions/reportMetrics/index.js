/**
 * 指标上报云函数
 * 接收客户端批量上报的监控指标并写入数据库
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { metrics } = event;

  if (!Array.isArray(metrics) || metrics.length === 0) {
    return { code: 0, message: 'no metrics' };
  }

  try {
    // 批量写入metrics表
    const tasks = metrics.map((item) => {
      const { event: eventName, data } = item;

      return db.collection('metrics').add({
        data: {
          metric_name: eventName,
          ...data,
          timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
        },
      });
    });

    // 分批执行，每批20条
    const batchSize = 20;
    for (let i = 0; i < tasks.length; i += batchSize) {
      await Promise.all(tasks.slice(i, i + batchSize));
    }

    return {
      code: 0,
      message: `上报${metrics.length}条指标成功`,
    };
  } catch (error) {
    console.error('[reportMetrics] error:', error);
    return { code: -1, message: error.message };
  }
};
