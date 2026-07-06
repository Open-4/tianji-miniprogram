/**
 * 监控中间件 - 云函数公共模块
 * 用于自动采集云函数执行指标（耗时、成功率、错误信息）
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

/**
 * 包裹云函数handler，自动采集执行指标
 * @param {string} functionName 云函数名称
 * @param {Function} handler 原始handler函数
 * @returns {Function} 包裹后的handler
 */
function wrapHandler(functionName, handler) {
  return async function (event, context) {
    const startTime = Date.now();

    try {
      const result = await handler(event, context);
      const latency = Date.now() - startTime;

      // 异步上报指标，不阻塞响应
      reportMetric(functionName, latency, 'success').catch(() => {});

      return result;
    } catch (error) {
      const latency = Date.now() - startTime;

      reportMetric(functionName, latency, 'error', error.message).catch(() => {});

      throw error;
    }
  };
}

/**
 * 上报云函数执行指标
 */
async function reportMetric(functionName, latency, status, errorMsg) {
  try {
    await db.collection('metrics').add({
      data: {
        metric_name: 'cloud_function',
        function_name: functionName,
        latency,
        status,
        error: errorMsg || null,
        timestamp: new Date(),
      },
    });
  } catch (e) {
    // 监控上报失败不应影响业务
    console.error('[monitor] reportMetric failed:', e.message);
  }
}

/**
 * 上报AI API调用指标
 */
async function reportAICall({ model, promptTokens, completionTokens, cost, latency, cached }) {
  try {
    await db.collection('ai_api_logs').add({
      data: {
        model,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: promptTokens + completionTokens,
        cost,
        latency,
        cached: !!cached,
        timestamp: new Date(),
      },
    });

    // 同时更新日聚合
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await db.collection('daily_ai_cost').where({
      date: today,
    }).get().then(async (res) => {
      if (res.data.length > 0) {
        await db.collection('daily_ai_cost').doc(res.data[0]._id).update({
          data: {
            total_cost: _.inc(cost),
            total_calls: _.inc(1),
            total_tokens: _.inc(promptTokens + completionTokens),
            cache_hits: _.inc(cached ? 1 : 0),
          },
        });
      } else {
        await db.collection('daily_ai_cost').add({
          data: {
            date: today,
            total_cost: cost,
            total_calls: 1,
            total_tokens: promptTokens + completionTokens,
            cache_hits: cached ? 1 : 0,
          },
        });
      }
    });
  } catch (e) {
    console.error('[monitor] reportAICall failed:', e.message);
  }
}

/**
 * 上报支付指标
 */
async function reportPayment({ orderId, status, amount, payType, failReason }) {
  try {
    await db.collection('metrics').add({
      data: {
        metric_name: status === 'success' ? 'payment_success' : 'payment_fail',
        order_id: orderId,
        amount,
        pay_type: payType,
        fail_reason: failReason || null,
        timestamp: new Date(),
      },
    });
  } catch (e) {
    console.error('[monitor] reportPayment failed:', e.message);
  }
}

/**
 * 检查AI API日用量是否超预算
 * @param {number} budgetYuan 日预算（元）
 * @returns {{ exceeded: boolean, currentCost: number, percentage: number }}
 */
async function checkAIBudget(budgetYuan = 100) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await db.collection('daily_ai_cost').where({
    date: today,
  }).get();

  const currentCost = result.data.length > 0 ? result.data[0].total_cost : 0;
  const percentage = currentCost / budgetYuan;

  return {
    exceeded: percentage >= 0.8,
    currentCost,
    percentage,
    budgetYuan,
  };
}

module.exports = {
  wrapHandler,
  reportMetric,
  reportAICall,
  reportPayment,
  checkAIBudget,
};
