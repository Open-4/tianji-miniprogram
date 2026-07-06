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

// 简化版农历转换（实际项目需要完整万年历数据）
// 这里用简化算法做演示
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977
];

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

function getYearGanZhi(year) {
  const ganIndex = (year - 4) % 10;
  const zhiIndex = (year - 4) % 12;
  return TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex];
}

function getMonthGanZhi(year, month) {
  const yearGan = (year - 4) % 10;
  const baseGan = (yearGan * 2 + month) % 10;
  const baseZhi = (month + 1) % 12;
  return TIAN_GAN[baseGan] + DI_ZHI[baseZhi];
}

function getDayGanZhi(year, month, day) {
  const baseDate = new Date(1900, 0, 1);
  const targetDate = new Date(year, month - 1, day);
  const diffDays = Math.floor((targetDate - baseDate) / (1000 * 60 * 60 * 24));
  const ganIndex = (diffDays + 0) % 10;
  const zhiIndex = (diffDays + 0) % 12;
  return TIAN_GAN[ganIndex >= 0 ? ganIndex : ganIndex + 10] + DI_ZHI[zhiIndex >= 0 ? zhiIndex : zhiIndex + 12];
}

function getHourGanZhi(hour) {
  const zhiIndex = Math.floor((hour + 1) / 2) % 12;
  return TIAN_GAN[zhiIndex % 10] + DI_ZHI[zhiIndex];
}

function calculateBazi(year, month, day, hour) {
  const yearGZ = getYearGanZhi(year);
  const monthGZ = getMonthGanZhi(year, month);
  const dayGZ = getDayGanZhi(year, month, day);
  const hourGZ = getHourGanZhi(hour);

  const ganList = [yearGZ[0], monthGZ[0], dayGZ[0], hourGZ[0]];
  const zhiList = [yearGZ[1], monthGZ[1], dayGZ[1], hourGZ[1]];

  const wuxing = { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 };
  ganList.forEach((gan, i) => {
    wuxing[TIAN_GAN_WUXING[TIAN_GAN.indexOf(gan)]]++;
  });
  zhiList.forEach((zhi) => {
    wuxing[DI_ZHI_WUXING[DI_ZHI.indexOf(zhi)]]++;
  });

  const dayMaster = yearGZ[0];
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
    dayMaster: dayGZ[0],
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
  TIAN_GAN,
  DI_ZHI
};
