// 天机 - 八字计算引擎测试用例
// 运行: node test.js

const engine = require('./bazi-engine');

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

// ============================================================
console.log('\n=== 1. 基础八字计算测试 ===');
// ============================================================

// 测试1: 1990年1月1日午时
const r1 = engine.calculateBazi({ year: 1990, month: 1, day: 1, hour: 12 });
assert(r1.fourPillars.year.full, '年柱有值');
assert(r1.fourPillars.month.full, '月柱有值');
assert(r1.fourPillars.day.full, '日柱有值');
assert(r1.fourPillars.hour.full, '时柱有值');
assert(r1.baziString, '八字字符串有值');
assert(r1.baziString.split(' ').length === 4, '八字字符串包含4柱');
console.log(`    1990-01-01 午时 八字: ${r1.baziString}`);

// 测试2: 2024年2月10日（甲辰年正月初一）
const r2 = engine.calculateBazi({ year: 2024, month: 2, day: 10, hour: 8 });
assert(r2.fourPillars.year.gan === '甲', '2024-02-10 年干=甲');
assert(r2.fourPillars.year.zhi === '辰', '2024-02-10 年支=辰');
assert(r2.shengxiao === '龙', '2024-02-10 生肖=龙');
console.log(`    2024-02-10 辰时 八字: ${r2.baziString}`);

// 测试3: 立春前出生（年柱应为上一年）
const r3 = engine.calculateBazi({ year: 2024, month: 2, day: 3, hour: 10 });
// 2024年立春在2月4日左右，2月3日应在立春前
assert(r3.fourPillars.year.gan === '癸', '2024-02-03(立春前) 年干=癸(上一年)');
assert(r3.fourPillars.year.zhi === '卯', '2024-02-03(立春前) 年支=卯(上一年)');
console.log(`    2024-02-03(立春前) 八字: ${r3.baziString}`);

// ============================================================
console.log('\n=== 2. 五行分布测试 ===');
// ============================================================

const r4 = engine.calculateBazi({ year: 1990, month: 6, day: 15, hour: 10 });
assert(r4.fiveElements.count, '五行计数有值');
assert(r4.fiveElements.percentage, '五行百分比有值');
assert(typeof r4.fiveElements.percentage['金'] === 'number', '金百分比是数字');
assert(Object.values(r4.fiveElements.percentage).reduce((a, b) => a + b, 0) <= 101, '百分比总和约100');
assert(r4.missingElements !== undefined, '缺失五行有值');
console.log(`    五行: ${JSON.stringify(r4.fiveElements.count)}`);
console.log(`    百分比: ${JSON.stringify(r4.fiveElements.percentage)}`);
console.log(`    缺失: ${r4.missingElements.join(',') || '无'}`);

// ============================================================
console.log('\n=== 3. 纳音测试 ===');
// ============================================================

assert(r1.naYin.year, '年柱纳音有值');
assert(r1.naYin.month, '月柱纳音有值');
assert(r1.naYin.day, '日柱纳音有值');
assert(r1.naYin.hour, '时柱纳音有值');
console.log(`    纳音: 年=${r1.naYin.year} 月=${r1.naYin.month} 日=${r1.naYin.day} 时=${r1.naYin.hour}`);

// ============================================================
console.log('\n=== 4. 日主分析测试 ===');
// ============================================================

assert(r1.dayMaster.gan, '日主天干有值');
assert(r1.dayMaster.element, '日主五行有值');
assert(r1.dayMaster.yinYang, '日主阴阳有值');
assert(r1.dayMaster.strength, '日主强弱有值');
assert(r1.dayMaster.xiYong, '喜用神有值');
assert(r1.dayMaster.xiYong.xi, '喜神有值');
assert(r1.dayMaster.xiYong.yong, '用神有值');
assert(r1.dayMaster.trait, '日主性格有值');
console.log(`    日主: ${r1.dayMaster.gan}${r1.dayMaster.element} ${r1.dayMaster.yinYang} ${r1.dayMaster.strength}`);
console.log(`    喜用: ${r1.dayMaster.xiYong.description}`);

// ============================================================
console.log('\n=== 5. 十神测试 ===');
// ============================================================

assert(r1.shiShen.year, '年柱十神有值');
assert(r1.shiShen.month, '月柱十神有值');
assert(r1.shiShen.hour, '时柱十神有值');
console.log(`    十神: 年=${r1.shiShen.year} 月=${r1.shiShen.month} 时=${r1.shiShen.hour}`);

// ============================================================
console.log('\n=== 6. 藏干测试 ===');
// ============================================================

assert(r1.cangGan.year.length > 0, '年柱藏干有值');
assert(r1.cangGan.day.length > 0, '日柱藏干有值');
console.log(`    藏干: 年=${r1.cangGan.year.join(',')} 日=${r1.cangGan.day.join(',')}`);

// ============================================================
console.log('\n=== 7. 生肖星座测试 ===');
// ============================================================

assert(r1.shengxiao === '蛇', '1990-01-01(立春前)生肖=蛇(属上一年)');
assert(r2.shengxiao === '龙', '2024年(立春后)生肖=龙');

const r5 = engine.calculateBazi({ year: 2000, month: 3, day: 15, hour: 10 });
assert(r5.westernZodiac === '双鱼座', '3月15日=双鱼座');

const r6 = engine.calculateBazi({ year: 2000, month: 8, day: 10, hour: 10 });
assert(r6.westernZodiac === '狮子座', '8月10日=狮子座');

// ============================================================
console.log('\n=== 8. 节气月柱测试 ===');
// ============================================================

// 2024年清明在4月4日左右，4月5日应在辰月
const r7 = engine.calculateBazi({ year: 2024, month: 4, day: 5, hour: 10 });
assert(r7.fourPillars.month.zhi === '辰', '2024-04-05 月支=辰(清明后)');

// 2024年立春后、惊蛰前应在寅月
const r8 = engine.calculateBazi({ year: 2024, month: 2, day: 10, hour: 10 });
assert(r8.fourPillars.month.zhi === '寅', '2024-02-10 月支=寅(立春后惊蛰前)');

// ============================================================
console.log('\n=== 9. 农历输入测试 ===');
// ============================================================

const r9 = engine.calculateBazi({ year: 2024, month: 1, day: 1, hour: 12, calendarType: 'lunar' });
assert(r9.birthInfo.lunar.month === 1, '农历输入 月=1');
assert(r9.birthInfo.lunar.day === 1, '农历输入 日=1');
assert(r9.birthInfo.solar.year === 2024, '农历转公历 年=2024');
assert(r9.birthInfo.solar.month === 2, '农历转公历 月=2');
assert(r9.birthInfo.solar.day === 10, '农历转公历 日=10(正月初一)');
console.log(`    农历2024年正月初一 → 公历${r9.birthInfo.solar.year}-${r9.birthInfo.solar.month}-${r9.birthInfo.solar.day}`);

// ============================================================
console.log('\n=== 10. 解读文本测试 ===');
// ============================================================

const reading = engine.generateBaziReading(r1);
assert(Array.isArray(reading), '解读返回数组');
assert(reading.length > 0, '解读非空');
console.log(`    解读: ${reading[0]}`);

const xiJi = engine.calculateWuXingXiJi(r1);
assert(xiJi.xiYong, '喜用神有值');
assert(xiJi.description, '喜忌描述有值');
console.log(`    喜忌: ${xiJi.description}`);

// ============================================================
console.log('\n=== 11. 边界条件测试 ===');
// ============================================================

try {
  engine.calculateBazi({ year: 1899, month: 1, day: 1 });
  assert(false, '1899年应抛出错误');
} catch (e) {
  assert(true, '1899年抛出错误');
}

try {
  engine.calculateBazi({ year: 2101, month: 1, day: 1 });
  assert(false, '2101年应抛出错误');
} catch (e) {
  assert(true, '2101年抛出错误');
}

try {
  engine.calculateBazi({ month: 1, day: 1 });
  assert(false, '缺少年份应抛出错误');
} catch (e) {
  assert(true, '缺少年份抛出错误');
}

// 1900年边界
const r10 = engine.calculateBazi({ year: 1900, month: 2, day: 1, hour: 0 });
assert(r10.fourPillars.year.full, '1900年计算成功');

// 2100年边界
const r11 = engine.calculateBazi({ year: 2100, month: 6, day: 15, hour: 12 });
assert(r11.fourPillars.year.full, '2100年计算成功');

// ============================================================
console.log('\n=== 12. 已知八字验证 ===');
// ============================================================

// 1900-01-01 应为甲戌日
const r12 = engine.calculateBazi({ year: 1900, month: 1, day: 1, hour: 12 });
assert(r12.fourPillars.day.gan === '甲', '1900-01-01 日干=甲');
assert(r12.fourPillars.day.zhi === '戌', '1900-01-01 日支=戌');
console.log(`    1900-01-01 日柱: ${r12.fourPillars.day.full}`);

// ============================================================
console.log('\n' + '='.repeat(50));
console.log(`测试完成: ${passed} 通过, ${failed} 失败, 共 ${passed + failed} 项`);
console.log('='.repeat(50));

process.exit(failed > 0 ? 1 : 0);
