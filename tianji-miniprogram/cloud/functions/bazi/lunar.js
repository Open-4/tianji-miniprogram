/**
 * 天机 - 万年历模块
 * 支持 1900-2100 年农历与公历互转、节气计算、闰月处理
 * 负责人: 后端小算
 */

// ===== 基础数据 =====

// 天干
const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
// 地支
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 生肖
const SHENG_XIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
// 五行（天干）
const WU_XING_GAN = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
// 五行（地支）
const WU_XING_ZHI = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
// 纳音
const NA_YIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火',
  '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土',
  '霹雳火', '松柏木', '长流水', '砂石金', '山下火', '平地木',
  '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金',
  '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'
];

// 农历每月天数数据（1900-2100）
// 每个元素是一个24位二进制数：
// bit23: 闰月天数(0=29天, 1=30天)
// bit22-19: 闰月月份(0=无闰月)
// bit18-1: 12个月的大小月(1=30天, 0=29天)
// bit0: 保留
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
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0, // 2050-2059
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, // 2060-2069
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, // 2070-2079
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, // 2080-2089
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a4d0, 0x0d150, 0x0f252, // 2090-2099
  0x0d520  // 2100
];

// 24节气名称
const JIE_QI_NAMES = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
  '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
];

// ===== 工具函数 =====

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

// 获取农历年每月天数
function getLunarMonthDays(year, month) {
  return (LUNAR_INFO[year - 1900] & (0x10000 >> month)) ? 30 : 29;
}

// 获取农历年总天数
function getLunarYearDays(year) {
  let sum = 348; // 12个月 * 29天
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    if (LUNAR_INFO[year - 1900] & i) sum += 1;
  }
  return sum + getLeapDays(year);
}

// 获取闰月天数
function getLeapDays(year) {
  if (getLeapMonth(year)) {
    return (LUNAR_INFO[year - 1900] & 0x10000) ? 30 : 29;
  }
  return 0;
}

// 获取闰月月份
function getLeapMonth(year) {
  return LUNAR_INFO[year - 1900] & 0xf;
}

// ===== 公历转农历 =====

function solarToLunar(sYear, sMonth, sDay) {
  // 基准日期：1900年1月31日 = 农历1900年正月初一
  const baseDate = new Date(1900, 0, 31);
  const targetDate = new Date(sYear, sMonth - 1, sDay);

  let offset = Math.floor((targetDate - baseDate) / 86400000);

  let lunarYear = 1900;
  let lunarMonth = 1;
  let lunarDay = 1;
  let isLeap = false;

  // 计算农历年
  let yearDays = 0;
  for (lunarYear = 1900; lunarYear < 2101 && offset > 0; lunarYear++) {
    yearDays = getLunarYearDays(lunarYear);
    offset -= yearDays;
  }
  if (offset < 0) {
    offset += yearDays;
    lunarYear--;
  }

  // 计算农历月
  let leap = getLeapMonth(lunarYear);
  let monthDays = 0;
  for (lunarMonth = 1; lunarMonth < 13 && offset > 0; lunarMonth++) {
    // 闰月
    if (leap > 0 && lunarMonth === (leap + 1) && !isLeap) {
      --lunarMonth;
      isLeap = true;
      monthDays = getLeapDays(lunarYear);
    } else {
      monthDays = getLunarMonthDays(lunarYear, lunarMonth);
    }

    if (isLeap && lunarMonth === (leap + 1)) {
      isLeap = false;
    }

    offset -= monthDays;
  }

  if (offset < 0) {
    offset += monthDays;
    --lunarMonth;
  }

  lunarDay = offset + 1;

  return {
    year: lunarYear,
    month: lunarMonth,
    day: lunarDay,
    isLeap: isLeap,
    yearGanZhi: getYearGanZhi(lunarYear),
    monthGanZhi: getMonthGanZhi(lunarYear, lunarMonth, isLeap),
    dayGanZhi: getDayGanZhi(sYear, sMonth, sDay)
  };
}

// ===== 农历转公历 =====

function lunarToSolar(lYear, lMonth, lDay, isLeap = false) {
  const baseDate = new Date(1900, 0, 31);
  let offset = 0;

  // 累加年份天数
  for (let year = 1900; year < lYear; year++) {
    offset += getLunarYearDays(year);
  }

  // 累加月份天数
  let leap = getLeapMonth(lYear);
  for (let month = 1; month < lMonth; month++) {
    offset += getLunarMonthDays(lYear, month);
    if (month === leap) {
      offset += getLeapDays(lYear);
    }
  }

  // 如果是闰月，加上前面所有月的天数
  if (isLeap && leap === lMonth) {
    offset += getLunarMonthDays(lYear, lMonth);
  }

  offset += lDay - 1;

  const solarDate = new Date(baseDate.getTime() + offset * 86400000);
  return {
    year: solarDate.getFullYear(),
    month: solarDate.getMonth() + 1,
    day: solarDate.getDate()
  };
}

// ===== 干支计算 =====

// 年干支（以立春为界，简化版以农历正月初一为界）
function getYearGanZhi(lunarYear) {
  const ganIndex = (lunarYear - 4) % 10;
  const zhiIndex = (lunarYear - 4) % 12;
  return {
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuXing: WU_XING_GAN[ganIndex],
    shengXiao: SHENG_XIAO[zhiIndex],
    naYin: NA_YIN[((ganIndex % 5) * 6 + Math.floor(zhiIndex / 2)) % 30]
  };
}

// 月干支
function getMonthGanZhi(lunarYear, lunarMonth, isLeap) {
  const yearGanIndex = (lunarYear - 4) % 10;
  // 月干起法：甲己之年丙作首，乙庚之岁戊为头...
  const monthGanStart = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0]; // 丙戊庚壬甲...
  const ganIndex = (monthGanStart[yearGanIndex] + lunarMonth - 1) % 10;
  const zhiIndex = (lunarMonth + 1) % 12; // 寅月为正月
  return {
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuXing: WU_XING_GAN[ganIndex]
  };
}

// 日干支（基于已知基准日推算）
function getDayGanZhi(sYear, sMonth, sDay) {
  // 基准：1900年1月1日 = 甲戌日
  const baseDate = new Date(1900, 0, 1);
  const targetDate = new Date(sYear, sMonth - 1, sDay);
  const offset = Math.floor((targetDate - baseDate) / 86400000);

  const ganIndex = ((offset % 10) + 10) % 10; // 甲=0
  const zhiIndex = ((offset % 12) + 12) % 12; // 戌=10, 甲戌日

  // 1900年1月1日是甲戌日：甲=0, 戌=10
  const actualGan = (ganIndex + 0) % 10;
  const actualZhi = (zhiIndex + 10) % 12;

  return {
    gan: TIAN_GAN[actualGan],
    zhi: DI_ZHI[actualZhi],
    full: TIAN_GAN[actualGan] + DI_ZHI[actualZhi],
    wuXing: WU_XING_GAN[actualGan]
  };
}

// 时干支
function getHourGanZhi(dayGan, hour) {
  // 时辰地支
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;
  // 时干起法：甲己还加甲，乙庚丙作初...
  const ganIndexMap = { '甲': 0, '乙': 2, '丙': 4, '丁': 6, '戊': 8, '己': 0, '庚': 2, '辛': 4, '壬': 6, '癸': 8 };
  const startGan = ganIndexMap[dayGan] || 0;
  const ganIndex = (startGan + zhiIndex) % 10;

  return {
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuXing: WU_XING_GAN[ganIndex]
  };
}

// ===== 节气计算（简化版，基于已知节气日期表） =====

// 节气数据：每年24个节气的公历日期（简化，实际应使用天文算法）
// 这里使用近似公式计算
function getJieQiDate(year, jieQiIndex) {
  // 简化计算：使用平均节气间隔
  const baseDates = {
    0: [1, 6],   // 小寒 1月6日左右
    1: [1, 20],  // 大寒
    2: [2, 4],   // 立春
    3: [2, 19],  // 雨水
    4: [3, 6],   // 惊蛰
    5: [3, 21],  // 春分
    6: [4, 5],   // 清明
    7: [4, 20],  // 谷雨
    8: [5, 6],   // 立夏
    9: [5, 21],  // 小满
    10: [6, 6],  // 芒种
    11: [6, 21], // 夏至
    12: [7, 7],  // 小暑
    13: [7, 23], // 大暑
    14: [8, 8],  // 立秋
    15: [8, 23], // 处暑
    16: [9, 8],  // 白露
    17: [9, 23], // 秋分
    18: [10, 8], // 寒露
    19: [10, 23],// 霜降
    20: [11, 7], // 立冬
    21: [11, 22],// 小雪
    22: [12, 7], // 大雪
    23: [12, 22] // 冬至
  };

  const [month, day] = baseDates[jieQiIndex] || [1, 1];
  // 年份修正（简化）
  const yearOffset = Math.floor((year - 2000) * 0.25);
  const adjustedDay = day + yearOffset;

  return new Date(year, month - 1, adjustedDay);
}

// 获取某日期所在的节气
function getCurrentJieQi(sYear, sMonth, sDay) {
  const targetDate = new Date(sYear, sMonth - 1, sDay);

  for (let i = 0; i < 24; i++) {
    const jieQiDate = getJieQiDate(sYear, i);
    const nextJieQiDate = getJieQiDate(sYear, (i + 1) % 24);

    if (targetDate >= jieQiDate && targetDate < nextJieQiDate) {
      return {
        name: JIE_QI_NAMES[i],
        index: i,
        date: jieQiDate
      };
    }
  }

  return { name: JIE_QI_NAMES[0], index: 0, date: getJieQiDate(sYear, 0) };
}

// ===== 星座计算 =====

function getWesternZodiac(month, day) {
  const dv = month * 100 + day;
  if (dv >= 1222) return '摩羯座';
  if (dv >= 1122) return '射手座';
  if (dv >= 1024) return '天蝎座';
  if (dv >= 923)  return '天秤座';
  if (dv >= 823)  return '处女座';
  if (dv >= 723)  return '狮子座';
  if (dv >= 622)  return '巨蟹座';
  if (dv >= 521)  return '双子座';
  if (dv >= 420)  return '金牛座';
  if (dv >= 321)  return '白羊座';
  if (dv >= 219)  return '双鱼座';
  if (dv >= 120)  return '水瓶座';
  return '摩羯座';
}

// ===== 导出 =====

module.exports = {
  // 基础数据
  TIAN_GAN,
  DI_ZHI,
  SHENG_XIAO,
  WU_XING_GAN,
  WU_XING_ZHI,
  NA_YIN,
  JIE_QI_NAMES,

  // 转换函数
  solarToLunar,
  lunarToSolar,

  // 干支计算
  getYearGanZhi,
  getMonthGanZhi,
  getDayGanZhi,
  getHourGanZhi,

  // 节气
  getJieQiDate,
  getCurrentJieQi,

  // 星座
  getWesternZodiac,

  // 工具
  isLeapYear,
  getLunarMonthDays,
  getLunarYearDays,
  getLeapDays,
  getLeapMonth
};
