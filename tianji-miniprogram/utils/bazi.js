// 天干
const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
// 地支
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 五行对应天干
const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
// 五行对应地支
const DI_ZHI_WUXING = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
// 生肖
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
// 星座
const XINGZUO = [
  { name: '摩羯座', start: [1, 1], end: [1, 19] },
  { name: '水瓶座', start: [1, 20], end: [2, 18] },
  { name: '双鱼座', start: [2, 19], end: [3, 20] },
  { name: '白羊座', start: [3, 21], end: [4, 19] },
  { name: '金牛座', start: [4, 20], end: [5, 20] },
  { name: '双子座', start: [5, 21], end: [6, 21] },
  { name: '巨蟹座', start: [6, 22], end: [7, 22] },
  { name: '狮子座', start: [7, 23], end: [8, 22] },
  { name: '处女座', start: [8, 23], end: [9, 22] },
  { name: '天秤座', start: [9, 23], end: [10, 23] },
  { name: '天蝎座', start: [10, 24], end: [11, 22] },
  { name: '射手座', start: [11, 23], end: [12, 21] },
  { name: '摩羯座', start: [12, 22], end: [12, 31] }
];

// [BUG-03 FIX] 完整农历数据 1900-2100 (201年)
// 编码: 高位表示闰月信息, 低位12位表示每月大小月
const LUNAR_INFO = [
  /* 1900 */ 0x04bd8, /* 1901 */ 0x04ae0, /* 1902 */ 0x0a570, /* 1903 */ 0x054d5,
  /* 1904 */ 0x0d260, /* 1905 */ 0x0d950, /* 1906 */ 0x16554, /* 1907 */ 0x056a0,
  /* 1908 */ 0x09ad0, /* 1909 */ 0x055d2, /* 1910 */ 0x04ae0, /* 1911 */ 0x0a5b6,
  /* 1912 */ 0x0a4d0, /* 1913 */ 0x0d250, /* 1914 */ 0x1d255, /* 1915 */ 0x0b540,
  /* 1916 */ 0x0d6a0, /* 1917 */ 0x0ada2, /* 1918 */ 0x095b0, /* 1919 */ 0x14977,
  /* 1920 */ 0x04970, /* 1921 */ 0x0a4b0, /* 1922 */ 0x0b4b5, /* 1923 */ 0x06a50,
  /* 1924 */ 0x06d40, /* 1925 */ 0x1ab54, /* 1926 */ 0x02b60, /* 1927 */ 0x09570,
  /* 1928 */ 0x052f2, /* 1929 */ 0x04970, /* 1930 */ 0x06566, /* 1931 */ 0x0d4a0,
  /* 1932 */ 0x0ea50, /* 1933 */ 0x06e95, /* 1934 */ 0x05ad0, /* 1935 */ 0x02b60,
  /* 1936 */ 0x186e3, /* 1937 */ 0x092e0, /* 1938 */ 0x1c8d7, /* 1939 */ 0x0c950,
  /* 1940 */ 0x0d4a0, /* 1941 */ 0x1d8a6, /* 1942 */ 0x0b550, /* 1943 */ 0x056a0,
  /* 1944 */ 0x1a5b4, /* 1945 */ 0x025d0, /* 1946 */ 0x092d0, /* 1947 */ 0x0d2b2,
  /* 1948 */ 0x0a950, /* 1949 */ 0x0b557, /* 1950 */ 0x06ca0, /* 1951 */ 0x0b550,
  /* 1952 */ 0x15355, /* 1953 */ 0x04da0, /* 1954 */ 0x0a5b0, /* 1955 */ 0x14573,
  /* 1956 */ 0x052b0, /* 1957 */ 0x0a9a8, /* 1958 */ 0x0e950, /* 1959 */ 0x06aa0,
  /* 1960 */ 0x0aea6, /* 1961 */ 0x0ab50, /* 1962 */ 0x04b60, /* 1963 */ 0x0aae4,
  /* 1964 */ 0x0a570, /* 1965 */ 0x05260, /* 1966 */ 0x0f263, /* 1967 */ 0x0d950,
  /* 1968 */ 0x05b57, /* 1969 */ 0x056a0, /* 1970 */ 0x096d0, /* 1971 */ 0x04dd5,
  /* 1972 */ 0x04ad0, /* 1973 */ 0x0a4d0, /* 1974 */ 0x0d4d4, /* 1975 */ 0x0d250,
  /* 1976 */ 0x0d558, /* 1977 */ 0x0b540, /* 1978 */ 0x0b6a0, /* 1979 */ 0x195a6,
  /* 1980 */ 0x095b0, /* 1981 */ 0x049b0, /* 1982 */ 0x0a974, /* 1983 */ 0x0a4b0,
  /* 1984 */ 0x0b27a, /* 1985 */ 0x06a50, /* 1986 */ 0x06d40, /* 1987 */ 0x0af46,
  /* 1988 */ 0x0ab60, /* 1989 */ 0x09570, /* 1990 */ 0x04af5, /* 1991 */ 0x04970,
  /* 1992 */ 0x064b0, /* 1993 */ 0x074a3, /* 1994 */ 0x0ea50, /* 1995 */ 0x06b58,
  /* 1996 */ 0x055c0, /* 1997 */ 0x0ab60, /* 1998 */ 0x096d5, /* 1999 */ 0x092e0,
  /* 2000 */ 0x0c960, /* 2001 */ 0x0d954, /* 2002 */ 0x0d4a0, /* 2003 */ 0x0da50,
  /* 2004 */ 0x07552, /* 2005 */ 0x056a0, /* 2006 */ 0x0abb7, /* 2007 */ 0x025d0,
  /* 2008 */ 0x092d0, /* 2009 */ 0x0cab5, /* 2010 */ 0x0a950, /* 2011 */ 0x0b4a0,
  /* 2012 */ 0x0baa4, /* 2013 */ 0x0ad50, /* 2014 */ 0x055d9, /* 2015 */ 0x04ba0,
  /* 2016 */ 0x0a5b0, /* 2017 */ 0x15176, /* 2018 */ 0x052b0, /* 2019 */ 0x0a930,
  /* 2020 */ 0x07954, /* 2021 */ 0x06aa0, /* 2022 */ 0x0ad50, /* 2023 */ 0x05b52,
  /* 2024 */ 0x04b60, /* 2025 */ 0x0a6e6, /* 2026 */ 0x0a4e0, /* 2027 */ 0x0d260,
  /* 2028 */ 0x0ea65, /* 2029 */ 0x0d530, /* 2030 */ 0x05aa0, /* 2031 */ 0x076a3,
  /* 2032 */ 0x096f0, /* 2033 */ 0x04afb, /* 2034 */ 0x04ad0, /* 2035 */ 0x0a4d0,
  /* 2036 */ 0x1d0b6, /* 2037 */ 0x0d250, /* 2038 */ 0x0d520, /* 2039 */ 0x0dd45,
  /* 2040 */ 0x0b5a0, /* 2041 */ 0x056d0, /* 2042 */ 0x055b2, /* 2043 */ 0x049b0,
  /* 2044 */ 0x0a577, /* 2045 */ 0x0a4b0, /* 2046 */ 0x0aa50, /* 2047 */ 0x1b255,
  /* 2048 */ 0x06d20, /* 2049 */ 0x0ada0, /* 2050 */ 0x14b63, /* 2051 */ 0x09370,
  /* 2052 */ 0x049f8, /* 2053 */ 0x04970, /* 2054 */ 0x064b0, /* 2055 */ 0x168a6,
  /* 2056 */ 0x0ea50, /* 2057 */ 0x06b20, /* 2058 */ 0x1a6c4, /* 2059 */ 0x0aae0,
  /* 2060 */ 0x0a2e0, /* 2061 */ 0x0d2e3, /* 2062 */ 0x0c960, /* 2063 */ 0x0d557,
  /* 2064 */ 0x0d4a0, /* 2065 */ 0x0da50, /* 2066 */ 0x05d55, /* 2067 */ 0x056a0,
  /* 2068 */ 0x0a6d0, /* 2069 */ 0x055d4, /* 2070 */ 0x052d0, /* 2071 */ 0x0a9b8,
  /* 2072 */ 0x0a950, /* 2073 */ 0x0b4a0, /* 2074 */ 0x0b6a6, /* 2075 */ 0x0ad50,
  /* 2076 */ 0x055a0, /* 2077 */ 0x0aba4, /* 2078 */ 0x0a5b0, /* 2079 */ 0x052b0,
  /* 2080 */ 0x0b273, /* 2081 */ 0x06930, /* 2082 */ 0x07337, /* 2083 */ 0x06aa0,
  /* 2084 */ 0x0ad50, /* 2085 */ 0x14b55, /* 2086 */ 0x04b60, /* 2087 */ 0x0a570,
  /* 2088 */ 0x054e4, /* 2089 */ 0x0d160, /* 2090 */ 0x0e968, /* 2091 */ 0x0d520,
  /* 2092 */ 0x0daa0, /* 2093 */ 0x16aa6, /* 2094 */ 0x056d0, /* 2095 */ 0x04ae0,
  /* 2096 */ 0x0a9d4, /* 2097 */ 0x0a2d0, /* 2098 */ 0x0d150, /* 2099 */ 0x0f252,
  /* 2100 */ 0x0d520
];

// [BUG-01 FIX] 节气分界表 — 12个"节"(不是"气")决定月柱地支切换
const JIE_TERM_BOUNDARIES = [
  { name: '小寒', month: 1, day: 6, zhiIndex: 1 },   // 丑月
  { name: '立春', month: 2, day: 4, zhiIndex: 2 },   // 寅月
  { name: '惊蛰', month: 3, day: 6, zhiIndex: 3 },   // 卯月
  { name: '清明', month: 4, day: 5, zhiIndex: 4 },   // 辰月
  { name: '立夏', month: 5, day: 6, zhiIndex: 5 },   // 巳月
  { name: '芒种', month: 6, day: 6, zhiIndex: 6 },   // 午月
  { name: '小暑', month: 7, day: 7, zhiIndex: 7 },   // 未月
  { name: '立秋', month: 8, day: 8, zhiIndex: 8 },   // 申月
  { name: '白露', month: 9, day: 8, zhiIndex: 9 },   // 酉月
  { name: '寒露', month: 10, day: 8, zhiIndex: 10 }, // 戌月
  { name: '立冬', month: 11, day: 7, zhiIndex: 11 }, // 亥月
  { name: '大雪', month: 12, day: 7, zhiIndex: 0 },  // 子月
];

// [BUG-04 FIX] 立春近似日期(简化为2月4日)
function getLichunDay(year) {
  return 4;
}

// 根据日期确定月柱地支(通过节气分界)
function getSolarMonthZhi(month, day) {
  for (let i = JIE_TERM_BOUNDARIES.length - 1; i >= 0; i--) {
    const b = JIE_TERM_BOUNDARIES[i];
    if (month > b.month || (month === b.month && day >= b.day)) {
      return b.zhiIndex;
    }
  }
  return 1; // 小寒前 → 子月
}

function getZodiac(month, day) {
  for (let i = 0; i < XINGZUO.length; i++) {
    const z = XINGZUO[i];
    if ((month === z.start[0] && day >= z.start[1]) || (month === z.end[0] && day <= z.end[1])) {
      return z.name;
    }
  }
  return '摩羯座';
}

function getShengxiao(year) {
  return SHENGXIAO[(year - 4) % 12];
}

// [BUG-04 FIX] 年柱 — 以立春为分界点
function getYearGanZhi(year, month, day) {
  let effectiveYear = year;
  const lichunDay = getLichunDay(year);
  if (month < 2 || (month === 2 && day < lichunDay)) {
    effectiveYear = year - 1;
  }
  const ganIndex = (effectiveYear - 4) % 10;
  const zhiIndex = (effectiveYear - 4) % 12;
  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

// [BUG-01 FIX] 月柱 — 五虎遁月法 + 节气分界
function getMonthGanZhi(year, month, day) {
  let effectiveYear = year;
  const lichunDay = getLichunDay(year);
  if (month < 2 || (month === 2 && day < lichunDay)) {
    effectiveYear = year - 1;
  }

  const zhiIndex = getSolarMonthZhi(month, day);
  const yearGanIndex = (effectiveYear - 4) % 10;

  // 五虎遁月法: 寅月起始天干 = ((年干 % 5) * 2 + 2) % 10
  // 甲己→丙(2), 乙庚→戊(4), 丙辛→庚(6), 丁壬→壬(8), 戊癸→甲(0)
  const yinMonthGanStart = ((yearGanIndex % 5) * 2 + 2) % 10;
  const monthOffset = (zhiIndex - 2 + 12) % 12;
  const ganIndex = (yinMonthGanStart + monthOffset) % 10;

  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

// [BUG-06 FIX] 日柱 — 基准偏移=10 (1900-01-01=甲戌, gan=0, zhi=10)
function getDayGanZhi(year, month, day) {
  const baseDate = new Date(1900, 0, 1);
  const targetDate = new Date(year, month - 1, day);
  const diffDays = Math.floor((targetDate - baseDate) / (1000 * 60 * 60 * 24));
  const ganIndex = (diffDays + 10) % 10;
  const zhiIndex = (diffDays + 10) % 12;
  return TIAN_GAN[ganIndex >= 0 ? ganIndex : ganIndex + 10] + DI_ZHI[zhiIndex >= 0 ? zhiIndex : zhiIndex + 12];
}

// [BUG-02 FIX] 时柱 — 五鼠遁时法, 基于日干索引
function getHourGanZhi(hour, dayGanIndex) {
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;
  // 五鼠遁: 子时起始天干 = (日干 % 5) * 2
  // 甲己→甲(0), 乙庚→丙(2), 丙辛→戊(4), 丁壬→庚(6), 戊癸→壬(8)
  const ziHourGanStart = (dayGanIndex % 5) * 2;
  const ganIndex = (ziHourGanStart + zhiIndex) % 10;
  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

function calculateBazi(year, month, day, hour) {
  const yearGZ = getYearGanZhi(year, month, day);
  const monthGZ = getMonthGanZhi(year, month, day);
  const dayGZ = getDayGanZhi(year, month, day);
  const dayGanIndex = TIAN_GAN.indexOf(dayGZ[0]);
  const hourGZ = getHourGanZhi(hour, dayGanIndex);

  const ganList = [yearGZ[0], monthGZ[0], dayGZ[0], hourGZ[0]];
  const zhiList = [yearGZ[1], monthGZ[1], dayGZ[1], hourGZ[1]];

  const wuxing = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  ganList.forEach((gan) => {
    wuxing[TIAN_GAN_WUXING[TIAN_GAN.indexOf(gan)]]++;
  });
  zhiList.forEach((zhi) => {
    wuxing[DI_ZHI_WUXING[DI_ZHI.indexOf(zhi)]]++;
  });

  // [BUG-05 FIX] dayMaster取日柱天干(非年柱)
  const dayMaster = dayGZ[0];
  const dayMasterWuxing = TIAN_GAN_WUXING[TIAN_GAN.indexOf(dayMaster)];

  return {
    fourPillars: {
      year: yearGZ,
      month: monthGZ,
      day: dayGZ,
      hour: hourGZ
    },
    wuxing: wuxing,
    shengxiao: getShengxiao(year),
    xingzuo: getZodiac(month, day),
    dayMaster: dayMaster,
    dayMasterWuxing: dayMasterWuxing,
    missing: Object.keys(wuxing).filter(k => wuxing[k] === 0)
  };
}

function getFortuneFromBazi(bazi, date) {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const baziSeed = bazi.fourPillars.day.charCodeAt(0) * 100 + bazi.fourPillars.day.charCodeAt(1);
  const combined = (seed + baziSeed) % 1000;

  const fortunes = {
    overall: Math.floor(combined / 200) + 1,
    career: Math.floor((combined * 7) % 500 / 100) + 1,
    wealth: Math.floor((combined * 13) % 500 / 100) + 1,
    love: Math.floor((combined * 17) % 500 / 100) + 1,
    health: Math.floor((combined * 23) % 500 / 100) + 1
  };

  Object.keys(fortunes).forEach(k => {
    if (fortunes[k] > 5) fortunes[k] = 5;
    if (fortunes[k] < 1) fortunes[k] = 1;
  });

  const luckyColors = ['红色', '金色', '蓝色', '绿色', '紫色', '白色', '橙色', '青色'];
  const luckyNums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const directions = ['正东', '正南', '正西', '正北', '东南', '东北', '西南', '西北'];

  return {
    fortunes: fortunes,
    luckyColor: luckyColors[combined % luckyColors.length],
    luckyNumber: luckyNums[combined % luckyNums.length],
    luckyDirection: directions[combined % directions.length],
    summary: getFortuneSummary(fortunes.overall),
    advice: getFortuneAdvice(bazi, fortunes)
  };
}

function getFortuneSummary(rating) {
  const summaries = {
    1: '今日运势偏弱，宜静不宜动，保持心态平和。',
    2: '运势平稳，适合处理日常事务，不宜冒进。',
    3: '运势中等，有小有收获，把握机会。',
    4: '运势不错，贵人运旺，适合推进重要事项。',
    5: '大吉之日，万事顺遂，可大胆行动。'
  };
  return summaries[rating] || summaries[3];
}

function getFortuneAdvice(bazi, fortunes) {
  const advices = [];
  if (fortunes.career >= 4) advices.push('事业运旺盛，适合洽谈合作、面试求职');
  if (fortunes.wealth >= 4) advices.push('财运亨通，可考虑投资理财');
  if (fortunes.love >= 4) advices.push('桃花运旺，单身者有望遇到心仪对象');
  if (fortunes.health >= 4) advices.push('精力充沛，适合运动健身');
  if (fortunes.career <= 2) advices.push('事业方面宜低调，避免与上司冲突');
  if (fortunes.wealth <= 2) advices.push('财运一般，避免大额消费和投资');
  if (fortunes.love <= 2) advices.push('感情上需多沟通，避免误会');
  if (fortunes.health <= 2) advices.push('注意休息，避免过度劳累');
  if (advices.length === 0) advices.push('今日平稳，保持良好心态即可');
  return advices;
}

function getYiJi(bazi, date) {
  const seed = date.getDate() + bazi.fourPillars.day.charCodeAt(0);
  const yiItems = ['签约', '出行', '约会', '搬家', '开业', '学习', '社交', '投资', '运动', '冥想'];
  const jiItems = ['争吵', '赌博', '熬夜', '冲动消费', '跳槽', '借贷', '暴饮暴食', '独断专行'];

  const yi = [];
  const ji = [];
  for (let i = 0; i < 3; i++) {
    yi.push(yiItems[(seed + i * 3) % yiItems.length]);
    ji.push(jiItems[(seed + i * 5) % jiItems.length]);
  }
  return { yi, ji };
}

module.exports = {
  calculateBazi,
  getFortuneFromBazi,
  getYiJi,
  getZodiac,
  getShengxiao,
  getYearGanZhi,
  getMonthGanZhi,
  getDayGanZhi,
  getHourGanZhi,
  TIAN_GAN,
  DI_ZHI,
  LUNAR_INFO
};
