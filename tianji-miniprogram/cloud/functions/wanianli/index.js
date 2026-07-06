const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// ============================================================
// 农历数据表 (1900-2100)
// 编码规则:
//   高位(第16位): 闰月大小, 1=30天, 0=29天 (仅当有闰月时有效)
//   中间12位(bit4-bit15): 1-12月大小, 1=30天, 0=29天
//   低4位(bit0-bit3): 闰月月份, 0=无闰月
// ============================================================
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2, // 1900-1909
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977, // 1910-1919
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, // 1920-1929
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950, // 1930-1939
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, // 1940-1949
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, // 1950-1959
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, // 1960-1969
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6, // 1970-1979
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570, // 1980-1989
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0, // 1990-1999
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, // 2000-2009
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930, // 2010-2019
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, // 2020-2029
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, // 2030-2039
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, // 2040-2049
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, // 2050-2059
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, // 2060-2069
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, // 2070-2079
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, // 2080-2089
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a4d0, 0x0d150, 0x0f252, // 2090-2099
  0x0d520 // 2100
];

const BASE_YEAR = 1900;
const LUNAR_MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
];
const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

const SOLAR_TERMS = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
  '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
];

// ============================================================
// 农历工具函数
// ============================================================

function leapMonth(year) {
  return LUNAR_INFO[year - BASE_YEAR] & 0xf;
}

function leapDays(year) {
  if (leapMonth(year)) {
    return (LUNAR_INFO[year - BASE_YEAR] & 0x10000) ? 30 : 29;
  }
  return 0;
}

function monthDays(year, month) {
  if (month < 1 || month > 12) return 0;
  return (LUNAR_INFO[year - BASE_YEAR] & (0x10000 >> month)) ? 30 : 29;
}

function yearDays(year) {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    sum += (LUNAR_INFO[year - BASE_YEAR] & i) ? 1 : 0;
  }
  return sum + leapDays(year);
}

// ============================================================
// 公历 → 农历
// ============================================================

function solarToLunar(year, month, day) {
  if (year < 1900 || year > 2100) {
    return { error: '仅支持1900-2100年' };
  }

  let offset = 0;
  const baseDate = new Date(1900, 0, 31);
  const targetDate = new Date(year, month - 1, day);
  offset = Math.floor((targetDate - baseDate) / 86400000);

  let lunarYear = 1900;
  let temp = 0;

  for (lunarYear = 1900; lunarYear < 2101 && offset > 0; lunarYear++) {
    temp = yearDays(lunarYear);
    offset -= temp;
  }
  if (offset < 0) {
    offset += temp;
    lunarYear--;
  }

  const leap = leapMonth(lunarYear);
  let isLeap = false;
  let lunarMonth = 1;
  let daysInMonth = 0;

  for (lunarMonth = 1; lunarMonth < 13 && offset > 0; lunarMonth++) {
    if (leap > 0 && lunarMonth === (leap + 1) && !isLeap) {
      lunarMonth--;
      isLeap = true;
      daysInMonth = leapDays(lunarYear);
    } else {
      daysInMonth = monthDays(lunarYear, lunarMonth);
    }

    if (isLeap && lunarMonth === (leap + 1)) {
      isLeap = false;
    }

    offset -= daysInMonth;
  }

  if (offset === 0 && leap > 0 && lunarMonth === leap + 1) {
    if (isLeap) {
      isLeap = false;
    } else {
      isLeap = true;
      lunarMonth--;
    }
  }

  if (offset < 0) {
    offset += daysInMonth;
    lunarMonth--;
  }

  const lunarDay = offset + 1;

  const yearGanZhi = getGanZhiYear(lunarYear);
  const zodiac = SHENGXIAO[(lunarYear - 4) % 12];

  return {
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeap,
    yearGanZhi,
    zodiac,
    monthName: (isLeap ? '闰' : '') + LUNAR_MONTH_NAMES[lunarMonth - 1] + '月',
    dayName: LUNAR_DAY_NAMES[lunarDay - 1],
    fullLabel: `${yearGanZhi}年 ${isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunarMonth - 1]}月${LUNAR_DAY_NAMES[lunarDay - 1]}`
  };
}

// ============================================================
// 农历 → 公历
// ============================================================

function lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap) {
  if (lunarYear < 1900 || lunarYear > 2100) {
    return { error: '仅支持1900-2100年' };
  }

  let offset = 0;
  for (let i = 1900; i < lunarYear; i++) {
    offset += yearDays(i);
  }

  const leap = leapMonth(lunarYear);
  let isLeapMonth = false;

  for (let i = 1; i < lunarMonth; i++) {
    if (leap > 0 && i === leap && !isLeapMonth) {
      offset += leapDays(lunarYear);
      isLeapMonth = true;
      i--;
    } else {
      offset += monthDays(lunarYear, i);
    }
  }

  if (isLeap && lunarMonth === leap) {
    offset += monthDays(lunarYear, lunarMonth);
  }

  offset += lunarDay - 1;

  const baseDate = new Date(1900, 0, 31);
  const solarDate = new Date(baseDate.getTime() + offset * 86400000);

  return {
    solarYear: solarDate.getFullYear(),
    solarMonth: solarDate.getMonth() + 1,
    solarDay: solarDate.getDate(),
    weekDay: ['日', '一', '二', '三', '四', '五', '六'][solarDate.getDay()]
  };
}

// ============================================================
// 干支纪年
// ============================================================

function getGanZhiYear(lunarYear) {
  const ganIndex = (lunarYear - 4) % 10;
  const zhiIndex = (lunarYear - 4) % 12;
  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

// ============================================================
// 24节气计算 (寿星天文历算法)
// ============================================================

function getSolarTermDate(year, termIndex) {
  const solarTermsInfo20 = [
    [6.11, 20.84], [20.44, 20.11], [4.6295, 20.37], [19.4599, 20.12],
    [6.3826, 20.40], [21.4155, 20.41], [5.59, 20.48], [20.888, 20.49],
    [6.318, 20.53], [21.86, 20.54], [6.5, 20.59], [22.2, 20.60],
    [7.928, 21.01], [23.65, 21.02], [8.35, 21.04], [23.95, 21.05],
    [8.44, 21.08], [23.822, 21.09], [9.098, 21.11], [24.218, 21.12],
    [8.218, 21.15], [22.83, 21.16], [7.9, 21.19], [22.6, 21.20]
  ];

  const solarTermsInfo21 = [
    [5.4055, 20.12], [20.12, 20.00], [4.475, 20.08], [19.4599, 20.03],
    [6.3826, 20.31], [21.4155, 20.41], [5.59, 20.48], [20.888, 20.49],
    [6.318, 20.53], [21.86, 20.54], [6.5, 20.59], [22.20, 20.60],
    [7.928, 21.01], [23.65, 21.02], [8.35, 21.04], [23.95, 21.05],
    [8.44, 21.08], [23.822, 21.09], [9.098, 21.11], [24.218, 21.12],
    [8.218, 21.15], [22.83, 21.16], [7.9, 21.19], [22.6, 21.20]
  ];

  const century = Math.floor(year / 100);
  const info = century === 21 ? solarTermsInfo21 : solarTermsInfo20;
  const y = year % 100;

  let day = Math.floor(y * 0.2422 + info[termIndex][0]) - Math.floor(y / 4);

  const exceptions = {
    '2019_5': 1,
    '2084_0': 1,
  };
  const key = `${year}_${termIndex}`;
  if (exceptions[key]) {
    day += exceptions[key];
  }

  const month = Math.floor(termIndex / 2) + 1;
  return { year, month, day, termName: SOLAR_TERMS[termIndex] };
}

function getYearSolarTerms(year) {
  const terms = [];
  for (let i = 0; i < 24; i++) {
    const t = getSolarTermDate(year, i);
    if (t) terms.push(t);
  }
  return terms;
}

function getCurrentSolarTerm(year, month, day) {
  const terms = getYearSolarTerms(year);
  let currentTerm = null;
  let nextTerm = null;

  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    const tDate = t.month * 100 + t.day;
    const inputDate = month * 100 + day;

    if (tDate <= inputDate) {
      currentTerm = t;
    }
    if (tDate > inputDate && !nextTerm) {
      nextTerm = t;
    }
  }

  if (!currentTerm) {
    const prevTerms = getYearSolarTerms(year - 1);
    if (prevTerms.length > 0) {
      currentTerm = prevTerms[prevTerms.length - 1];
    }
  }

  return { currentTerm, nextTerm };
}

// ============================================================
// 云函数入口
// ============================================================

exports.main = async (event, context) => {
  const { action, year, month, day, lunarYear, lunarMonth, lunarDay, isLeap } = event;

  try {
    switch (action) {
      case 'solarToLunar': {
        if (!year || !month || !day) {
          return { code: -1, message: '缺少参数: year, month, day' };
        }
        const lunar = solarToLunar(year, month, day);
        const termInfo = getCurrentSolarTerm(year, month, day);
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

      case 'getMonthCalendar': {
        if (!year || !month) {
          return { code: -1, message: '缺少参数: year, month' };
        }
        const daysInMonth = new Date(year, month, 0).getDate();
        const calendar = [];
        for (let d = 1; d <= daysInMonth; d++) {
          const lunar = solarToLunar(year, month, d);
          const termInfo = getCurrentSolarTerm(year, month, d);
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
