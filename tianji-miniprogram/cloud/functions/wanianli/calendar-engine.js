// 天机 - 万年历计算引擎（纯逻辑，无云函数依赖）
// 可独立测试，也可被云函数入口引用

// ============================================================
// 农历数据表 (1900-2100)
// 编码规则:
//   高位(第17位): 闰月大小, 1=30天, 0=29天 (仅当有闰月时有效)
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

// 24节气名称 (从小寒开始，按一年顺序)
const SOLAR_TERMS = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
  '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
];

// 节气对应的太阳黄经度数
const SOLAR_TERM_DEGREES = [
  285, 300, 315, 330, 345, 0,
  15, 30, 45, 60, 75, 90,
  105, 120, 135, 150, 165, 180,
  195, 210, 225, 240, 255, 270
];

// 时辰名称
const SHI_CHEN = ['子时(23-1)', '丑时(1-3)', '寅时(3-5)', '卯时(5-7)', '辰时(7-9)', '巳时(9-11)',
                  '午时(11-13)', '未时(13-15)', '申时(15-17)', '酉时(17-19)', '戌时(19-21)', '亥时(21-23)'];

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
  const baseDate = Date.UTC(1900, 0, 31); // 1900年正月初一
  const targetDate = Date.UTC(year, month - 1, day);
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

  const baseDate = Date.UTC(1900, 0, 31);
  const solarDate = new Date(baseDate + offset * 86400000);

  return {
    solarYear: solarDate.getUTCFullYear(),
    solarMonth: solarDate.getUTCMonth() + 1,
    solarDay: solarDate.getUTCDate(),
    weekDay: ['日', '一', '二', '三', '四', '五', '六'][solarDate.getUTCDay()]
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
// 24节气计算 (寿星天文历算法，精确到时辰)
// ============================================================

function getSolarTermDate(year, termIndex) {
  const solarTermsInfo = [
    [6.11, 20.84],   // 小寒
    [20.44, 20.11],  // 大寒
    [4.6295, 20.37], // 立春
    [19.4599, 20.12],// 雨水
    [6.3826, 20.40], // 惊蛰
    [21.4155, 20.41],// 春分
    [5.59, 20.48],   // 清明
    [20.888, 20.49], // 谷雨
    [6.318, 20.53],  // 立夏
    [21.86, 20.54],  // 小满
    [6.5, 20.59],    // 芒种
    [22.2, 20.60],   // 夏至
    [7.928, 21.01],  // 小暑
    [23.65, 21.02],  // 大暑
    [8.35, 21.04],   // 立秋
    [23.95, 21.05],  // 处暑
    [8.44, 21.08],   // 白露
    [23.822, 21.09], // 秋分
    [9.098, 21.11],  // 寒露
    [24.218, 21.12], // 霜降
    [8.218, 21.15],  // 立冬
    [22.83, 21.16],  // 小雪
    [7.9, 21.19],    // 大雪
    [22.6, 21.20]    // 冬至
  ];

  const y = year % 100;
  // 世纪划分: 1900-1999=20世纪, 2000-2100=21世纪
  const century = year <= 1999 ? 20 : 21;

  let baseDay;

  if (century === 20) {
    baseDay = solarTermsInfo[termIndex][0];
  } else if (century === 21) {
    const century21 = [
      [5.4055, 20.12], [20.12, 20.00], [4.475, 20.08], [19.4599, 20.03],
      [6.3826, 20.31], [21.4155, 20.41], [5.59, 20.48], [20.888, 20.49],
      [6.318, 20.53], [21.86, 20.54], [6.5, 20.59], [22.20, 20.60],
      [7.928, 21.01], [23.65, 21.02], [8.35, 21.04], [23.95, 21.05],
      [8.44, 21.08], [23.822, 21.09], [9.098, 21.11], [24.218, 21.12],
      [8.218, 21.15], [22.83, 21.16], [7.9, 21.19], [22.6, 21.20]
    ];
    baseDay = century21[termIndex][0];
  } else {
    return null;
  }

  // 计算节气日期（精确到小时）
  let dayFloat = y * 0.2422 + baseDay - Math.floor(y / 4);
  let day = Math.floor(dayFloat);
  let hour = Math.floor((dayFloat - day) * 24);

  // 特殊年份修正
  const exceptions = {
    '2019_5': 1,
    '2084_0': 1,
  };
  const key = `${year}_${termIndex}`;
  if (exceptions[key]) {
    day += exceptions[key];
  }

  const month = Math.floor(termIndex / 2) + 1;
  const shiChenIndex = Math.floor((hour + 1) / 2) % 12;

  return {
    year,
    month,
    day,
    hour,
    shiChen: SHI_CHEN[shiChenIndex],
    termName: SOLAR_TERMS[termIndex],
    termDegree: SOLAR_TERM_DEGREES[termIndex]
  };
}

function getYearSolarTerms(year) {
  const terms = [];
  for (let i = 0; i < 24; i++) {
    const t = getSolarTermDate(year, i);
    if (t) terms.push(t);
  }
  return terms;
}

function getCurrentSolarTerm(year, month, day, hour = 12) {
  const terms = getYearSolarTerms(year);
  let currentTerm = null;
  let nextTerm = null;

  const inputDateTime = month * 10000 + day * 100 + hour;

  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    const tDateTime = t.month * 10000 + t.day * 100 + t.hour;

    if (tDateTime <= inputDateTime) {
      currentTerm = t;
    }
    if (tDateTime > inputDateTime && !nextTerm) {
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

module.exports = {
  solarToLunar,
  lunarToSolar,
  getSolarTermDate,
  getYearSolarTerms,
  getCurrentSolarTerm,
  getGanZhiYear,
  leapMonth,
  leapDays,
  monthDays,
  yearDays,
  TIAN_GAN,
  DI_ZHI,
  SHENGXIAO,
  SOLAR_TERMS,
  SOLAR_TERM_DEGREES,
  SHI_CHEN,
  LUNAR_MONTH_NAMES,
  LUNAR_DAY_NAMES,
  LUNAR_INFO,
  BASE_YEAR
};
