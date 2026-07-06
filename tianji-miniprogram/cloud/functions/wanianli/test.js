// 天机 - 万年历云函数测试用例
// 运行: node test.js

const {
  solarToLunar,
  lunarToSolar,
  getSolarTermDate,
  getYearSolarTerms,
  getCurrentSolarTerm,
  getGanZhiYear,
  TIAN_GAN,
  DI_ZHI,
  SHENGXIAO,
  SOLAR_TERMS
} = require('./calendar-engine');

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

function assertDeepEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr === expectedStr) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    console.log(`  ✗ ${message}`);
    console.log(`    期望: ${expectedStr}`);
    console.log(`    实际: ${actualStr}`);
  }
}

// ============================================================
console.log('\n=== 1. 公历转农历 基础测试 ===');
// ============================================================

// 测试1: 已知日期 - 2024年2月10日 = 甲辰年正月初一 (春节)
const t1 = solarToLunar(2024, 2, 10);
assert(t1.lunarYear === 2024, '2024-02-10 农历年=2024');
assert(t1.lunarMonth === 1, '2024-02-10 农历月=1');
assert(t1.lunarDay === 1, '2024-02-10 农历日=1 (正月初一)');
assert(t1.isLeap === false, '2024-02-10 非闰月');
assert(t1.zodiac === '龙', '2024-02-10 生肖=龙');

// 测试2: 2023年1月22日 = 癸卯年正月初一 (春节)
const t2 = solarToLunar(2023, 1, 22);
assert(t2.lunarYear === 2023, '2023-01-22 农历年=2023');
assert(t2.lunarMonth === 1, '2023-01-22 农历月=1');
assert(t2.lunarDay === 1, '2023-01-22 农历日=1');
assert(t2.zodiac === '兔', '2023-01-22 生肖=兔');

// 测试3: 1900年1月31日 = 庚子年正月初一 (数据起点)
const t3 = solarToLunar(1900, 1, 31);
assert(t3.lunarYear === 1900, '1900-01-31 农历年=1900');
assert(t3.lunarMonth === 1, '1900-01-31 农历月=1');
assert(t3.lunarDay === 1, '1900-01-31 农历日=1');

// 测试4: 边界年份 2100
const t4 = solarToLunar(2100, 1, 1);
assert(!t4.error, '2100年不报错');
assert(t4.lunarYear > 0, '2100年返回有效农历数据');

// 测试5: 超出范围
const t5 = solarToLunar(1899, 1, 1);
assert(t5.error !== undefined, '1899年返回错误');
const t5b = solarToLunar(2101, 1, 1);
assert(t5b.error !== undefined, '2101年返回错误');

// ============================================================
console.log('\n=== 2. 农历转公历 互转验证 ===');
// ============================================================

// 测试: 互转一致性 - 公历→农历→公历
const testDates = [
  [2024, 3, 15],
  [2024, 6, 20],
  [2024, 9, 10],
  [2000, 1, 1],
  [1950, 7, 15],
  [2080, 12, 25]
];

for (const [y, m, d] of testDates) {
  const lunar = solarToLunar(y, m, d);
  if (lunar.error) continue;
  const solar = lunarToSolar(lunar.lunarYear, lunar.lunarMonth, lunar.lunarDay, lunar.isLeap);
  assert(
    solar.solarYear === y && solar.solarMonth === m && solar.solarDay === d,
    `互转验证: ${y}-${m}-${d} → 农历 → ${solar.solarYear}-${solar.solarMonth}-${solar.solarDay}`
  );
}

// ============================================================
console.log('\n=== 3. 闰月测试 ===');
// ============================================================

// 2023年有闰二月
const t6 = solarToLunar(2023, 4, 20);
assert(t6.lunarYear === 2023, '2023-04-20 农历年=2023');
// 2023年闰二月，公历4月20日应在闰二月附近
assert(t6.lunarMonth === 3 || t6.lunarMonth === 2, '2023-04-20 农历月合理');

// 2020年有闰四月
const t7 = solarToLunar(2020, 6, 1);
assert(t7.lunarYear === 2020, '2020-06-01 农历年=2020');

// ============================================================
console.log('\n=== 4. 干支纪年测试 ===');
// ============================================================

assert(getGanZhiYear(2024) === '甲辰', '2024年干支=甲辰');
assert(getGanZhiYear(2023) === '癸卯', '2023年干支=癸卯');
assert(getGanZhiYear(1900) === '庚子', '1900年干支=庚子');
assert(getGanZhiYear(2000) === '庚辰', '2000年干支=庚辰');

// ============================================================
console.log('\n=== 5. 24节气测试 ===');
// ============================================================

// 测试2024年立春 (应在2月4日左右)
const lichun2024 = getSolarTermDate(2024, 2);
assert(lichun2024 !== null, '2024年立春有返回值');
assert(lichun2024.month === 2, '2024年立春月份=2');
assert(lichun2024.day >= 3 && lichun2024.day <= 5, '2024年立春日期在3-5日之间');
assert(lichun2024.termName === '立春', '节气名称=立春');

// 测试2024年春分 (应在3月20日左右)
const chunfen2024 = getSolarTermDate(2024, 5);
assert(chunfen2024.month === 3, '2024年春分月份=3');
assert(chunfen2024.day >= 19 && chunfen2024.day <= 21, '2024年春分日期在19-21日之间');

// 测试2024年冬至 (应在12月21日或22日)
const dongzhi2024 = getSolarTermDate(2024, 23);
assert(dongzhi2024.month === 12, '2024年冬至月份=12');
assert(dongzhi2024.day >= 20 && dongzhi2024.day <= 23, '2024年冬至日期在20-23日之间');

// 测试全年24节气完整性
const terms2024 = getYearSolarTerms(2024);
assert(terms2024.length === 24, '2024年返回24个节气');

// 验证节气顺序正确
for (let i = 0; i < terms2024.length; i++) {
  assert(terms2024[i].termName === SOLAR_TERMS[i], `节气${i}名称=${SOLAR_TERMS[i]}`);
}

// 测试时辰精度
assert(lichun2024.hour !== undefined, '立春包含小时信息');
assert(lichun2024.shiChen !== undefined, '立春包含时辰信息');

// ============================================================
console.log('\n=== 6. 当前节气查询测试 ===');
// ============================================================

// 2024年2月10日应在立春之后、雨水之前
const ct1 = getCurrentSolarTerm(2024, 2, 10);
assert(ct1.currentTerm !== null, '2024-02-10 有当前节气');
assert(ct1.currentTerm.termName === '立春', '2024-02-10 当前节气=立春');
assert(ct1.nextTerm.termName === '雨水', '2024-02-10 下一节气=雨水');

// 2024年7月1日应在夏至之后、小暑之前
const ct2 = getCurrentSolarTerm(2024, 7, 1);
assert(ct2.currentTerm.termName === '夏至', '2024-07-01 当前节气=夏至');
assert(ct2.nextTerm.termName === '小暑', '2024-07-01 下一节气=小暑');

// ============================================================
console.log('\n=== 7. 边界条件测试 ===');
// ============================================================

// 1900年边界
const t8 = solarToLunar(1900, 2, 1);
assert(!t8.error, '1900年2月不报错');

// 2100年边界
const t9 = solarToLunar(2100, 12, 31);
assert(!t9.error, '2100年12月31日不报错');

// 节气计算边界
const terms1900 = getYearSolarTerms(1900);
assert(terms1900.length === 24, '1900年返回24个节气');

const terms2100 = getYearSolarTerms(2100);
assert(terms2100.length === 24, '2100年返回24个节气');

// ============================================================
console.log('\n=== 8. 已知历史日期验证 ===');
// ============================================================

// 2000年2月5日 = 庚辰年正月初一 (春节)
const t10 = solarToLunar(2000, 2, 5);
assert(t10.lunarMonth === 1 && t10.lunarDay === 1, '2000-02-05 = 正月初一');
assert(t10.yearGanZhi === '庚辰', '2000年春节 干支=庚辰');

// 1949年10月1日 (国庆节)
const t11 = solarToLunar(1949, 10, 1);
assert(!t11.error, '1949-10-01 计算成功');
assert(t11.lunarYear === 1949, '1949-10-01 农历年=1949');

// ============================================================
// 测试结果汇总
// ============================================================
console.log('\n' + '='.repeat(50));
console.log(`测试完成: ${passed} 通过, ${failed} 失败, 共 ${passed + failed} 项`);
console.log('='.repeat(50));

process.exit(failed > 0 ? 1 : 0);
