const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// ============================================================
// 基础常量表
// ============================================================

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const WUXING_GAN = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const WUXING_ZHI = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const WUXING_NAMES = ['金', '木', '水', '火', '土'];

// 地支藏干 (每个地支包含的天干)
const DIZHI_CANGGAN = {
  '子': ['癸'],
  '丑': ['己', '癸', '辛'],
  '寅': ['甲', '丙', '戊'],
  '卯': ['乙'],
  '辰': ['戊', '乙', '癸'],
  '巳': ['丙', '庚', '戊'],
  '午': ['丁', '己'],
  '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'],
  '酉': ['辛'],
  '戌': ['戊', '辛', '丁'],
  '亥': ['壬', '甲']
};

// 纳音五行表 (六十甲子纳音)
const NAYIN = {
  '甲子': '海中金', '乙丑': '海中金',
  '丙寅': '炉中火', '丁卯': '炉中火',
  '戊辰': '大林木', '己巳': '大林木',
  '庚午': '路旁土', '辛未': '路旁土',
  '壬申': '剑锋金', '癸酉': '剑锋金',
  '甲戌': '山头火', '乙亥': '山头火',
  '丙子': '涧下水', '丁丑': '涧下水',
  '戊寅': '城头土', '己卯': '城头土',
  '庚辰': '白蜡金', '辛巳': '白蜡金',
  '壬午': '杨柳木', '癸未': '杨柳木',
  '甲申': '泉中水', '乙酉': '泉中水',
  '丙戌': '屋上土', '丁亥': '屋上土',
  '戊子': '霹雳火', '己丑': '霹雳火',
  '庚寅': '松柏木', '辛卯': '松柏木',
  '壬辰': '长流水', '癸巳': '长流水',
  '甲午': '砂石金', '乙未': '砂石金',
  '丙申': '山下火', '丁酉': '山下火',
  '戊戌': '平地木', '己亥': '平地木',
  '庚子': '壁上土', '辛丑': '壁上土',
  '壬寅': '金箔金', '癸卯': '金箔金',
  '甲辰': '覆灯火', '乙巳': '覆灯火',
  '丙午': '天河水', '丁未': '天河水',
  '戊申': '大驿土', '己酉': '大驿土',
  '庚戌': '钗钏金', '辛亥': '钗钏金',
  '壬子': '桑柘木', '癸丑': '桑柘木',
  '甲寅': '大溪水', '乙卯': '大溪水',
  '丙辰': '沙中土', '丁巳': '沙中土',
  '戊午': '天上火', '己未': '天上火',
  '庚申': '石榴木', '辛酉': '石榴木',
  '壬戌': '大海水', '癸亥': '大海水'
};

// 五行相生相克
const WUXING_SHENG = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
const WUXING_KE = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

// 星座
const XINGZUO_TABLE = [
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

// 节气定月表 (以节气为月份分界)
// 月份地支: 寅=正月, 卯=二月, ...
// 节气: 立春→寅月, 惊蛰→卯月, 清明→辰月, 立夏→巳月, 芒种→午月, 小暑→未月
//        立秋→申月, 白露→酉月, 寒露→戌月, 立冬→亥月, 大雪→子月, 小寒→丑月
const JIEQI_MONTH_START = [
  { term: '小寒', month: 12, zhi: '丑' },
  { term: '立春', month: 1, zhi: '寅' },
  { term: '惊蛰', month: 2, zhi: '卯' },
  { term: '清明', month: 3, zhi: '辰' },
  { term: '立夏', month: 4, zhi: '巳' },
  { term: '芒种', month: 5, zhi: '午' },
  { term: '小暑', month: 6, zhi: '未' },
  { term: '立秋', month: 7, zhi: '申' },
  { term: '白露', month: 8, zhi: '酉' },
  { term: '寒露', month: 9, zhi: '戌' },
  { term: '立冬', month: 10, zhi: '亥' },
  { term: '大雪', month: 11, zhi: '子' }
];

// ============================================================
// 五行对应关系
// ============================================================

const WUXING_COLORS = { '金': '白色', '木': '绿色', '水': '黑色', '火': '红色', '土': '黄色' };
const WUXING_DIRECTIONS = { '金': '西方', '木': '东方', '水': '北方', '火': '南方', '土': '中央' };
const WUXING_NUMBERS = { '金': [4, 9], '木': [3, 8], '水': [1, 6], '火': [2, 7], '土': [5, 0] };
const WUXING_SEASONS = { '金': '秋', '木': '春', '水': '冬', '火': '夏', '土': '四季末' };

// ============================================================
// 核心计算函数
// ============================================================

function getXingzuo(month, day) {
  for (const z of XINGZUO_TABLE) {
    if ((month === z.start[0] && day >= z.start[1]) || (month === z.end[0] && day <= z.end[1])) {
      return z.name;
    }
  }
  return '摩羯座';
}

function getShengxiao(year) {
  return SHENGXIAO[(year - 4) % 12];
}

// 年柱计算 (以立春为年份分界，简化处理用农历月份)
function getYearPillar(year, month, day) {
  // 简化：如果月份在立春前(约2月4日)，年柱按上一年算
  let effectiveYear = year;
  if (month < 2 || (month === 2 && day < 4)) {
    effectiveYear = year - 1;
  }
  const ganIndex = (effectiveYear - 4) % 10;
  const zhiIndex = (effectiveYear - 4) % 12;
  return {
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    pillar: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuxing_gan: WUXING_GAN[ganIndex],
    wuxing_zhi: WUXING_ZHI[zhiIndex],
    nayin: NAYIN[TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex]],
    effectiveYear
  };
}

// 五虎遁月法 - 根据年干推算正月天干
function getMonthGanStart(yearGanIndex) {
  // 甲己之年丙作首，乙庚之岁戊为头
  // 丙辛之年寻庚上，丁壬壬寅顺水流
  // 戊癸之年甲寅始
  const startGanMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0]; // 甲→丙, 乙→戊, ...
  return startGanMap[yearGanIndex];
}

// 月柱计算 (以节气定月)
function getMonthPillar(yearGanIndex, solarMonth, solarDay) {
  // 确定节气月份
  let monthZhiIndex;
  let lunarMonth = solarMonth;

  // 节气分界简化处理
  const jieqiBounds = [
    { month: 1, day: 6, zhiIdx: 1 },   // 小寒→丑月(12)
    { month: 2, day: 4, zhiIdx: 2 },   // 立春→寅月(1)
    { month: 3, day: 6, zhiIdx: 3 },   // 惊蛰→卯月(2)
    { month: 4, day: 5, zhiIdx: 4 },   // 清明→辰月(3)
    { month: 5, day: 6, zhiIdx: 5 },   // 立夏→巳月(4)
    { month: 6, day: 6, zhiIdx: 6 },   // 芒种→午月(5)
    { month: 7, day: 7, zhiIdx: 7 },   // 小暑→未月(6)
    { month: 8, day: 8, zhiIdx: 8 },   // 立秋→申月(7)
    { month: 9, day: 8, zhiIdx: 9 },   // 白露→酉月(8)
    { month: 10, day: 8, zhiIdx: 10 }, // 寒露→戌月(9)
    { month: 11, day: 7, zhiIdx: 11 }, // 立冬→亥月(10)
    { month: 12, day: 7, zhiIdx: 0 }   // 大雪→子月(11)
  ];

  monthZhiIndex = 2; // 默认寅月
  for (let i = jieqiBounds.length - 1; i >= 0; i--) {
    const b = jieqiBounds[i];
    if (solarMonth > b.month || (solarMonth === b.month && solarDay >= b.day)) {
      monthZhiIndex = b.zhiIdx;
      break;
    }
  }

  // 五虎遁月法推算月干
  const startGan = getMonthGanStart(yearGanIndex);
  const monthOffset = (monthZhiIndex - 2 + 12) % 12; // 寅月为起点偏移
  const monthGanIndex = (startGan + monthOffset) % 10;

  return {
    gan: TIAN_GAN[monthGanIndex],
    zhi: DI_ZHI[monthZhiIndex],
    pillar: TIAN_GAN[monthGanIndex] + DI_ZHI[monthZhiIndex],
    wuxing_gan: WUXING_GAN[monthGanIndex],
    wuxing_zhi: WUXING_ZHI[monthZhiIndex],
    nayin: NAYIN[TIAN_GAN[monthGanIndex] + DI_ZHI[monthZhiIndex]],
    lunarMonth: monthZhiIndex === 2 ? 1 : (monthZhiIndex + 10) % 12 || 12
  };
}

// 日柱计算
function getDayPillar(year, month, day) {
  const baseDate = new Date(1900, 0, 1); // 1900-01-01 为甲子日(简化基准)
  const targetDate = new Date(year, month - 1, day);
  const diffDays = Math.floor((targetDate - baseDate) / 86400000);

  // 1900-01-01 是甲子日 (干支序号0)
  // 实际1900-01-01是庚子日，这里用已知偏移修正
  // 1900-01-01 实际干支: 甲戌日 (序号10)
  const offset = 10;
  const ganIndex = (diffDays + offset) % 10;
  const zhiIndex = (diffDays + offset) % 12;
  const adjGan = ganIndex >= 0 ? ganIndex : ganIndex + 10;
  const adjZhi = zhiIndex >= 0 ? zhiIndex : zhiIndex + 12;

  return {
    gan: TIAN_GAN[adjGan],
    zhi: DI_ZHI[adjZhi],
    pillar: TIAN_GAN[adjGan] + DI_ZHI[adjZhi],
    wuxing_gan: WUXING_GAN[adjGan],
    wuxing_zhi: WUXING_ZHI[adjZhi],
    nayin: NAYIN[TIAN_GAN[adjGan] + DI_ZHI[adjZhi]]
  };
}

// 五鼠遁元法 - 根据日干推算时干
function getHourGanStart(dayGanIndex) {
  // 甲己还加甲，乙庚丙作初
  // 丙辛从戊起，丁壬庚子居
  // 戊癸壬子头
  const startGanMap = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8];
  return startGanMap[dayGanIndex];
}

// 时柱计算
function getHourPillar(dayGanIndex, hour) {
  // 时辰地支: 23-1子, 1-3丑, 3-5寅, ...
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;

  // 五鼠遁元法推算时干
  const startGan = getHourGanStart(dayGanIndex);
  const hourGanIndex = (startGan + zhiIndex) % 10;

  return {
    gan: TIAN_GAN[hourGanIndex],
    zhi: DI_ZHI[zhiIndex],
    pillar: TIAN_GAN[hourGanIndex] + DI_ZHI[zhiIndex],
    wuxing_gan: WUXING_GAN[hourGanIndex],
    wuxing_zhi: WUXING_ZHI[zhiIndex],
    nayin: NAYIN[TIAN_GAN[hourGanIndex] + DI_ZHI[zhiIndex]],
    hourName: getHourName(zhiIndex)
  };
}

function getHourName(zhiIndex) {
  const names = ['子时(23-1)', '丑时(1-3)', '寅时(3-5)', '卯时(5-7)', '辰时(7-9)', '巳时(9-11)',
                 '午时(11-13)', '未时(13-15)', '申时(15-17)', '酉时(17-19)', '戌时(19-21)', '亥时(21-23)'];
  return names[zhiIndex];
}

// ============================================================
// 五行分析
// ============================================================

function calculateWuxing(pillars) {
  const count = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  const details = [];

  // 统计天干地支五行
  const allElements = [];
  pillars.forEach(p => {
    allElements.push({ type: '天干', element: p.wuxing_gan, source: p.gan });
    allElements.push({ type: '地支', element: p.wuxing_zhi, source: p.zhi });
    count[p.wuxing_gan]++;
    count[p.wuxing_zhi]++;
  });

  // 统计藏干五行
  const cangGanCount = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  pillars.forEach(p => {
    const cangGanList = DIZHI_CANGGAN[p.zhi] || [];
    cangGanList.forEach(gan => {
      const wx = WUXING_GAN[TIAN_GAN.indexOf(gan)];
      cangGanCount[wx]++;
    });
  });

  const total = count['金'] + count['木'] + count['水'] + count['火'] + count['土'];
  const percentage = {};
  WUXING_NAMES.forEach(wx => {
    percentage[wx] = total > 0 ? Math.round(count[wx] / total * 100) : 0;
  });

  const missing = WUXING_NAMES.filter(wx => count[wx] === 0);
  const strongest = WUXING_NAMES.reduce((a, b) => count[a] >= count[b] ? a : b);
  const weakest = WUXING_NAMES.reduce((a, b) => count[a] <= count[b] ? a : b);

  return {
    count,
    percentage,
    cangGanCount,
    missing,
    strongest,
    weakest,
    total
  };
}

// 日主分析
function analyzeDayMaster(dayPillar, wuxingResult) {
  const dayMaster = dayPillar.gan;
  const dayMasterWuxing = dayPillar.wuxing_gan;

  // 生我者: 印星 (生我)
  const yinStar = Object.keys(WUXING_SHENG).find(k => WUXING_SHENG[k] === dayMasterWuxing);
  // 我生者: 食伤
  const shiShang = WUXING_SHENG[dayMasterWuxing];
  // 克我者: 官杀
  const guanSha = Object.keys(WUXING_KE).find(k => WUXING_KE[k] === dayMasterWuxing);
  // 我克者: 财星
  const caiXing = WUXING_KE[dayMasterWuxing];

  // 判断日主强弱 (简化算法)
  const selfCount = wuxingResult.count[dayMasterWuxing] + wuxingResult.cangGanCount[dayMasterWuxing];
  const supportCount = wuxingResult.count[yinStar] + wuxingResult.cangGanCount[yinStar];
  const totalSupport = selfCount + supportCount;
  const isStrong = totalSupport >= wuxingResult.total / 2;

  // 喜用神 (简化)
  let favorable, unfavorable;
  if (isStrong) {
    favorable = [shiShang, caiXing, guanSha];
    unfavorable = [dayMasterWuxing, yinStar];
  } else {
    favorable = [dayMasterWuxing, yinStar];
    unfavorable = [shiShang, caiXing, guanSha];
  }

  return {
    dayMaster,
    dayMasterWuxing,
    strength: isStrong ? '偏强' : '偏弱',
    isStrong,
    favorable, // 喜用神
    unfavorable, // 忌神
    tenGods: {
      biJian: dayMasterWuxing, // 比肩 (同我者)
      yinXing: yinStar, // 印星 (生我者)
      shiShang: shiShang, // 食伤 (我生者)
      caiXing: caiXing, // 财星 (我克者)
      guanSha: guanSha // 官杀 (克我者)
    },
    favorableColors: favorable.map(wx => WUXING_COLORS[wx]),
    favorableDirections: favorable.map(wx => WUXING_DIRECTIONS[wx]),
    favorableNumbers: favorable.flatMap(wx => WUXING_NUMBERS[wx])
  };
}

// ============================================================
// 主计算函数
// ============================================================

function calculateBazi(year, month, day, hour) {
  const yearPillar = getYearPillar(year, month, day);
  const yearGanIndex = TIAN_GAN.indexOf(yearPillar.gan);

  const monthPillar = getMonthPillar(yearGanIndex, month, day);
  const dayPillar = getDayPillar(year, month, day);
  const dayGanIndex = TIAN_GAN.indexOf(dayPillar.gan);
  const hourPillar = getHourPillar(dayGanIndex, hour);

  const pillars = [yearPillar, monthPillar, dayPillar, hourPillar];
  const wuxingResult = calculateWuxing(pillars);
  const dayMasterAnalysis = analyzeDayMaster(dayPillar, wuxingResult);

  const effectiveYear = yearPillar.effectiveYear;
  const zodiac = getShengxiao(effectiveYear);
  const xingzuo = getXingzuo(month, day);
  const yearNayin = yearPillar.nayin;

  return {
    fourPillars: {
      year: yearPillar.pillar,
      month: monthPillar.pillar,
      day: dayPillar.pillar,
      hour: hourPillar.pillar
    },
    pillarsDetail: pillars.map(p => ({
      gan: p.gan,
      zhi: p.zhi,
      pillar: p.pillar,
      wuxing_gan: p.wuxing_gan,
      wuxing_zhi: p.wuxing_zhi,
      nayin: p.nayin,
      canggan: DIZHI_CANGGAN[p.zhi]
    })),
    wuxing: {
      count: wuxingResult.count,
      percentage: wuxingResult.percentage,
      cangganCount: wuxingResult.cangGanCount,
      missing: wuxingResult.missing,
      strongest: wuxingResult.strongest,
      weakest: wuxingResult.weakest
    },
    dayMaster: dayMasterAnalysis,
    zodiac,
    xingzuo,
    yearNayin,
    hourName: hourPillar.hourName,
    inputInfo: { year, month, day, hour }
  };
}

// ============================================================
// 云函数入口
// ============================================================

exports.main = async (event, context) => {
  const { year, month, day, hour } = event;

  if (!year || !month || !day || hour === undefined) {
    return { code: -1, message: '缺少参数: year, month, day, hour' };
  }

  if (year < 1900 || year > 2100) {
    return { code: -1, message: '仅支持1900-2100年' };
  }

  if (hour < 0 || hour > 23) {
    return { code: -1, message: 'hour参数范围: 0-23' };
  }

  try {
    const result = calculateBazi(year, month, day, hour);
    return { code: 0, data: result };
  } catch (err) {
    console.error('bazi error:', err);
    return { code: -1, message: '八字计算失败', error: err.message };
  }
};

// 导出供其他云函数引用
module.exports = { calculateBazi, TIAN_GAN, DI_ZHI, WUXING_GAN, WUXING_ZHI, NAYIN };
