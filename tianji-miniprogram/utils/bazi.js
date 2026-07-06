const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const DI_ZHI_WUXING = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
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

const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a4d0, 0x0d150, 0x0f252,
  0x0d520
];

const BASE_YEAR = 1900;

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

function getYearGanZhi(year, month, day) {
  let effectiveYear = year;
  if (month < 2 || (month === 2 && day < 4)) {
    effectiveYear = year - 1;
  }
  const ganIndex = (effectiveYear - 4) % 10;
  const zhiIndex = (effectiveYear - 4) % 12;
  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

function getMonthGanZhi(year, month, day) {
  let effectiveYear = year;
  if (month < 2 || (month === 2 && day < 4)) {
    effectiveYear = year - 1;
  }
  const yearGanIndex = (effectiveYear - 4) % 10;

  const jieqiBounds = [
    { month: 1, day: 6, zhiIdx: 1 },
    { month: 2, day: 4, zhiIdx: 2 },
    { month: 3, day: 6, zhiIdx: 3 },
    { month: 4, day: 5, zhiIdx: 4 },
    { month: 5, day: 6, zhiIdx: 5 },
    { month: 6, day: 6, zhiIdx: 6 },
    { month: 7, day: 7, zhiIdx: 7 },
    { month: 8, day: 8, zhiIdx: 8 },
    { month: 9, day: 8, zhiIdx: 9 },
    { month: 10, day: 8, zhiIdx: 10 },
    { month: 11, day: 7, zhiIdx: 11 },
    { month: 12, day: 7, zhiIdx: 0 }
  ];

  let monthZhiIndex = 2;
  for (let i = jieqiBounds.length - 1; i >= 0; i--) {
    const b = jieqiBounds[i];
    if (month > b.month || (month === b.month && day >= b.day)) {
      monthZhiIndex = b.zhiIdx;
      break;
    }
  }

  const startGanMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const startGan = startGanMap[yearGanIndex];
  const monthOffset = (monthZhiIndex - 2 + 12) % 12;
  const monthGanIndex = (startGan + monthOffset) % 10;

  return TIAN_GAN[monthGanIndex] + DI_ZHI[monthZhiIndex];
}

function getDayGanZhi(year, month, day) {
  const baseDate = new Date(1900, 0, 1);
  const targetDate = new Date(year, month - 1, day);
  const diffDays = Math.floor((targetDate - baseDate) / 86400000);

  const offset = 10;
  const ganIndex = (diffDays + offset) % 10;
  const zhiIndex = (diffDays + offset) % 12;
  const adjGan = ganIndex >= 0 ? ganIndex : ganIndex + 10;
  const adjZhi = zhiIndex >= 0 ? zhiIndex : zhiIndex + 12;
  return TIAN_GAN[adjGan] + DI_ZHI[adjZhi];
}

function getHourGanZhi(dayGan, hour) {
  const dayGanIndex = TIAN_GAN.indexOf(dayGan);
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;

  const startGanMap = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8];
  const startGan = startGanMap[dayGanIndex];
  const hourGanIndex = (startGan + zhiIndex) % 10;

  return TIAN_GAN[hourGanIndex] + DI_ZHI[zhiIndex];
}

function calculateBazi(year, month, day, hour) {
  const yearGZ = getYearGanZhi(year, month, day);
  const monthGZ = getMonthGanZhi(year, month, day);
  const dayGZ = getDayGanZhi(year, month, day);
  const hourGZ = getHourGanZhi(dayGZ[0], hour);

  const ganList = [yearGZ[0], monthGZ[0], dayGZ[0], hourGZ[0]];
  const zhiList = [yearGZ[1], monthGZ[1], dayGZ[1], hourGZ[1]];

  const wuxing = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  ganList.forEach((gan) => {
    wuxing[TIAN_GAN_WUXING[TIAN_GAN.indexOf(gan)]]++;
  });
  zhiList.forEach((zhi) => {
    wuxing[DI_ZHI_WUXING[DI_ZHI.indexOf(zhi)]]++;
  });

  const dayMaster = dayGZ[0];
  const dayMasterWuxing = TIAN_GAN_WUXING[TIAN_GAN.indexOf(dayGZ[0])];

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
  DI_ZHI
};
