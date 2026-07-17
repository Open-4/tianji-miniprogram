const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// ============================================================
// 基础常量
// ============================================================

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const WUXING_GAN = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const WUXING_ZHI = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const WUXING_NAMES = ['金', '木', '水', '火', '土'];

const WUXING_SHENG = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
const WUXING_KE = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

// 五行对应关系
const LUCKY_COLORS = {
  '金': ['白色', '银色', '金色'],
  '木': ['绿色', '青色', '翠色'],
  '水': ['黑色', '蓝色', '深蓝'],
  '火': ['红色', '紫色', '橙色'],
  '土': ['黄色', '棕色', '咖啡色']
};

const LUCKY_DIRECTIONS = {
  '金': ['西方', '西北', '西南'],
  '木': ['东方', '东南', '东北'],
  '水': ['北方', '西北'],
  '火': ['南方', '东南'],
  '土': ['中央', '东北', '西南']
};

const LUCKY_NUMBERS = {
  '金': [4, 9],
  '木': [3, 8],
  '水': [1, 6],
  '火': [2, 7],
  '土': [5, 0]
};

// 宜忌活动库
const YI_ITEMS = {
  career: ['签约', '面试', '开业', '谈判', '合作', '求职', '竞标', '提案'],
  wealth: ['投资', '理财', '购物', '签约', '收款', '开业', '交易', '储蓄'],
  love: ['约会', '表白', '求婚', '社交', '聚会', '相亲', '旅行', '送礼'],
  health: ['运动', '养生', '冥想', '体检', '早睡', '散步', '瑜伽', '登山'],
  general: ['学习', '出行', '搬家', '祭祀', '祈福', '读书', '装修', '乔迁']
};

const JI_ITEMS = {
  career: ['争吵', '跳槽', '冲动辞职', '独断专行', '越级汇报'],
  wealth: ['赌博', '冲动消费', '借贷', '大额投资', '炫耀消费'],
  love: ['冷战', '猜疑', '翻旧账', '冲动分手', '暧昧不清'],
  health: ['熬夜', '暴饮暴食', '酗酒', '久坐不动', '过度劳累'],
  general: ['拖延', '抱怨', '急躁', '懒惰', '铺张浪费']
};

// ============================================================
// 大运计算
// ============================================================

function calculateDaYun(yearPillar, monthPillar, gender, birthYear) {
  const yearGanIndex = TIAN_GAN.indexOf(yearPillar.gan);
  const monthGanIndex = TIAN_GAN.indexOf(monthPillar.gan);
  const monthZhiIndex = DI_ZHI.indexOf(monthPillar.zhi);

  // 阳年男命/阴年女命: 顺行; 阴年男命/阳年女命: 逆行
  const isYang = yearGanIndex % 2 === 0;
  const isMale = gender === 'male';
  const forward = (isYang && isMale) || (!isYang && !isMale);

  // 起运年龄 (简化: 3-9岁起运)
  const startAge = 3 + (monthZhiIndex % 7);

  // 大运序列 (每步10年)
  const daYunList = [];
  for (let i = 1; i <= 8; i++) {
    let ganIndex, zhiIndex;
    if (forward) {
      ganIndex = (monthGanIndex + i) % 10;
      zhiIndex = (monthZhiIndex + i) % 12;
    } else {
      ganIndex = (monthGanIndex - i + 100) % 10;
      zhiIndex = (monthZhiIndex - i + 120) % 12;
    }

    const startYear = birthYear + startAge + (i - 1) * 10;
    const endYear = startYear + 9;

    daYunList.push({
      index: i,
      gan: TIAN_GAN[ganIndex],
      zhi: DI_ZHI[zhiIndex],
      pillar: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
      wuxing_gan: WUXING_GAN[ganIndex],
      wuxing_zhi: WUXING_ZHI[zhiIndex],
      startAge: startAge + (i - 1) * 10,
      endAge: startAge + i * 10 - 1,
      startYear,
      endYear,
      isCurrent: false
    });
  }

  return { daYunList, startAge, forward };
}

function getCurrentDaYun(daYunList, currentYear) {
  for (const dy of daYunList) {
    if (currentYear >= dy.startYear && currentYear <= dy.endYear) {
      dy.isCurrent = true;
      return dy;
    }
  }
  return daYunList[0];
}

// ============================================================
// 流年计算
// ============================================================

function getLiuNian(currentYear) {
  const ganIndex = (currentYear - 4) % 10;
  const zhiIndex = (currentYear - 4) % 12;
  return {
    year: currentYear,
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    pillar: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuxing_gan: WUXING_GAN[ganIndex],
    wuxing_zhi: WUXING_ZHI[zhiIndex]
  };
}

// ============================================================
// 流月计算
// ============================================================

function getLiuYue(yearGanIndex, currentMonth) {
  // 五虎遁月法
  const startGanMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const startGan = startGanMap[yearGanIndex];

  // 节气月份对应地支
  const monthZhiMap = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]; // 正月寅, 二月卯...
  const zhiIndex = monthZhiMap[currentMonth - 1];
  const monthOffset = (zhiIndex - 2 + 12) % 12;
  const ganIndex = (startGan + monthOffset) % 10;

  return {
    month: currentMonth,
    gan: TIAN_GAN[ganIndex],
    zhi: DI_ZHI[zhiIndex],
    pillar: TIAN_GAN[ganIndex] + DI_ZHI[zhiIndex],
    wuxing_gan: WUXING_GAN[ganIndex],
    wuxing_zhi: WUXING_ZHI[zhiIndex]
  };
}

// ============================================================
// 五行关系评分
// ============================================================

function getWuxingRelation(source, target) {
  if (source === target) return { type: '比和', score: 0.5 };
  if (WUXING_SHENG[source] === target) return { type: '我生', score: -0.3 };
  if (WUXING_SHENG[target] === source) return { type: '生我', score: 0.7 };
  if (WUXING_KE[source] === target) return { type: '我克', score: 0.2 };
  if (WUXING_KE[target] === source) return { type: '克我', score: -0.5 };
  return { type: '无', score: 0 };
}

// ============================================================
// 运势评分计算 (5维度)
// ============================================================

function calculateFortuneScores(bazi, daYun, liuNian, liuYue, currentDay) {
  const dayMaster = bazi.dayMaster.dayMasterWuxing;
  const isStrong = bazi.dayMaster.isStrong;

  // 基础种子
  const daySeed = currentDay.getFullYear() * 10000 + (currentDay.getMonth() + 1) * 100 + currentDay.getDate();
  const baziSeed = bazi.fourPillars.day.charCodeAt(0) * 1000 + bazi.fourPillars.day.charCodeAt(1) * 100;

  // 大运影响因子
  const daYunRelation = getWuxingRelation(daYun.wuxing_gan, dayMaster);
  const daYunBonus = daYunRelation.score * 0.3;

  // 流年影响因子
  const liuNianRelation = getWuxingRelation(liuNian.wuxing_gan, dayMaster);
  const liuNianBonus = liuNianRelation.score * 0.25;

  // 流月影响因子
  const liuYueRelation = getWuxingRelation(liuYue.wuxing_gan, dayMaster);
  const liuYueBonus = liuYueRelation.score * 0.2;

  // 日柱影响因子
  const dayBonus = Math.sin(daySeed * 0.01) * 0.15;

  const dimensions = {
    overall: { weight: 1.0, label: '整体' },
    career: { weight: 0.9, label: '事业' },
    wealth: { weight: 0.85, label: '财运' },
    love: { weight: 0.8, label: '感情' },
    health: { weight: 0.75, label: '健康' }
  };

  const scores = {};
  const dimensionBonuses = {
    overall: 0,
    career: Math.sin(daySeed * 0.07 + baziSeed * 0.03) * 0.3,
    wealth: Math.sin(daySeed * 0.11 + baziSeed * 0.05) * 0.3,
    love: Math.sin(daySeed * 0.13 + baziSeed * 0.07) * 0.3,
    health: Math.sin(daySeed * 0.17 + baziSeed * 0.11) * 0.3
  };

  for (const [key, dim] of Object.entries(dimensions)) {
    const base = 3.0;
    const dimBonus = dimensionBonuses[key];
    const raw = base + (daYunBonus + liuNianBonus + liuYueBonus + dayBonus + dimBonus) * dim.weight;
    scores[key] = Math.max(1, Math.min(5, Math.round(raw)));
  }

  return scores;
}

// ============================================================
// 幸运元素计算
// ============================================================

function calculateLuckyElements(bazi, scores, currentDay) {
  const dayMaster = bazi.dayMaster.dayMasterWuxing;
  const seed = currentDay.getDate() + currentDay.getMonth() * 31;

  // 根据喜用神选择幸运元素
  const favorable = bazi.dayMaster.favorable;
  const primaryFavorable = favorable[seed % favorable.length];

  const colors = LUCKY_COLORS[primaryFavorable] || LUCKY_COLORS[dayMaster];
  const directions = LUCKY_DIRECTIONS[primaryFavorable] || LUCKY_DIRECTIONS[dayMaster];
  const numbers = LUCKY_NUMBERS[primaryFavorable] || LUCKY_NUMBERS[dayMaster];

  return {
    luckyColor: colors[seed % colors.length],
    luckyNumber: numbers[seed % numbers.length],
    luckyDirection: directions[seed % directions.length],
    luckyElement: primaryFavorable
  };
}

// ============================================================
// 宜忌生成
// ============================================================

function generateYiJi(scores, currentDay, bazi) {
  const seed = currentDay.getDate() + bazi.fourPillars.day.charCodeAt(0);
  const yi = [];
  const ji = [];

  // 根据各维度分数选择宜忌
  const dimKeys = ['career', 'wealth', 'love', 'health', 'general'];

  dimKeys.forEach((key, idx) => {
    const score = scores[key] || scores.overall;
    const yiPool = YI_ITEMS[key] || YI_ITEMS.general;
    const jiPool = JI_ITEMS[key] || JI_ITEMS.general;

    if (score >= 4) {
      yi.push(yiPool[(seed + idx * 3) % yiPool.length]);
    }
    if (score <= 2) {
      ji.push(jiPool[(seed + idx * 5) % jiPool.length]);
    }
  });

  // 确保至少有宜有忌
  if (yi.length === 0) {
    yi.push(YI_ITEMS.general[seed % YI_ITEMS.general.length]);
  }
  if (ji.length === 0) {
    ji.push(JI_ITEMS.general[(seed + 3) % JI_ITEMS.general.length]);
  }

  return {
    yi: [...new Set(yi)].slice(0, 4),
    ji: [...new Set(ji)].slice(0, 3)
  };
}

// ============================================================
// 运势总结与建议
// ============================================================

function generateAdvice(scores, daYun, liuNian, bazi) {
  const advices = [];
  const dayMaster = bazi.dayMaster;

  // 大运建议
  if (daYun.wuxing_gan === dayMaster.favorable[0]) {
    advices.push(`当前大运${daYun.pillar}走${daYun.wuxing_gan}运，为喜用方向，宜把握机遇`);
  } else if (daYun.wuxing_gan === dayMaster.unfavorable[0]) {
    advices.push(`当前大运${daYun.pillar}为忌神方向，宜守不宜攻，稳中求进`);
  }

  // 流年建议
  const liuNianRelation = getWuxingRelation(liuNian.wuxing_gan, dayMaster.dayMasterWuxing);
  if (liuNianRelation.score > 0.3) {
    advices.push(`流年${liuNian.pillar}${liuNianRelation.type}日主，今年整体运势向好`);
  } else if (liuNianRelation.score < -0.3) {
    advices.push(`流年${liuNian.pillar}${liuNianRelation.type}日主，今年需注意${liuNian.wuxing_gan}相关事项`);
  }

  // 维度建议
  if (scores.career >= 4) advices.push('事业运旺盛，适合洽谈合作、面试求职');
  if (scores.wealth >= 4) advices.push('财运亨通，可考虑投资理财');
  if (scores.love >= 4) advices.push('桃花运旺，单身者有望遇到心仪对象');
  if (scores.health >= 4) advices.push('精力充沛，适合运动健身');
  if (scores.career <= 2) advices.push('事业方面宜低调，避免与上司冲突');
  if (scores.wealth <= 2) advices.push('财运一般，避免大额消费和投资');
  if (scores.love <= 2) advices.push('感情上需多沟通，避免误会');
  if (scores.health <= 2) advices.push('注意休息，避免过度劳累');

  if (advices.length === 0) advices.push('今日平稳，保持良好心态即可');

  return advices;
}

function getFortuneSummary(overallScore) {
  const summaries = {
    1: '今日运势偏弱，宜静不宜动，保持心态平和。',
    2: '运势平稳偏低，适合处理日常事务，不宜冒进。',
    3: '运势中等，有小有收获，把握机会。',
    4: '运势不错，贵人运旺，适合推进重要事项。',
    5: '大吉之日，万事顺遂，可大胆行动。'
  };
  return summaries[overallScore] || summaries[3];
}

// ============================================================
// 主计算函数
// ============================================================

function calculateFortune(bazi, gender, currentDate) {
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;
  const currentDay = currentDate.getDate();

  // 大运
  const daYunResult = calculateDaYun(
    { gan: bazi.pillarsDetail[0].gan, zhi: bazi.pillarsDetail[0].zhi },
    { gan: bazi.pillarsDetail[1].gan, zhi: bazi.pillarsDetail[1].zhi },
    gender,
    bazi.inputInfo.year
  );
  const currentDaYun = getCurrentDaYun(daYunResult.daYunList, currentYear);

  // 流年
  const liuNian = getLiuNian(currentYear);

  // 流月
  const yearGanIndex = TIAN_GAN.indexOf(liuNian.gan);
  const liuYue = getLiuYue(yearGanIndex, currentMonth);

  // 5维评分
  const scores = calculateFortuneScores(bazi, currentDaYun, liuNian, liuYue, currentDate);

  // 幸运元素
  const luckyElements = calculateLuckyElements(bazi, scores, currentDate);

  // 宜忌
  const yiJi = generateYiJi(scores, currentDate, bazi);

  // 建议
  const advice = generateAdvice(scores, currentDaYun, liuNian, bazi);

  return {
    scores,
    summary: getFortuneSummary(scores.overall),
    advice,
    luckyElements,
    yiJi,
    daYun: {
      current: currentDaYun,
      list: daYunResult.daYunList,
      startAge: daYunResult.startAge,
      direction: daYunResult.forward ? '顺行' : '逆行'
    },
    liuNian,
    liuYue,
    date: {
      year: currentYear,
      month: currentMonth,
      day: currentDay
    }
  };
}

// ============================================================
// 云函数入口
// ============================================================

exports.main = async (event, context) => {
  const { bazi, gender, year, month, day } = event;

  if (!bazi || !bazi.fourPillars || !bazi.dayMaster) {
    return { code: -1, message: '缺少八字数据: bazi' };
  }

  if (!gender) {
    return { code: -1, message: '缺少参数: gender (male/female)' };
  }

  const targetDate = year && month && day
    ? new Date(year, month - 1, day)
    : new Date();

  try {
    const result = calculateFortune(bazi, gender, targetDate);
    return { code: 0, data: result };
  } catch (err) {
    console.error('fortune error:', err);
    return { code: -1, message: '运势计算失败', error: err.message };
  }
};

module.exports = { calculateFortune };
