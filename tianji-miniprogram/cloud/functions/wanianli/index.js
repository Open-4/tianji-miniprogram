// 天机 - 万年历云函数入口
// 路径: cloud/functions/wanianli/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const engine = require('./calendar-engine');
const { solarToLunar, lunarToSolar, getYearSolarTerms, getCurrentSolarTerm } = engine;

exports.main = async (event, context) => {
  const { action, year, month, day, hour, lunarYear, lunarMonth, lunarDay, isLeap } = event;

  try {
    switch (action) {
      case 'solarToLunar': {
        if (!year || !month || !day) {
          return { code: -1, message: '缺少参数: year, month, day' };
        }
        const lunar = solarToLunar(year, month, day);
        const termInfo = getCurrentSolarTerm(year, month, day, hour || 12);
        return {
          code: 0,
          data: {
            ...lunar,
            solarYear: year,
            solarMonth: month,
            solarDay: day,
            currentSolarTerm: termInfo.currentTerm,
            nextSolarTerm: termInfo.nextTerm
          }
        };
      }

      case 'lunarToSolar': {
        if (!lunarYear || !lunarMonth || !lunarDay) {
          return { code: -1, message: '缺少参数: lunarYear, lunarMonth, lunarDay' };
        }
        const solar = lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap || false);
        return { code: 0, data: solar };
      }

      case 'getSolarTerms': {
        if (!year) {
          return { code: -1, message: '缺少参数: year' };
        }
        const terms = getYearSolarTerms(year);
        return { code: 0, data: terms };
      }

      case 'getCurrentSolarTerm': {
        if (!year || !month || !day) {
          return { code: -1, message: '缺少参数: year, month, day' };
        }
        const termInfo = getCurrentSolarTerm(year, month, day, hour || 12);
        return { code: 0, data: termInfo };
      }

      case 'getMonthCalendar': {
        if (!year || !month) {
          return { code: -1, message: '缺少参数: year, month' };
        }
        const daysInMonth = new Date(year, month, 0).getDate();
        const calendar = [];
        for (let d = 1; d <= daysInMonth; d++) {
          const lunar = solarToLunar(year, month, d);
          const termInfo = getCurrentSolarTerm(year, month, d, 12);
          calendar.push({
            solarDay: d,
            lunar: lunar,
            currentSolarTerm: termInfo.currentTerm,
            weekDay: ['日', '一', '二', '三', '四', '五', '六'][new Date(year, month - 1, d).getDay()]
          });
        }
        return { code: 0, data: calendar };
      }

      default:
        return { code: -1, message: '未知action: ' + action };
    }
  } catch (err) {
    console.error('wanianli error:', err);
    return { code: -1, message: '计算失败', error: err.message };
  }
};
