/**
 * 天机 - 八字计算引擎（服务端完整版）
 * 路径: cloud/functions/bazi/bazi-engine.js
 * 负责人: 后端小算
 * 依赖: wanianli/calendar-engine（完整万年历+节气计算）
 */

const calendarEngine = require('../wanianli/calendar-engine');

// ============================================================
// 基础数据表
// ============================================================

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const DI_ZHI_WUXING = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const TIAN_GAN_YINYANG = ['阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴', '阳', '阴'];
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

// 地支藏干表
const DI_ZHI_CANG_GAN = {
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

// 星座查询表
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

// 60甲子纳音表
const NA_YIN_TABLE = [
  '海中金', '海中金', '炉中火', '炉中火', '大林木', '大林木',
  '路旁土', '路旁土', '剑锋金', '剑锋金', '山头火', '山头火',
  '涧下水', '涧下水', '城头土', '城头土', '白蜡金', '白蜡金',
  '杨柳木', '杨柳木', '泉中水', '泉中水', '屋上土', '屋上土',
  '霹雳火', '霹雳火', '松柏木', '松柏木', '长流水', '长流水',
  '砂石金', '砂石金', '山下火', '山下火', '平地木', '平地木',
  '壁上土', '壁上土', '金箔金', '金箔金', '覆灯火', '覆灯火',
  '天河水', '天河水', '大驿土', '大驿土', '钗钏金', '钗钏金',
  '桑柘木', '桑柘木', '大溪水', '大溪水', '沙中土', '沙中土',
  '天上火', '天上火', '石榴木', '石榴木', '大海水', '大海水'
];

// 五行相生相克
const WUXING_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
const WUXING_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

// 日主性格特质
const DAY_MASTER_TRAITS = {
  '甲': { element: '木', trait: '领导力强，正直果断，有开拓精神', strength: '坚韧不拔', weakness: '过于刚直' },
  '乙': { element: '木', trait: '温和灵活，善于变通，有艺术天赋', strength: '适应力强', weakness: '优柔寡断' },
  '丙': { element: '火', trait: '热情开朗，光明磊落，有感染力', strength: '积极向上', weakness: '急躁冲动' },
  '丁': { element: '火', trait: '细腻敏感，洞察力强，有文艺气质', strength: '心思缜密', weakness: '多愁善感' },
  '戊': { element: '土', trait: '稳重踏实，包容力强，有责任感', strength: '可靠守信', weakness: '固执保守' },
  '己': { element: '土', trait: '温和包容，善于协调，有耐心', strength: '善解人意', weakness: '缺乏主见' },
  '庚': { element: '金', trait: '刚毅果断，讲义气，有决断力', strength: '坚强果断', weakness: '过于强硬' },
  '辛': { element: '金', trait: '精致优雅，有品味，追求完美', strength: '精益求精', weakness: '挑剔苛刻' },
  '壬': { element: '水', trait: '聪明智慧，善于思考，有远见', strength: '机智灵活', weakness: '变化无常' },
  '癸': { element: '水', trait: '温柔内敛，直觉敏锐，有灵性', strength: '洞察力强', weakness: '情绪化' }
};

// ============================================================
// 四柱计算
// ============================================================

function getZodiac(month, day) {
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

// 年柱（以立春为界）
function getYearPillar(year, month, day) {
  const lichun = calendarEngine.getSolarTermDate(year, 2);
  let baziYear = year;
  if (lichun) {
    const beforeLichun = (month < lichun.month) || (month === lichun.month && day < lichun.day);
    if (beforeLichun) baziYear--;
  }
  const ganIndex = ((baziYear - 4) % 10 + 10) % 10;
  const zhiIndex = ((baziYear - 4) % 12 + 12) % 12;
  return {
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    ganIndex,
    zhiIndex,
    baziYear
  };
}

// 月柱（以节气为界）
function getMonthPillar(year, month, day) {
  const yearPillar = getYearPillar(year, month, day);
  const baziYear = yearPillar.baziYear;

  // 节气对确定月支
  const jieQiPairs = [
    { jie: 2, qi: 3, zhi: 2 },   // 立春/雨水 → 寅
    { jie: 4, qi: 5, zhi: 3 },   // 惊蛰/春分 → 卯
    { jie: 6, qi: 7, zhi: 4 },   // 清明/谷雨 → 辰
    { jie: 8, qi: 9, zhi: 5 },   // 立夏/小满 → 巳
    { jie: 10, qi: 11, zhi: 6 }, // 芒种/夏至 → 午
    { jie: 12, qi: 13, zhi: 7 }, // 小暑/大暑 → 未
    { jie: 14, qi: 15, zhi: 8 }, // 立秋/处暑 → 申
    { jie: 16, qi: 17, zhi: 9 }, // 白露/秋分 → 酉
    { jie: 18, qi: 19, zhi: 10 },// 寒露/霜降 → 戌
    { jie: 20, qi: 21, zhi: 11 },// 立冬/小雪 → 亥
    { jie: 22, qi: 23, zhi: 0 }, // 大雪/冬至 → 子
    { jie: 0, qi: 1, zhi: 1 }    // 小寒/大寒 → 丑
  ];

  let monthZhiIndex = 1;

  for (const pair of jieQiPairs) {
    const jieDate = calendarEngine.getSolarTermDate(year, pair.jie);
    const qiDate = calendarEngine.getSolarTermDate(year, pair.qi);
    if (jieDate && qiDate) {
      const jieTime = jieDate.month * 100 + jieDate.day;
      const qiTime = qiDate.month * 100 + qiDate.day;
      const inputTime = month * 100 + day;
      if (inputTime >= jieTime && inputTime < qiTime) {
        monthZhiIndex = pair.zhi;
        break;
      }
    }
  }

  // 五虎遁月法
  const yearGanIndex = yearPillar.ganIndex;
  const baseGanMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const baseGan = baseGanMap[yearGanIndex];
  const monthGanIndex = (baseGan + (monthZhiIndex - 2 + 12) % 12) % 10;

  return {
    full: TIAN_GAN[monthGanIndex] + DI_ZHI[monthZhiIndex],
    gan: TIAN_GAN[monthGanIndex],
    zhi: DI_ZHI[monthZhiIndex],
    ganIndex: monthGanIndex,
    zhiIndex: monthZhiIndex
  };
}

// 日柱
function getDayPillar(year, month, day) {
  const baseDate = Date.UTC(1900, 0, 1);
  const targetDate = Date.UTC(year, month - 1, day);
  const diffDays = Math.floor((targetDate - baseDate) / 86400000);
  // 1900-01-01 = 甲戌日: 甲=0, 戌=10
  const ganIndex = ((diffDays % 10) + 10) % 10;
  const zhiIndex = ((diffDays + 10) % 12 + 12) % 12;
  return {
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    ganIndex,
    zhiIndex
  };
}

// 时柱
function getHourPillar(dayGanIndex, hour) {
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;
  // 五虎遁时法
  const baseGanMap = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8];
  const baseGan = baseGanMap[dayGanIndex];
  const ganIndex = (baseGan + zhiIndex) % 10;
  return {
    full: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    ganIndex,
    zhiIndex
  };
}

// 纳音
function getJiaZiIndex(ganIndex, zhiIndex) {
  for (let i = 0; i < 60; i++) {
    if (i % 10 === ganIndex && i % 12 === zhiIndex) return i;
  }
  return 0;
}

function getNaYin(ganIndex, zhiIndex) {
  return NA_YIN_TABLE[getJiaZiIndex(ganIndex, zhiIndex)];
}

// ============================================================
// 五行分析
// ============================================================

function calculateWuXing(fourPillars) {
  const wuxing = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  const pillars = [fourPillars.year, fourPillars.month, fourPillars.day, fourPillars.hour];

  for (const p of pillars) {
    if (!p) continue;
    const ganWx = TIAN_GAN_WUXING[TIAN_GAN.indexOf(p.gan)];
    const zhiWx = DI_ZHI_WUXING[DI_ZHI.indexOf(p.zhi)];
    if (ganWx) wuxing[ganWx]++;
    if (zhiWx) wuxing[zhiWx]++;
  }

  const total = Object.values(wuxing).reduce((a, b) => a + b, 0);
  const percentage = {};
  for (const wx of Object.keys(wuxing)) {
    percentage[wx] = total > 0 ? Math.round(wuxing[wx] / total * 100) : 0;
  }

  const missing = Object.keys(wuxing).filter(k => wuxing[k] === 0);
  return { count: wuxing, percentage, missing, total };
}

// 藏干五行（更精细）
function calculateCangGanWuXing(fourPillars) {
  const wuxing = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  const pillars = [fourPillars.year, fourPillars.month, fourPillars.day, fourPillars.hour];

  for (const p of pillars) {
    if (!p) continue;
    const cangGan = DI_ZHI_CANG_GAN[p.zhi] || [];
    for (const gan of cangGan) {
      const wx = TIAN_GAN_WUXING[TIAN_GAN.indexOf(gan)];
      if (wx) wuxing[wx]++;
    }
  }

  const total = Object.values(wuxing).reduce((a, b) => a + b, 0);
  const percentage = {};
  for (const wx of Object.keys(wuxing)) {
    percentage[wx] = total > 0 ? Math.round(wuxing[wx] / total * 100) : 0;
  }
  return { count: wuxing, percentage };
}

// ============================================================
// 日主分析
// ============================================================

function analyzeDayMaster(dayPillar, wuxingResult) {
  const dayGan = dayPillar.gan;
  const dayGanIndex = TIAN_GAN.indexOf(dayGan);
  const dayWuxing = TIAN_GAN_WUXING[dayGanIndex];
  const dayYinYang = TIAN_GAN_YINYANG[dayGanIndex];

  // 生我、我生、克我、我克
  const shengWo = Object.keys(WUXING_SHENG).find(k => WUXING_SHENG[k] === dayWuxing);
  const woSheng = WUXING_SHENG[dayWuxing];
  const keWo = Object.keys(WUXING_KE).find(k => WUXING_KE[k] === dayWuxing);
  const woKe = WUXING_KE[dayWuxing];

  const helpCount = (wuxingResult.count[dayWuxing] || 0) + (wuxingResult.count[shengWo] || 0);
  const drainCount = (wuxingResult.count[woSheng] || 0) + (wuxingResult.count[woKe] || 0) + (wuxingResult.count[keWo] || 0);

  let strength;
  if (helpCount > drainCount + 1) strength = '偏旺';
  else if (helpCount > drainCount) strength = '略旺';
  else if (helpCount === drainCount) strength = '中和';
  else if (drainCount > helpCount + 1) strength = '偏弱';
  else strength = '略弱';

  let xiYong;
  if (strength.includes('旺')) {
    xiYong = { xi: woSheng, yong: woKe, description: `日主偏旺，喜${woSheng}泄身，${woKe}耗身` };
  } else if (strength.includes('弱')) {
    xiYong = { xi: dayWuxing, yong: shengWo, description: `日主偏弱，喜${dayWuxing}帮身，${shengWo}生身` };
  } else {
    xiYong = { xi: woSheng, yong: woKe, description: `日主中和，喜${woSheng}泄秀，${woKe}制衡` };
  }

  return {
    dayGan,
    dayWuxing,
    yinYang: dayYinYang,
    strength,
    helpCount,
    drainCount,
    xiYong,
    shengWo,
    woSheng,
    keWo,
    woKe
  };
}

// 十神
function getShiShen(dayGanIndex, otherGanIndex) {
  const dayWx = TIAN_GAN_WUXING[dayGanIndex];
  const otherWx = TIAN_GAN_WUXING[otherGanIndex];
  const sameYY = TIAN_GAN_YINYANG[dayGanIndex] === TIAN_GAN_YINYANG[otherGanIndex];

  if (dayWx === otherWx) return sameYY ? '比肩' : '劫财';
  if (WUXING_SHENG[dayWx] === otherWx) return sameYY ? '食神' : '伤官';
  if (WUXING_KE[dayWx] === otherWx) return sameYY ? '偏财' : '正财';
  if (WUXING_KE[otherWx] === dayWx) return sameYY ? '七杀' : '正官';
  if (WUXING_SHENG[otherWx] === dayWx) return sameYY ? '偏印' : '正印';
  return '未知';
}

// ============================================================
// 主计算入口
// ============================================================

function calculateBazi(birthInfo) {
  const { year, month, day, hour = 12, calendarType = 'solar' } = birthInfo;

  if (!year || !month || !day) {
    throw new Error('缺少必要的出生信息');
  }
  if (year < 1900 || year > 2100) {
    throw new Error('仅支持1900-2100年');
  }

  let solarYear = year, solarMonth = month, solarDay = day;

  // 农历输入先转公历
  if (calendarType === 'lunar') {
    const solar = calendarEngine.lunarToSolar(year, month, day, birthInfo.isLeap || false);
    if (solar.error) throw new Error(solar.error);
    solarYear = solar.solarYear;
    solarMonth = solar.solarMonth;
    solarDay = solar.solarDay;
  }

  // 四柱计算
  const yearPillar = getYearPillar(solarYear, solarMonth, solarDay);
  const monthPillar = getMonthPillar(solarYear, solarMonth, solarDay);
  const dayPillar = getDayPillar(solarYear, solarMonth, solarDay);
  const hourPillar = getHourPillar(dayPillar.ganIndex, hour);

  const fourPillars = { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar };

  // 农历信息
  const lunarInfo = calendarEngine.solarToLunar(solarYear, solarMonth, solarDay);

  // 五行分析
  const wuxing = calculateWuXing(fourPillars);
  const cangGanWuxing = calculateCangGanWuXing(fourPillars);

  // 日主分析
  const dayMasterAnalysis = analyzeDayMaster(dayPillar, wuxing);

  // 纳音
  const naYin = {
    year: getNaYin(yearPillar.ganIndex, yearPillar.zhiIndex),
    month: getNaYin(monthPillar.ganIndex, monthPillar.zhiIndex),
    day: getNaYin(dayPillar.ganIndex, dayPillar.zhiIndex),
    hour: getNaYin(hourPillar.ganIndex, hourPillar.zhiIndex)
  };

  // 生肖星座
  const shengxiao = getShengxiao(yearPillar.baziYear);
  const xingzuo = getZodiac(solarMonth, solarDay);

  // 十神
  const shiShen = {
    year: getShiShen(dayPillar.ganIndex, yearPillar.ganIndex),
    month: getShiShen(dayPillar.ganIndex, monthPillar.ganIndex),
    hour: getShiShen(dayPillar.ganIndex, hourPillar.ganIndex)
  };

  // 藏干
  const cangGan = {
    year: DI_ZHI_CANG_GAN[yearPillar.zhi] || [],
    month: DI_ZHI_CANG_GAN[monthPillar.zhi] || [],
    day: DI_ZHI_CANG_GAN[dayPillar.zhi] || [],
    hour: DI_ZHI_CANG_GAN[hourPillar.zhi] || []
  };

  // 日主性格
  const traits = DAY_MASTER_TRAITS[dayPillar.gan] || { trait: '未知', strength: '未知', weakness: '未知' };

  // 当前节气
  const jieQi = calendarEngine.getCurrentSolarTerm(solarYear, solarMonth, solarDay);

  // 格式化输出
  const formatPillar = (p) => ({ full: p.full, gan: p.gan, zhi: p.zhi });

  return {
    birthInfo: {
      solar: { year: solarYear, month: solarMonth, day: solarDay, hour },
      lunar: {
        year: lunarInfo.lunarYear,
        month: lunarInfo.lunarMonth,
        day: lunarInfo.lunarDay,
        isLeap: lunarInfo.isLeap,
        monthName: lunarInfo.monthName,
        dayName: lunarInfo.dayName
      },
      calendarType
    },
    fourPillars: {
      year: formatPillar(yearPillar),
      month: formatPillar(monthPillar),
      day: formatPillar(dayPillar),
      hour: formatPillar(hourPillar)
    },
    fiveElements: wuxing,
    cangGanWuxing,
    cangGan,
    dayMaster: {
      gan: dayMasterAnalysis.dayGan,
      element: dayMasterAnalysis.dayWuxing,
      yinYang: dayMasterAnalysis.yinYang,
      strength: dayMasterAnalysis.strength,
      trait: traits.trait,
      strengthDesc: traits.strength,
      weaknessDesc: traits.weakness,
      xiYong: dayMasterAnalysis.xiYong
    },
    naYin,
    shengxiao,
    westernZodiac: xingzuo,
    shiShen,
    missingElements: wuxing.missing,
    jieQi,
    baziString: `${yearPillar.full} ${monthPillar.full} ${dayPillar.full} ${hourPillar.full}`
  };
}

// 生成八字解读文本
function generateBaziReading(baziResult) {
  const dm = baziResult.dayMaster;
  const wx = baziResult.fiveElements;
  const readings = [];

  readings.push(`日主${dm.gan}${dm.element}，${dm.yinYang}命，${dm.strength}。`);
  readings.push(`${dm.trait}。优势：${dm.strengthDesc}；注意：${dm.weaknessDesc}。`);
  readings.push(dm.xiYong.description + '。');

  if (baziResult.missingElements.length > 0) {
    readings.push(`五行缺${baziResult.missingElements.join('、')}，建议在日常生活中适当补充。`);
  }

  const maxWx = Object.entries(wx.count).sort((a, b) => b[1] - a[1])[0];
  if (maxWx && maxWx[1] >= 3) {
    const traitMap = { '金': '果断刚毅', '木': '仁慈正直', '水': '聪慧灵活', '火': '热情礼貌', '土': '厚重诚信' };
    readings.push(`${maxWx[0]}气最旺（${wx.percentage[maxWx[0]]}%），性格中${traitMap[maxWx[0]] || '平衡'}特质明显。`);
  }

  return readings;
}

// 计算五行喜忌
function calculateWuXingXiJi(baziResult) {
  const dm = baziResult.dayMaster;
  return {
    xiYong: dm.xiYong.xi,
    yongShen: dm.xiYong.yong,
    jiShen: dm.strength.includes('旺') ? dm.element : WUXING_SHENG[dm.element],
    description: dm.xiYong.description
  };
}

module.exports = {
  calculateBazi,
  generateBaziReading,
  calculateWuXingXiJi,
  getZodiac,
  getShengxiao,
  getYearPillar,
  getMonthPillar,
  getDayPillar,
  getHourPillar,
  getNaYin,
  analyzeDayMaster,
  calculateWuXing,
  calculateCangGanWuXing,
  getShiShen,
  TIAN_GAN,
  DI_ZHI,
  TIAN_GAN_WUXING,
  DI_ZHI_WUXING,
  SHENGXIAO,
  NA_YIN_TABLE,
  WUXING_SHENG,
  WUXING_KE,
  DI_ZHI_CANG_GAN,
  DAY_MASTER_TRAITS
};
