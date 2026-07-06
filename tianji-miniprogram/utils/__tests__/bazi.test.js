/**
 * Regression tests for bazi.js — 6 bug fixes from QA pre-audit report
 * Uses Node.js built-in test runner (node:test + node:assert)
 *
 * BUG-01 [P0]: Month pillar — solar term boundaries + 五虎遁月法
 * BUG-02 [P0]: Hour pillar — 五鼠遁时法 based on day stem
 * BUG-03 [P0]: LUNAR_INFO coverage — 201 entries (1900-2100)
 * BUG-04 [P1]: Year pillar — 立春 boundary
 * BUG-05 [P1]: dayMaster — takes day pillar stem, not year pillar stem
 * BUG-06 [P1]: Day pillar — base offset +10 (1900-01-01 = 甲戌)
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

const {
  calculateBazi,
  getYearGanZhi,
  getMonthGanZhi,
  getDayGanZhi,
  getHourGanZhi,
  TIAN_GAN,
  DI_ZHI,
  LUNAR_INFO
} = require('../bazi');

// ─── BUG-03: LUNAR_INFO coverage ───────────────────────────────────────────

describe('BUG-03: LUNAR_INFO covers 1900-2100', () => {
  it('has exactly 201 entries (1900 through 2100)', () => {
    assert.strictEqual(LUNAR_INFO.length, 201);
  });

  it('first entry corresponds to 1900', () => {
    assert.strictEqual(LUNAR_INFO[0], 0x04bd8);
  });

  it('last entry corresponds to 2100', () => {
    assert.strictEqual(LUNAR_INFO[200], 0x0d520);
  });

  it('entries beyond index 19 (year > 1919) are non-zero', () => {
    for (let i = 20; i < LUNAR_INFO.length; i++) {
      assert.ok(LUNAR_INFO[i] > 0, `LUNAR_INFO[${i}] (year ${1900 + i}) should be positive`);
    }
  });
});

// ─── BUG-04: Year pillar 立春 boundary ─────────────────────────────────────

describe('BUG-04: Year pillar respects 立春 boundary', () => {
  it('2024-02-03 (before 立春 Feb 4) → 癸卯 year', () => {
    const gz = getYearGanZhi(2024, 2, 3);
    assert.strictEqual(gz, '癸卯');
  });

  it('2024-02-05 (after 立春 Feb 4) → 甲辰 year', () => {
    const gz = getYearGanZhi(2024, 2, 5);
    assert.strictEqual(gz, '甲辰');
  });

  it('2024-01-15 (January, before 立春) → 癸卯 year', () => {
    const gz = getYearGanZhi(2024, 1, 15);
    assert.strictEqual(gz, '癸卯');
  });

  it('2023-02-03 (before 立春 Feb 4) → 壬寅 year', () => {
    const gz = getYearGanZhi(2023, 2, 3);
    assert.strictEqual(gz, '壬寅');
  });

  it('2023-02-05 (after 立春 Feb 4) → 癸卯 year', () => {
    const gz = getYearGanZhi(2023, 2, 5);
    assert.strictEqual(gz, '癸卯');
  });

  it('2000-01-01 (before 立春) → 己卯 year', () => {
    const gz = getYearGanZhi(2000, 1, 1);
    assert.strictEqual(gz, '己卯');
  });

  it('2000-02-05 (after 立春) → 庚辰 year', () => {
    const gz = getYearGanZhi(2000, 2, 5);
    assert.strictEqual(gz, '庚辰');
  });
});

// ─── BUG-06: Day pillar base offset ────────────────────────────────────────

describe('BUG-06: Day pillar base offset (1900-01-01 = 甲戌)', () => {
  it('1900-01-01 → 甲戌', () => {
    const gz = getDayGanZhi(1900, 1, 1);
    assert.strictEqual(gz, '甲戌');
  });

  it('1900-01-02 → 乙亥 (next day)', () => {
    const gz = getDayGanZhi(1900, 1, 2);
    assert.strictEqual(gz, '乙亥');
  });

  it('1900-01-11 → 甲申 (10 days later, same stem)', () => {
    const gz = getDayGanZhi(1900, 1, 11);
    assert.strictEqual(gz, '甲申');
  });

  it('1900-01-13 → 丙戌 (12 days later, same branch)', () => {
    const gz = getDayGanZhi(1900, 1, 13);
    assert.strictEqual(gz, '丙戌');
  });

  it('60-day cycle returns to same stem-branch', () => {
    const base = getDayGanZhi(1900, 1, 1);
    const cycle = getDayGanZhi(1900, 3, 2);
    assert.strictEqual(cycle, base);
  });
});

// ─── BUG-01: Month pillar — solar term + 五虎遁月法 ────────────────────────

describe('BUG-01: Month pillar uses solar term boundaries + 五虎遁月', () => {
  it('2024-02-05 (after 立春) → 寅月, 丙寅 (甲年寅月起丙)', () => {
    const gz = getMonthGanZhi(2024, 2, 5);
    assert.strictEqual(gz, '丙寅');
  });

  it('2024-03-07 (after 惊蛰 Mar 6) → 卯月, 丁卯', () => {
    const gz = getMonthGanZhi(2024, 3, 7);
    assert.strictEqual(gz, '丁卯');
  });

  it('2024-04-06 (after 清明 Apr 5) → 辰月, 戊辰', () => {
    const gz = getMonthGanZhi(2024, 4, 6);
    assert.strictEqual(gz, '戊辰');
  });

  it('2024-01-10 (after 小寒 Jan 6, before 立春) → 丑月 (zhi=丑)', () => {
    const gz = getMonthGanZhi(2024, 1, 10);
    assert.strictEqual(gz[1], '丑');
  });

  it('甲年(2024): 寅月 starts with 丙 (五虎遁: 甲己→丙)', () => {
    const gz = getMonthGanZhi(2024, 2, 5);
    assert.strictEqual(gz[0], '丙');
    assert.strictEqual(gz[1], '寅');
  });

  it('乙年(2025): 寅月 starts with 戊 (五虎遁: 乙庚→戊)', () => {
    const gz = getMonthGanZhi(2025, 2, 5);
    assert.strictEqual(gz[0], '戊');
    assert.strictEqual(gz[1], '寅');
  });

  it('丙年(2026): 寅月 starts with 庚 (五虎遁: 丙辛→庚)', () => {
    const gz = getMonthGanZhi(2026, 2, 5);
    assert.strictEqual(gz[0], '庚');
    assert.strictEqual(gz[1], '寅');
  });

  it('丁年(2027): 寅月 starts with 壬 (五虎遁: 丁壬→壬)', () => {
    const gz = getMonthGanZhi(2027, 2, 5);
    assert.strictEqual(gz[0], '壬');
    assert.strictEqual(gz[1], '寅');
  });

  it('戊年(2028): 寅月 starts with 甲 (五虎遁: 戊癸→甲)', () => {
    const gz = getMonthGanZhi(2028, 2, 5);
    assert.strictEqual(gz[0], '甲');
    assert.strictEqual(gz[1], '寅');
  });

  it('2024-05-07 (after 立夏 May 6) → 巳月', () => {
    const gz = getMonthGanZhi(2024, 5, 7);
    assert.strictEqual(gz[1], '巳');
  });

  it('2024-07-08 (after 小暑 Jul 7) → 未月', () => {
    const gz = getMonthGanZhi(2024, 7, 8);
    assert.strictEqual(gz[1], '未');
  });

  it('2024-10-10 (after 寒露 Oct 8) → 戌月', () => {
    const gz = getMonthGanZhi(2024, 10, 10);
    assert.strictEqual(gz[1], '戌');
  });
});

// ─── BUG-02: Hour pillar — 五鼠遁时法 based on day stem ────────────────────

describe('BUG-02: Hour pillar uses 五鼠遁时法 based on day stem', () => {
  it('甲日(0) 子时 → 甲子', () => {
    const gz = getHourGanZhi(0, 0);
    assert.strictEqual(gz, '甲子');
  });

  it('甲日(0) 丑时 → 乙丑', () => {
    const gz = getHourGanZhi(2, 0);
    assert.strictEqual(gz, '乙丑');
  });

  it('乙日(1) 子时 → 丙子 (五鼠遁: 乙庚→丙)', () => {
    const gz = getHourGanZhi(0, 1);
    assert.strictEqual(gz, '丙子');
  });

  it('丙日(2) 子时 → 戊子 (五鼠遁: 丙辛→戊)', () => {
    const gz = getHourGanZhi(0, 2);
    assert.strictEqual(gz, '戊子');
  });

  it('丁日(3) 子时 → 庚子 (五鼠遁: 丁壬→庚)', () => {
    const gz = getHourGanZhi(0, 3);
    assert.strictEqual(gz, '庚子');
  });

  it('戊日(4) 子时 → 壬子 (五鼠遁: 戊癸→壬)', () => {
    const gz = getHourGanZhi(0, 4);
    assert.strictEqual(gz, '壬子');
  });

  it('己日(5) 子时 → 甲子 (五鼠遁: 甲己→甲)', () => {
    const gz = getHourGanZhi(0, 5);
    assert.strictEqual(gz, '甲子');
  });

  it('午时(12) for 甲日 → 庚午', () => {
    const gz = getHourGanZhi(12, 0);
    assert.strictEqual(gz, '庚午');
  });

  it('hour 23 → 子时 (late night)', () => {
    const gz = getHourGanZhi(23, 0);
    assert.strictEqual(gz[1], '子');
  });
});

// ─── BUG-05: dayMaster takes day pillar stem ───────────────────────────────

describe('BUG-05: dayMaster equals day pillar stem, not year pillar stem', () => {
  it('dayMaster matches day pillar stem for 2024-03-15 12:00', () => {
    const result = calculateBazi(2024, 3, 15, 12);
    assert.strictEqual(result.dayMaster, result.fourPillars.day[0]);
  });

  it('dayMaster differs from year stem for 2024-03-15 (甲辰年, day!=甲)', () => {
    const result = calculateBazi(2024, 3, 15, 12);
    assert.strictEqual(result.fourPillars.year[0], '甲');
    assert.notStrictEqual(result.dayMaster, '甲');
  });

  it('dayMasterWuxing matches the five-element of day stem', () => {
    const result = calculateBazi(2024, 3, 15, 12);
    const dayGanIndex = TIAN_GAN.indexOf(result.dayMaster);
    const expectedWuxing = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'][dayGanIndex];
    assert.strictEqual(result.dayMasterWuxing, expectedWuxing);
  });

  it('calculateBazi returns correct structure with all four pillars', () => {
    const result = calculateBazi(2000, 6, 15, 10);
    assert.ok(result.fourPillars.year);
    assert.ok(result.fourPillars.month);
    assert.ok(result.fourPillars.day);
    assert.ok(result.fourPillars.hour);
    assert.strictEqual(result.fourPillars.year.length, 2);
    assert.strictEqual(result.fourPillars.month.length, 2);
    assert.strictEqual(result.fourPillars.day.length, 2);
    assert.strictEqual(result.fourPillars.hour.length, 2);
  });
});

// ─── Integration: calculateBazi end-to-end ─────────────────────────────────

describe('Integration: calculateBazi end-to-end', () => {
  it('2024-02-05 08:00 (after 立春) produces valid four pillars', () => {
    const result = calculateBazi(2024, 2, 5, 8);
    assert.strictEqual(result.fourPillars.year, '甲辰');
    assert.strictEqual(result.fourPillars.month, '丙寅');
    assert.ok(result.fourPillars.day);
    assert.ok(result.fourPillars.hour);
    assert.strictEqual(result.shengxiao, '龙');
  });

  it('2024-02-03 08:00 (before 立春) uses previous year', () => {
    const result = calculateBazi(2024, 2, 3, 8);
    assert.strictEqual(result.fourPillars.year, '癸卯');
  });

  it('wuxing counts sum to 8 (4 gan + 4 zhi)', () => {
    const result = calculateBazi(2024, 6, 15, 12);
    const total = Object.values(result.wuxing).reduce((a, b) => a + b, 0);
    assert.strictEqual(total, 8);
  });

  it('missing array contains elements with zero count', () => {
    const result = calculateBazi(2024, 6, 15, 12);
    for (const elem of result.missing) {
      assert.strictEqual(result.wuxing[elem], 0);
    }
  });

  it('hour pillar depends on day stem (not just hour)', () => {
    const r1 = calculateBazi(2024, 2, 5, 8);
    const r2 = calculateBazi(2024, 2, 6, 8);
    if (r1.fourPillars.day[0] !== r2.fourPillars.day[0]) {
      assert.notStrictEqual(r1.fourPillars.hour, r2.fourPillars.hour);
    }
  });

  it('month pillar changes at solar term boundaries', () => {
    const before = calculateBazi(2024, 2, 3, 8);
    const after = calculateBazi(2024, 2, 5, 8);
    assert.strictEqual(before.fourPillars.month[1], '丑');
    assert.strictEqual(after.fourPillars.month[1], '寅');
  });
});
