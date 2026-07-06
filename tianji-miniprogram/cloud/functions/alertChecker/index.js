/**
 * 告警检查云函数
 * 定时触发：每5分钟执行一次
 * 检查各项监控指标，超阈值时发送告警通知
 */

const cloud = require('wx-server-sdk');
const monitor = require('../common/monitor');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 告警配置
const ALERT_CONFIG = {
  // 企业微信群机器人Webhook
  wecomWebhook: process.env.WECOM_WEBHOOK || '',

  // 电话告警联系人（P1级别）
  phoneContacts: process.env.PHONE_CONTACTS ? process.env.PHONE_CONTACTS.split(',') : [],

  // 阈值配置
  thresholds: {
    jsErrorRate: { warning: 0.01, critical: 0.02 },
    apiLatencyP90: { warning: 1000, critical: 3000 }, // ms
    paymentFailRate: { warning: 0.005, critical: 0.02 },
    aiBudget: { warning: 80, critical: 100, emergency: 150 }, // 元
  },
};

exports.main = async (event, context) => {
  const results = [];

  try {
    // 1. JS错误率检查
    const jsCheck = await checkJSErrorRate();
    if (jsCheck.alert) results.push(jsCheck);

    // 2. 接口响应时间检查
    const apiCheck = await checkApiLatency();
    if (apiCheck.alert) results.push(apiCheck);

    // 3. 支付失败率检查
    const payCheck = await checkPaymentFailRate();
    if (payCheck.alert) results.push(payCheck);

    // 4. AI API用量检查
    const aiCheck = await checkAIUsage();
    if (aiCheck.alert) results.push(aiCheck);

    // 发送告警通知
    for (const alert of results) {
      await sendAlert(alert);
    }

    // 记录检查结果
    await db.collection('alert_check_logs').add({
      data: {
        check_time: new Date(),
        total_alerts: results.length,
        alerts: results.map(r => ({
          name: r.name,
          severity: r.severity,
          value: r.currentValue,
          threshold: r.threshold,
        })),
      },
    });

    return {
      code: 0,
      message: `检查完成，触发${results.length}条告警`,
      alerts: results,
    };
  } catch (error) {
    console.error('[alertChecker] error:', error);
    return { code: -1, message: error.message };
  }
};

/**
 * 检查JS错误率
 */
async function checkJSErrorRate() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const [errorCount, pvCount] = await Promise.all([
    db.collection('metrics').where({
      metric_name: 'js_error',
      timestamp: _.gte(fiveMinutesAgo),
    }).count(),
    db.collection('metrics').where({
      metric_name: 'page_view',
      timestamp: _.gte(fiveMinutesAgo),
    }).count(),
  ]);

  const errorRate = pvCount.total > 0 ? errorCount.total / pvCount.total : 0;
  const { warning, critical } = ALERT_CONFIG.thresholds.jsErrorRate;

  if (errorRate > critical) {
    return {
      alert: true,
      name: 'JS错误率严重超标',
      severity: 'P1',
      currentValue: errorRate,
      threshold: critical,
      message: `JS错误率${(errorRate * 100).toFixed(2)}%，超过严重阈值${(critical * 100)}%`,
      team: 'fe',
    };
  }

  if (errorRate > warning) {
    return {
      alert: true,
      name: 'JS错误率偏高',
      severity: 'P2',
      currentValue: errorRate,
      threshold: warning,
      message: `JS错误率${(errorRate * 100).toFixed(2)}%，超过告警阈值${(warning * 100)}%`,
      team: 'fe',
    };
  }

  return { alert: false, name: 'JS错误率', currentValue: errorRate };
}

/**
 * 检查接口响应时间（P90）
 */
async function checkApiLatency() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const result = await db.collection('metrics').where({
    metric_name: 'cloud_function',
    status: 'success',
    timestamp: _.gte(fiveMinutesAgo),
  }).orderBy('latency', 'desc').limit(100).get();

  if (result.data.length === 0) {
    return { alert: false, name: '接口响应时间', currentValue: 0 };
  }

  // 计算P90
  const sorted = result.data.map(d => d.latency).sort((a, b) => a - b);
  const p90Index = Math.floor(sorted.length * 0.9);
  const p90 = sorted[p90Index] || 0;

  const { warning, critical } = ALERT_CONFIG.thresholds.apiLatencyP90;

  if (p90 > critical) {
    return {
      alert: true,
      name: '接口响应时间严重',
      severity: 'P1',
      currentValue: p90,
      threshold: critical,
      message: `接口P90响应时间${p90}ms，超过严重阈值${critical}ms`,
      team: 'be',
    };
  }

  if (p90 > warning) {
    return {
      alert: true,
      name: '接口响应时间偏慢',
      severity: 'P2',
      currentValue: p90,
      threshold: warning,
      message: `接口P90响应时间${p90}ms，超过告警阈值${warning}ms`,
      team: 'be',
    };
  }

  return { alert: false, name: '接口响应时间', currentValue: p90 };
}

/**
 * 检查支付失败率
 */
async function checkPaymentFailRate() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const [failCount, totalCount] = await Promise.all([
    db.collection('metrics').where({
      metric_name: 'payment_fail',
      timestamp: _.gte(fiveMinutesAgo),
    }).count(),
    db.collection('metrics').where({
      metric_name: _.in(['payment_success', 'payment_fail']),
      timestamp: _.gte(fiveMinutesAgo),
    }).count(),
  ]);

  const failRate = totalCount.total > 0 ? failCount.total / totalCount.total : 0;
  const { warning, critical } = ALERT_CONFIG.thresholds.paymentFailRate;

  if (failRate > critical) {
    return {
      alert: true,
      name: '支付失败率严重',
      severity: 'P1',
      currentValue: failRate,
      threshold: critical,
      message: `支付失败率${(failRate * 100).toFixed(2)}%，超过严重阈值${(critical * 100)}%，立即排查`,
      team: 'be',
      escalate: true,
    };
  }

  if (failRate > warning) {
    return {
      alert: true,
      name: '支付失败率偏高',
      severity: 'P1',
      currentValue: failRate,
      threshold: warning,
      message: `支付失败率${(failRate * 100).toFixed(2)}%，超过告警阈值${(warning * 100)}%`,
      team: 'be',
    };
  }

  return { alert: false, name: '支付失败率', currentValue: failRate };
}

/**
 * 检查AI API日用量
 */
async function checkAIUsage() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await db.collection('daily_ai_cost').where({
    date: today,
  }).get();

  const currentCost = result.data.length > 0 ? result.data[0].total_cost : 0;
  const { warning, critical, emergency } = ALERT_CONFIG.thresholds.aiBudget;

  if (currentCost > emergency) {
    return {
      alert: true,
      name: 'AI API消耗严重超标',
      severity: 'P1',
      currentValue: currentCost,
      threshold: emergency,
      message: `AI API今日消耗¥${currentCost.toFixed(2)}，严重超标¥${emergency}，考虑限流`,
      team: 'be',
      escalate: true,
    };
  }

  if (currentCost > critical) {
    return {
      alert: true,
      name: 'AI API消耗超预算',
      severity: 'P1',
      currentValue: currentCost,
      threshold: critical,
      message: `AI API今日消耗¥${currentCost.toFixed(2)}，已超过预算¥${critical}`,
      team: 'be',
    };
  }

  if (currentCost > warning) {
    return {
      alert: true,
      name: 'AI API消耗接近预算',
      severity: 'P2',
      currentValue: currentCost,
      threshold: warning,
      message: `AI API今日消耗¥${currentCost.toFixed(2)}，已达预算${(currentCost / warning * 100).toFixed(0)}%`,
      team: 'be',
    };
  }

  return { alert: false, name: 'AI API用量', currentValue: currentCost };
}

/**
 * 发送告警通知
 */
async function sendAlert(alert) {
  if (!ALERT_CONFIG.wecomWebhook) {
    console.warn('[alertChecker] WECOM_WEBHOOK not configured, skip notification');
    return;
  }

  const severityEmoji = alert.severity === 'P1' ? '🔴' : '🟡';

  const markdown = [
    `## ${severityEmoji} ${alert.severity} 告警`,
    ``,
    `**告警名称**: ${alert.name}`,
    `**当前值**: ${alert.currentValue}`,
    `**告警阈值**: ${alert.threshold}`,
    `**负责团队**: ${alert.team}`,
    `**告警时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    ``,
    `${alert.message}`,
    ``,
    `[查看监控面板](https://grafana.tianji.com/d/tianji-monitoring)`,
  ].join('\n');

  try {
    // 发送企业微信通知
    await cloud.callFunction({
      name: 'sendNotification',
      data: {
        type: 'wecom',
        webhook: ALERT_CONFIG.wecomWebhook,
        content: {
          msgtype: 'markdown',
          markdown: { content: markdown },
        },
      },
    });

    // P1级别且需要升级的，发送电话告警
    if (alert.severity === 'P1' && alert.escalate) {
      await cloud.callFunction({
        name: 'sendNotification',
        data: {
          type: 'phone',
          contacts: ALERT_CONFIG.phoneContacts,
          message: `天机告警：${alert.name}，${alert.message}`,
        },
      });
    }
  } catch (e) {
    console.error('[alertChecker] sendAlert failed:', e.message);
  }
}
