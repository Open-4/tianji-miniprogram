/**
 * Tests for match-algorithm.js — BaZi compatibility calculation
 * Tests: 天干合化, 地支六合, 三合局, 五行互补, overall scoring
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

const {
  TIANGAN, DIZHI, WUXING_GAN, WUXING_ZHI,
  TIANGAN_HE, DIZHI_LIUHE, SANHE_GROUPS, DIZHI_CHONG,
  checkTianGanHe, checkDiZhiLiuHe, checkSanHe, checkDiZhiChong,
  calcTianGanScore, calcDiZhiScore, calcWuXingScore, calcDayMasterAffinity,
  calculateCompatibility, parsePillars,
  getGanWuxing, getZhiWuxing
} = require('../match-algorithm');

// ─── Constants Tests ──────────────────────────────────────────────────────

describe('Match Algorithm Constants', () => {
  it('TIANGAN has 10 entries', () => {
    assert.strictEqual(TIANGAN.length, 10);
    assert.strictEqual(TIANGAN[0], '甲');
    assert.strictEqual(TIANGAN[9], '癸');
  });

  it('DIZHI has 12 entries', () => {
    assert.strictEqual(DIZHI.length, 12);
    assert.strictEqual(DIZHI[0], '子');
    assert.strictEqual(DIZHI[11], '亥');
  });

  it('WUXING_GAN maps all 10 stems', () => {
    assert.strictEqual(WUXING_GAN.length, 10);
    assert.strictEqual(WUXING_GAN[0], '木'); // 甲
    assert.strictEqual(WUXING_GAN[2], '火'); // 丙
    assert.strictEqual(WUXING_GAN[4], '土'); // 戊
    assert.strictEqual(WUXING_GAN[6], '金'); // 庚
    assert.strictEqual(WUXING_GAN[8], '水'); // 壬
  });

  it('WUXING_ZHI maps all 12 branches', () => {
    assert.strictEqual(WUXING_ZHI.length, 12);
    assert.strictEqual(WUXING_ZHI[0], '水'); // 子
    assert.strictEqual(WUXING_ZHI[1], '土'); // 丑
    assert.strictEqual(WUXING_ZHI[2], '木'); // 寅
  });

  it('TIANGAN_HE has 5 valid combinations', () => {
    assert.strictEqual(TIANGAN_HE['甲己'], '土');
    assert.strictEqual(TIANGAN_HE['乙庚'], '金');
    assert.strictEqual(TIANGAN_HE['丙辛'], '水');
    assert.strictEqual(TIANGAN_HE['丁壬'], '木');
    assert.strictEqual(TIANGAN_HE['戊癸'], '火');
  });

  it('DIZHI_LIUHE has 6 valid combinations', () => {
    assert.strictEqual(DIZHI_LIUHE['子丑'], '土');
    assert.strictEqual(DIZHI_LIUHE['寅亥'], '木');
    assert.strictEqual(DIZHI_LIUHE['卯戌'], '火');
    assert.strictEqual(DIZHI_LIUHE['辰酉'], '金');
    assert.strictEqual(DIZHI_LIUHE['巳申'], '水');
    assert.strictEqual(DIZHI_LIUHE['午未'], '火');
  });

  it('SANHE_GROUPS has 4 groups of 3', () => {
    assert.strictEqual(SANHE_GROUPS.length, 4);
    for (const g of SANHE_GROUPS) {
      assert.strictEqual(g.zhi.length, 3);
      assert.ok(g.element);
    }
  });

  it('DIZHI_CHONG has 6 pairs (12 directional entries)', () => {
    assert.strictEqual(DIZHI_CHONG['子午'], true);
    assert.strictEqual(DIZHI_CHONG['午子'], true);
    assert.strictEqual(DIZHI_CHONG['丑未'], true);
    assert.strictEqual(DIZHI_CHONG['寅申'], true);
    assert.strictEqual(DIZHI_CHONG['卯酉'], true);
    assert.strictEqual(DIZHI_CHONG['辰戌'], true);
    assert.strictEqual(DIZHI_CHONG['巳亥'], true);
    assert.strictEqual(DIZHI_CHONG['甲乙'], undefined);
  });
});

// ─── Lookup Function Tests ────────────────────────────────────────────────

describe('Lookup Functions', () => {
  it('getGanWuxing returns correct element', () => {
    assert.strictEqual(getGanWuxing('甲'), '木');
    assert.strictEqual(getGanWuxing('丙'), '火');
    assert.strictEqual(getGanWuxing('戊'), '土');
    assert.strictEqual(getGanWuxing('庚'), '金');
    assert.strictEqual(getGanWuxing('壬'), '水');
  });

  it('getGanWuxing returns null for invalid', () => {
    assert.strictEqual(getGanWuxing('X'), null);
  });

  it('getZhiWuxing returns correct element', () => {
    assert.strictEqual(getZhiWuxing('子'), '水');
    assert.strictEqual(getZhiWuxing('丑'), '土');
    assert.strictEqual(getZhiWuxing('寅'), '木');
    assert.strictEqual(getZhiWuxing('巳'), '火');
  });

  it('getZhiWuxing returns null for invalid', () => {
    assert.strictEqual(getZhiWuxing('X'), null);
  });
});

// ─── 天干合化 Tests ──────────────────────────────────────────────────────

describe('checkTianGanHe', () => {
  it('甲己合化土', () => {
    assert.strictEqual(checkTianGanHe('甲', '己'), '土');
  });

  it('己甲 also returns 土 (bidirectional)', () => {
    assert.strictEqual(checkTianGanHe('己', '甲'), '土');
  });

  it('乙庚合化金', () => {
    assert.strictEqual(checkTianGanHe('乙', '庚'), '金');
  });

  it('丙辛合化水', () => {
    assert.strictEqual(checkTianGanHe('丙', '辛'), '水');
  });

  it('丁壬合化木', () => {
    assert.strictEqual(checkTianGanHe('丁', '壬'), '木');
  });

  it('戊癸合化火', () => {
    assert.strictEqual(checkTianGanHe('戊', '癸'), '火');
  });

  it('甲乙 does not combine', () => {
    assert.strictEqual(checkTianGanHe('甲', '乙'), null);
  });

  it('甲甲 does not combine', () => {
    assert.strictEqual(checkTianGanHe('甲', '甲'), null);
  });
});

// ─── 地支六合 Tests ──────────────────────────────────────────────────────

describe('checkDiZhiLiuHe', () => {
  it('子丑六合化土', () => {
    assert.strictEqual(checkDiZhiLiuHe('子', '丑'), '土');
  });

  it('丑子 also returns 土 (bidirectional)', () => {
    assert.strictEqual(checkDiZhiLiuHe('丑', '子'), '土');
  });

  it('寅亥六合化木', () => {
    assert.strictEqual(checkDiZhiLiuHe('寅', '亥'), '木');
  });

  it('子寅 does not combine', () => {
    assert.strictEqual(checkDiZhiLiuHe('子', '寅'), null);
  });
});

// ─── 三合 Tests ──────────────────────────────────────────────────────────

describe('checkSanHe', () => {
  it('申子辰 forms full water 三合', () => {
    const result = checkSanHe(['申', '子'], ['辰']);
    const full = result.find(r => r.type === 'full');
    assert.ok(full);
    assert.strictEqual(full.element, '水');
  });

  it('寅午戌 forms full fire 三合', () => {
    const result = checkSanHe(['寅', '午', '戌'], []);
    const full = result.find(r => r.type === 'full');
    assert.ok(full);
    assert.strictEqual(full.element, '火');
  });

  it('亥卯 forms half wood 三合', () => {
    const result = checkSanHe(['亥', '卯'], []);
    const half = result.find(r => r.type === 'half');
    assert.ok(half);
    assert.strictEqual(half.element, '木');
  });

  it('no match returns empty array', () => {
    const result = checkSanHe(['子', '丑'], ['寅', '卯']);
    assert.strictEqual(result.length, 0);
  });

  it('cross-person 三合 detection', () => {
    const result = checkSanHe(['申', '子', '寅', '卯'], ['辰', '午']);
    const full = result.find(r => r.type === 'full' && r.element === '水');
    assert.ok(full);
  });
});

// ─── 地支相冲 Tests ──────────────────────────────────────────────────────

describe('checkDiZhiChong', () => {
  it('子午相冲', () => {
    assert.strictEqual(checkDiZhiChong('子', '午'), true);
  });

  it('午子相冲 (bidirectional)', () => {
    assert.strictEqual(checkDiZhiChong('午', '子'), true);
  });

  it('丑未相冲', () => {
    assert.strictEqual(checkDiZhiChong('丑', '未'), true);
  });

  it('子丑 does not clash', () => {
    assert.strictEqual(checkDiZhiChong('子', '丑'), false);
  });

  it('寅申相冲', () => {
    assert.strictEqual(checkDiZhiChong('寅', '申'), true);
  });
});

// ─── Scoring Tests ────────────────────────────────────────────────────────

describe('calcTianGanScore', () => {
  it('returns score between 0 and 100', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '午' }];
    const p2 = [{ gan: '己', zhi: '丑' }, { gan: '辛', zhi: '卯' }, { gan: '癸', zhi: '巳' }, { gan: '乙', zhi: '未' }];
    const score = calcTianGanScore(p1, p2);
    assert.ok(score >= 0 && score <= 100, `Score ${score} out of range`);
  });

  it('甲己 paired at all pillars scores higher', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }];
    const p2 = [{ gan: '己', zhi: '丑' }, { gan: '己', zhi: '丑' }, { gan: '己', zhi: '丑' }, { gan: '己', zhi: '丑' }];
    const score = calcTianGanScore(p1, p2);
    assert.ok(score > 60, `Expected high score for all 甲己合, got ${score}`);
  });

  it('same stems at every pillar scores lower than 合 pairs', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }];
    const p2 = [{ gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }, { gan: '甲', zhi: '子' }];
    const sameScore = calcTianGanScore(p1, p2);

    const p3 = [{ gan: '己', zhi: '子' }, { gan: '己', zhi: '子' }, { gan: '己', zhi: '子' }, { gan: '己', zhi: '子' }];
    const heScore = calcTianGanScore(p1, p3);

    assert.ok(heScore > sameScore, `合 score ${heScore} should exceed same-stem score ${sameScore}`);
  });
});

describe('calcDiZhiScore', () => {
  it('returns score between 0 and 100', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '午' }];
    const p2 = [{ gan: '己', zhi: '丑' }, { gan: '辛', zhi: '卯' }, { gan: '癸', zhi: '巳' }, { gan: '乙', zhi: '未' }];
    const score = calcDiZhiScore(p1, p2);
    assert.ok(score >= 0 && score <= 100, `Score ${score} out of range`);
  });

  it('子丑 六合 boosts score', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '午' }];
    const p2a = [{ gan: '甲', zhi: '丑' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '午' }];
    const p2b = [{ gan: '甲', zhi: '巳' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '午' }];

    const scoreA = calcDiZhiScore(p1, p2a);
    const scoreB = calcDiZhiScore(p1, p2b);
    assert.ok(scoreA > scoreB, `六合 score ${scoreA} should exceed non-合 score ${scoreB}`);
  });

  it('日支相冲 penalizes score', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '子' }, { gan: '庚', zhi: '午' }];
    const p2chong = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '午' }, { gan: '庚', zhi: '午' }];
    const p2noChong = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '戊', zhi: '丑' }, { gan: '庚', zhi: '午' }];

    const scoreChong = calcDiZhiScore(p1, p2chong);
    const scoreNoChong = calcDiZhiScore(p1, p2noChong);
    assert.ok(scoreNoChong > scoreChong, `No-chong score ${scoreNoChong} should exceed chong score ${scoreChong}`);
  });
});

describe('calcWuXingScore', () => {
  it('complementary wuxing scores higher', () => {
    const wx1 = { '金': 0, '木': 2, '水': 1, '火': 3, '土': 0 };
    const wx2 = { '金': 2, '木': 0, '水': 0, '火': 0, '土': 3 };
    const score = calcWuXingScore(wx1, wx2);
    assert.ok(score >= 40, `Complementary should score well, got ${score}`);
  });

  it('identical wuxing scores moderate', () => {
    const wx1 = { '金': 2, '木': 1, '水': 1, '火': 1, '土': 1 };
    const wx2 = { '金': 2, '木': 1, '水': 1, '火': 1, '土': 1 };
    const score = calcWuXingScore(wx1, wx2);
    assert.ok(score >= 30 && score <= 80, `Identical should score moderate, got ${score}`);
  });

  it('extreme imbalance penalizes', () => {
    const wx1 = { '金': 5, '木': 0, '水': 0, '火': 0, '土': 0 };
    const wx2 = { '金': 5, '木': 0, '水': 0, '火': 0, '土': 0 };
    const score = calcWuXingScore(wx1, wx2);
    assert.ok(score < 50, `Extreme imbalance should score low, got ${score}`);
  });

  it('score is always between 0 and 100', () => {
    const cases = [
      [{ '金': 0, '木': 0, '水': 0, '火': 0, '土': 5 }, { '金': 5, '木': 0, '水': 0, '火': 0, '土': 0 }],
      [{ '金': 1, '木': 1, '水': 1, '火': 1, '土': 1 }, { '金': 1, '木': 1, '水': 1, '火': 1, '土': 1 }],
      [{ '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 }, { '金': 0, '木': 0, '水': 0, '火': 0, '土': 0 }]
    ];
    for (const [a, b] of cases) {
      const s = calcWuXingScore(a, b);
      assert.ok(s >= 0 && s <= 100, `Score ${s} out of range`);
    }
  });
});

describe('calcDayMasterAffinity', () => {
  it('same wuxing day masters get +15', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '甲', zhi: '子' }, { gan: '庚', zhi: '午' }];
    const p2 = [{ gan: '乙', zhi: '丑' }, { gan: '丁', zhi: '卯' }, { gan: '乙', zhi: '丑' }, { gan: '辛', zhi: '未' }];
    assert.strictEqual(calcDayMasterAffinity(p1, p2), 15);
  });

  it('相克 day masters get -10', () => {
    const p1 = [{ gan: '甲', zhi: '子' }, { gan: '丙', zhi: '寅' }, { gan: '甲', zhi: '子' }, { gan: '庚', zhi: '午' }];
    const p2 = [{ gan: '戊', zhi: '辰' }, { gan: '庚', zhi: '申' }, { gan: '戊', zhi: '辰' }, { gan: '壬', zhi: '子' }];
    assert.strictEqual(calcDayMasterAffinity(p1, p2), -10);
  });
});

// ─── parsePillars Tests ──────────────────────────────────────────────────

describe('parsePillars', () => {
  it('parses object format', () => {
    const bazi = {
      fourPillars: {
        year: { gan: '甲', zhi: '子' },
        month: { gan: '丙', zhi: '寅' },
        day: { gan: '戊', zhi: '辰' },
        hour: { gan: '庚', zhi: '午' }
      }
    };
    const result = parsePillars(bazi);
    assert.deepStrictEqual(result, [
      { gan: '甲', zhi: '子' },
      { gan: '丙', zhi: '寅' },
      { gan: '戊', zhi: '辰' },
      { gan: '庚', zhi: '午' }
    ]);
  });

  it('parses string format', () => {
    const bazi = {
      fourPillars: {
        year: '甲子',
        month: '丙寅',
        day: '戊辰',
        hour: '庚午'
      }
    };
    const result = parsePillars(bazi);
    assert.deepStrictEqual(result[0], { gan: '甲', zhi: '子' });
    assert.deepStrictEqual(result[2], { gan: '戊', zhi: '辰' });
  });

  it('returns null for missing fourPillars', () => {
    assert.strictEqual(parsePillars({}), null);
    assert.strictEqual(parsePillars(null), null);
  });

  it('returns null for incomplete pillar', () => {
    const bazi = {
      fourPillars: {
        year: { gan: '甲', zhi: '子' },
        month: { gan: '丙' },
        day: { gan: '戊', zhi: '辰' },
        hour: { gan: '庚', zhi: '午' }
      }
    };
    assert.strictEqual(parsePillars(bazi), null);
  });
});

// ─── calculateCompatibility Integration Tests ────────────────────────────

describe('calculateCompatibility', () => {
  const bazi1 = {
    fourPillars: {
      year: { gan: '甲', zhi: '子' },
      month: { gan: '丙', zhi: '寅' },
      day: { gan: '戊', zhi: '辰' },
      hour: { gan: '庚', zhi: '午' }
    },
    wuxing: { '金': 1, '木': 1, '水': 1, '火': 2, '土': 2 },
    dayMaster: '戊',
    dayMasterWuxing: '土'
  };

  const bazi2 = {
    fourPillars: {
      year: { gan: '己', zhi: '丑' },
      month: { gan: '辛', zhi: '卯' },
      day: { gan: '癸', zhi: '巳' },
      hour: { gan: '乙', zhi: '未' }
    },
    wuxing: { '金': 1, '木': 2, '水': 1, '火': 1, '土': 2 },
    dayMaster: '癸',
    dayMasterWuxing: '水'
  };

  it('returns all required score fields', () => {
    const result = calculateCompatibility(bazi1, bazi2);
    assert.ok(typeof result.overall === 'number');
    assert.ok(typeof result.tianGan === 'number');
    assert.ok(typeof result.diZhi === 'number');
    assert.ok(typeof result.wuXing === 'number');
    assert.ok(typeof result.dayMasterAffinity === 'number');
  });

  it('overall score is between 0 and 100', () => {
    const result = calculateCompatibility(bazi1, bazi2);
    assert.ok(result.overall >= 0 && result.overall <= 100);
  });

  it('甲己 日主合化 detected in detail', () => {
    const result = calculateCompatibility(bazi1, bazi2);
    const dayHe = result.detail.tianGanHe.find(d => d.pillar === '年');
    assert.ok(dayHe, 'Should detect 甲己合 at year pillar');
    assert.strictEqual(dayHe.he, '土');
  });

  it('子丑 六合 detected in detail', () => {
    const result = calculateCompatibility(bazi1, bazi2);
    const liuhe = result.detail.diZhiLiuHe.find(d => d.pillar === '年');
    assert.ok(liuhe, 'Should detect 子丑六合 at year pillar');
    assert.strictEqual(liuhe.he, '土');
  });

  it('throws for invalid bazi data', () => {
    assert.throws(() => calculateCompatibility({}, bazi2));
    assert.throws(() => calculateCompatibility(null, bazi2));
  });

  it('detail includes arrays', () => {
    const result = calculateCompatibility(bazi1, bazi2);
    assert.ok(Array.isArray(result.detail.tianGanHe));
    assert.ok(Array.isArray(result.detail.diZhiLiuHe));
    assert.ok(Array.isArray(result.detail.sanHe));
    assert.ok(Array.isArray(result.detail.diZhiChong));
  });

  it('identical bazis produce valid score', () => {
    const result = calculateCompatibility(bazi1, bazi1);
    assert.ok(result.overall >= 0 && result.overall <= 100);
    assert.ok(result.tianGan >= 0 && result.tianGan <= 100);
  });

  it('甲日主 vs 己日主 gets high tianGan score', () => {
    const baziA = {
      fourPillars: {
        year: { gan: '甲', zhi: '子' },
        month: { gan: '甲', zhi: '寅' },
        day: { gan: '甲', zhi: '辰' },
        hour: { gan: '甲', zhi: '午' }
      },
      wuxing: { '金': 0, '木': 4, '水': 1, '火': 1, '土': 0 },
      dayMaster: '甲',
      dayMasterWuxing: '木'
    };
    const baziB = {
      fourPillars: {
        year: { gan: '己', zhi: '丑' },
        month: { gan: '己', zhi: '卯' },
        day: { gan: '己', zhi: '巳' },
        hour: { gan: '己', zhi: '未' }
      },
      wuxing: { '金': 0, '木': 1, '水': 0, '火': 1, '土': 4 },
      dayMaster: '己',
      dayMasterWuxing: '土'
    };
    const result = calculateCompatibility(baziA, baziB);
    assert.ok(result.tianGan >= 80, `甲己 all-pillar 合 should score >=80, got ${result.tianGan}`);
  });
});
