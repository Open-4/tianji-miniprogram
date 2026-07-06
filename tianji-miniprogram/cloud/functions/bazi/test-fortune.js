// 天机 - 每日运势算法测试（含大运/流年/流月）
// 运行: node test-fortune.js

const baziEngine = require('./bazi-engine');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    console.log(`  ✗ ${message}`);
  }
}

// 准备测试数据：先计算一个八字
const baziResult = baziEngine.calculateBazi({ year: 1990, month: 6, day: 15, hour: 10 });

// 模拟运势计算（从 index.js 中提取的核心逻辑）
function calculateEnhancedFortune(baziData, dateStr) {
  const date = dateStr ? new Date(dateStr) : new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const dayPillar = baziData.fourPillars.day;
  const dayElement = baziData.dayMaster ? baziData.dayMaster.element : '木';

  const seed = hashCode(dayPillar.full + dateStr);

  // 大运计算
  const dayun = calculateDayun(baziData, year);

  // 流年
  const liunianElement = getYearElement(year);
  const liunianScore = getElementInteraction(liunianElement, dayElement);

  // 流月
  const liuyueElement = getMonthElement(month);
  const liuyueScore = getElementInteraction(liuyueElement, dayElement);

  const baseScores = {
    overall: (seed % 5) + 1,
    career: ((seed * 7) % 5) + 1,
    wealth: ((seed * 13) % 5) + 1,
    love: ((seed * 17) % 5) + 1,
    health: ((seed * 23) % 5) + 1
  };

  const dayunModifier = dayun.score || 0;
  const liunianModifier = liunianScore;
  const liuyueModifier = liuyueScore;

  const fortunes = {};
  for (const key of Object.keys(baseScores)) {
    let score = baseScores[key] + dayunModifier * 0.3 + liunianModifier * 0.4 + liuyueModifier * 0.3;
    score = Math.max(1, Math.min(5, Math.round(score)));
    fortunes[key] = score;
  }

  const luckyColors = ['红色', '黄色', '绿色', '蓝色', '白色', '紫色', '金色', '橙色'];
  const directions = ['正东', '正南', '正西', '正北', '东南', '东北', '西南', '西北'];

  return {
    date: dateStr,
    fortunes,
    luckyColor: luckyColors[seed % luckyColors.length],
    luckyNumber: (seed % 9) + 1,
    luckyDirection: directions[seed % directions.length],
    dayun: {
      pillar: dayun.pillar,
      element: dayun.element,
      score: dayun.score,
      description: `当前大运${dayun.pillar}，${dayun.element}运${dayun.score > 0 ? '旺' : dayun.score < 0 ? '弱' : '平'}`
    },
    liunian: {
      year,
      element: liunianElement,
      score: liunianScore,
      description: `${year}年${liunianElement}年`
    },
    liuyue: {
      month,
      element: liuyueElement,
      score: liuyueScore,
      description: `${month}月${liuyueElement}月`
    },
    summary: getFortuneSummary(fortunes.overall),
    yi: getYiItems(seed),
    ji: getJiItems(seed)
  };
}

function calculateDayun(baziData, currentYear) {
  const birthYear = baziData.birthInfo ? baziData.birthInfo.solar.year : currentYear;
  const monthPillar = baziData.fourPillars.month;

  const startAge = 5 + (birthYear % 5);
  const dayunIndex = Math.floor((currentYear - birthYear) / 10);

  const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];

  const monthGanIndex = TIAN_GAN.indexOf(monthPillar.gan);
  const monthZhiIndex = DI_ZHI.indexOf(monthPillar.zhi);

  const dayunGanIndex = (monthGanIndex + dayunIndex + 10) % 10;
  const dayunZhiIndex = (monthZhiIndex + dayunIndex + 12) % 12;

  const dayunPillar = TIAN_GAN[dayunGanIndex] + DI_ZHI[dayunZhiIndex];
  const dayunElement = TIAN_GAN_WUXING[dayunGanIndex];
  const dayElement = baziData.dayMaster ? baziData.dayMaster.element : '木';

  const score = getElementInteraction(dayunElement, dayElement);

  return { pillar: dayunPillar, element: dayunElement, index: dayunIndex, score };
}

function getYearElement(year) {
  const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  return TIAN_GAN_WUXING[(year - 4) % 10];
}

function getMonthElement(month) {
  const map = { 1: '土', 2: '木', 3: '木', 4: '木', 5: '火', 6: '火', 7: '火', 8: '土', 9: '金', 10: '金', 11: '水', 12: '水' };
  return map[month] || '土';
}

function getElementInteraction(e1, e2) {
  const SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  const KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  if (e1 === e2) return 0.5;
  if (SHENG[e1] === e2) return 1;
  if (SHENG[e2] === e1) return 1.5;
  if (KE[e1] === e2) return -0.5;
  if (KE[e2] === e1) return -1;
  return 0;
}

function getFortuneSummary(rating) {
  const s = { 1: '偏弱', 2: '平稳', 3: '中等', 4: '不错', 5: '大吉' };
  return s[rating] || '中等';
}

function getYiItems(seed) {
  const items = ['签约', '出行', '约会', '搬家', '开业', '学习', '社交', '投资', '运动', '冥想'];
  return [items[(seed) % items.length], items[(seed + 3) % items.length], items[(seed + 6) % items.length]];
}

function getJiItems(seed) {
  const items = ['争吵', '赌博', '熬夜', '冲动消费', '跳槽', '借贷', '暴饮暴食', '独断专行'];
  return [items[(seed) % items.length], items[(seed + 5) % items.length], items[(seed + 10) % items.length]];
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// ============================================================
console.log('\n=== 1. 运势基础结构测试 ===');
// ============================================================

const fortune = calculateEnhancedFortune(baziResult, '2026-07-06');
assert(fortune.fortunes, '运势评分有值');
assert(fortune.fortunes.overall >= 1 && fortune.fortunes.overall <= 5, '整体运势1-5范围');
assert(fortune.fortunes.career >= 1 && fortune.fortunes.career <= 5, '事业运势1-5范围');
assert(fortune.fortunes.wealth >= 1 && fortune.fortunes.wealth <= 5, '财运1-5范围');
assert(fortune.fortunes.love >= 1 && fortune.fortunes.love <= 5, '感情运势1-5范围');
assert(fortune.fortunes.health >= 1 && fortune.fortunes.health <= 5, '健康运势1-5范围');
console.log(`    运势: 整体=${fortune.fortunes.overall} 事业=${fortune.fortunes.career} 财运=${fortune.fortunes.wealth} 感情=${fortune.fortunes.love} 健康=${fortune.fortunes.health}`);

// ============================================================
console.log('\n=== 2. 幸运元素测试 ===');
// ============================================================

assert(fortune.luckyColor, '幸运色有值');
assert(fortune.luckyNumber >= 1 && fortune.luckyNumber <= 9, '幸运数字1-9范围');
assert(fortune.luckyDirection, '幸运方位有值');
console.log(`    幸运: 色=${fortune.luckyColor} 数=${fortune.luckyNumber} 方位=${fortune.luckyDirection}`);

// ============================================================
console.log('\n=== 3. 大运维度测试 ===');
// ============================================================

assert(fortune.dayun, '大运信息有值');
assert(fortune.dayun.pillar, '大运干支有值');
assert(fortune.dayun.element, '大运五行有值');
assert(typeof fortune.dayun.score === 'number', '大运评分是数字');
assert(fortune.dayun.description, '大运描述有值');
console.log(`    大运: ${fortune.dayun.pillar}(${fortune.dayun.element}) 评分=${fortune.dayun.score}`);
console.log(`    描述: ${fortune.dayun.description}`);

// ============================================================
console.log('\n=== 4. 流年维度测试 ===');
// ============================================================

assert(fortune.liunian, '流年信息有值');
assert(fortune.liunian.year === 2026, '流年年份=2026');
assert(fortune.liunian.element, '流年五行有值');
assert(typeof fortune.liunian.score === 'number', '流年评分是数字');
assert(fortune.liunian.description, '流年描述有值');
console.log(`    流年: ${fortune.liunian.year}年 ${fortune.liunian.element} 评分=${fortune.liunian.score}`);

// ============================================================
console.log('\n=== 5. 流月维度测试 ===');
// ============================================================

assert(fortune.liuyue, '流月信息有值');
assert(fortune.liuyue.month === 7, '流月月份=7');
assert(fortune.liuyue.element, '流月五行有值');
assert(typeof fortune.liuyue.score === 'number', '流月评分是数字');
assert(fortune.liuyue.description, '流月描述有值');
console.log(`    流月: ${fortune.liuyue.month}月 ${fortune.liuyue.element} 评分=${fortune.liuyue.score}`);

// ============================================================
console.log('\n=== 6. 宜忌活动测试 ===');
// ============================================================

assert(fortune.yi, '宜有值');
assert(fortune.ji, '忌有值');
assert(Array.isArray(fortune.yi), '宜是数组');
assert(Array.isArray(fortune.ji), '忌是数组');
assert(fortune.yi.length === 3, '宜3项');
assert(fortune.ji.length === 3, '忌3项');
console.log(`    宜: ${fortune.yi.join('、')}`);
console.log(`    忌: ${fortune.ji.join('、')}`);

// ============================================================
console.log('\n=== 7. 运势摘要测试 ===');
// ============================================================

assert(fortune.summary, '运势摘要有值');
console.log(`    摘要: ${fortune.summary}`);

// ============================================================
console.log('\n=== 8. 不同日期运势差异测试 ===');
// ============================================================

const f1 = calculateEnhancedFortune(baziResult, '2026-01-01');
const f2 = calculateEnhancedFortune(baziResult, '2026-06-15');
const f3 = calculateEnhancedFortune(baziResult, '2026-12-31');

// 不同日期应有不同运势
const different = (f1.fortunes.overall !== f2.fortunes.overall) ||
                  (f2.fortunes.overall !== f3.fortunes.overall) ||
                  (f1.luckyColor !== f2.luckyColor);
assert(different, '不同日期运势有差异');

// 流年应随年份变化
assert(f1.liunian.year === 2026, 'f1流年=2026');
assert(f2.liunian.year === 2026, 'f2流年=2026');

// 流月应随月份变化
assert(f1.liuyue.month === 1, 'f1流月=1');
assert(f2.liuyue.month === 6, 'f2流月=6');
assert(f3.liuyue.month === 12, 'f3流月=12');

console.log(`    1月: 整体=${f1.fortunes.overall} 流月=${f1.liuyue.element}`);
console.log(`    6月: 整体=${f2.fortunes.overall} 流月=${f2.liuyue.element}`);
console.log(`    12月: 整体=${f3.fortunes.overall} 流月=${f3.liuyue.element}`);

// ============================================================
console.log('\n=== 9. 五行相互作用验证 ===');
// ============================================================

// 测试五行生克评分
assert(getElementInteraction('木', '火') === 1, '木生火=1(有利)');
assert(getElementInteraction('火', '木') === 1.5, '火被木生=1.5(很有利)');
assert(getElementInteraction('木', '土') === -0.5, '木克土=-0.5(小不利)');
assert(getElementInteraction('土', '木') === -1, '土被木克=-1(不利)');
assert(getElementInteraction('木', '木') === 0.5, '木木同元素=0.5(平稳)');

// ============================================================
console.log('\n=== 10. 不同八字运势差异测试 ===');
// ============================================================

const bazi2 = baziEngine.calculateBazi({ year: 2000, month: 1, day: 1, hour: 0 });
const fortune2 = calculateEnhancedFortune(bazi2, '2026-07-06');

// 不同八字同日运势应不同
const diffBazi = fortune.fortunes.overall !== fortune2.fortunes.overall ||
                 fortune.luckyColor !== fortune2.luckyColor;
assert(diffBazi, '不同八字同日运势有差异');
console.log(`    八字1运势: 整体=${fortune.fortunes.overall} 色=${fortune.luckyColor}`);
console.log(`    八字2运势: 整体=${fortune2.fortunes.overall} 色=${fortune2.luckyColor}`);

// ============================================================
console.log('\n' + '='.repeat(50));
console.log(`测试完成: ${passed} 通过, ${failed} 失败, 共 ${passed + failed} 项`);
console.log('='.repeat(50));

process.exit(failed > 0 ? 1 : 0);
