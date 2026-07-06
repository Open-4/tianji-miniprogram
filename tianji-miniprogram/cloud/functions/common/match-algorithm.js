const TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DIZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const WUXING_GAN = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const WUXING_ZHI = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];

const WUXING_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
const WUXING_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

const TIANGAN_HE = {
  '甲己': '土', '乙庚': '金', '丙辛': '水', '丁壬': '木', '戊癸': '火'
};

const DIZHI_LIUHE = {
  '子丑': '土', '寅亥': '木', '卯戌': '火', '辰酉': '金', '巳申': '水', '午未': '火'
};

const SANHE_GROUPS = [
  { zhi: ['申', '子', '辰'], element: '水' },
  { zhi: ['寅', '午', '戌'], element: '火' },
  { zhi: ['亥', '卯', '未'], element: '木' },
  { zhi: ['巳', '酉', '丑'], element: '金' }
];

function getGanIndex(gan) {
  const idx = TIANGAN.indexOf(gan);
  return idx;
}

function getZhiIndex(zhi) {
  return DIZHI.indexOf(zhi);
}

function getGanWuxing(gan) {
  const idx = getGanIndex(gan);
  return idx >= 0 ? WUXING_GAN[idx] : null;
}

function getZhiWuxing(zhi) {
  const idx = getZhiIndex(zhi);
  return idx >= 0 ? WUXING_ZHI[idx] : null;
}

function checkTianGanHe(gan1, gan2) {
  const key1 = gan1 + gan2;
  const key2 = gan2 + gan1;
  return TIANGAN_HE[key1] || TIANGAN_HE[key2] || null;
}

function checkDiZhiLiuHe(zhi1, zhi2) {
  const key1 = zhi1 + zhi2;
  const key2 = zhi2 + zhi1;
  return DIZHI_LIUHE[key1] || DIZHI_LIUHE[key2] || null;
}

function checkSanHe(zhiList1, zhiList2) {
  const allZhi = [...new Set([...zhiList1, ...zhiList2])];
  const matches = [];

  for (const group of SANHE_GROUPS) {
    const common = group.zhi.filter(z => allZhi.includes(z));
    if (common.length === 3) {
      matches.push({ type: 'full', element: group.element, zhi: group.zhi });
    } else if (common.length === 2) {
      matches.push({ type: 'half', element: group.element, zhi: common });
    }
  }

  return matches;
}

function calcTianGanScore(pillar1, pillar2) {
  let score = 50;

  for (let i = 0; i < 4; i++) {
    const he = checkTianGanHe(pillar1[i].gan, pillar2[i].gan);
    if (he) score += 12;

    const wx1 = getGanWuxing(pillar1[i].gan);
    const wx2 = getGanWuxing(pillar2[i].gan);
    if (wx1 === wx2) score += 3;
    else if (WUXING_SHENG[wx1] === wx2 || WUXING_SHENG[wx2] === wx1) score += 5;
    else if (WUXING_KE[wx1] === wx2 || WUXING_KE[wx2] === wx1) score -= 5;
  }

  const dayHe = checkTianGanHe(pillar1[2].gan, pillar2[2].gan);
  if (dayHe) score += 10;

  return Math.max(0, Math.min(100, score));
}

function calcDiZhiScore(pillar1, pillar2) {
  let score = 50;

  for (let i = 0; i < 4; i++) {
    const liuhe = checkDiZhiLiuHe(pillar1[i].zhi, pillar2[i].zhi);
    if (liuhe) score += 12;
  }

  const zhiList1 = pillar1.map(p => p.zhi);
  const zhiList2 = pillar2.map(p => p.zhi);
  const sanhe = checkSanHe(zhiList1, zhiList2);

  for (const match of sanhe) {
    score += match.type === 'full' ? 15 : 8;
  }

  const dayChong = checkDiZhiChong(pillar1[2].zhi, pillar2[2].zhi);
  if (dayChong) score -= 15;

  return Math.max(0, Math.min(100, score));
}

const DIZHI_CHONG = {
  '子午': true, '午子': true,
  '丑未': true, '未丑': true,
  '寅申': true, '申寅': true,
  '卯酉': true, '酉卯': true,
  '辰戌': true, '戌辰': true,
  '巳亥': true, '亥巳': true
};

function checkDiZhiChong(zhi1, zhi2) {
  return !!DIZHI_CHONG[zhi1 + zhi2];
}

function calcWuXingScore(wuxing1, wuxing2) {
  const elements = ['金', '木', '水', '火', '土'];
  let score = 50;
  let complementBonus = 0;
  let imbalancePenalty = 0;

  for (const el of elements) {
    const count1 = wuxing1[el] || 0;
    const count2 = wuxing2[el] || 0;

    if (count1 === 0 && count2 > 0) complementBonus += 6;
    else if (count2 === 0 && count1 > 0) complementBonus += 6;
    else if (count1 > 0 && count2 > 0) complementBonus += 2;

    if (count1 === 0) imbalancePenalty += 3;
    if (count2 === 0) imbalancePenalty += 3;
  }

  for (const el of elements) {
    const count1 = wuxing1[el] || 0;
    const count2 = wuxing2[el] || 0;
    if (count1 >= 4 && count2 === 0) imbalancePenalty += 5;
    if (count2 >= 4 && count1 === 0) imbalancePenalty += 5;
  }

  score += complementBonus;
  score -= imbalancePenalty;

  return Math.max(0, Math.min(100, score));
}

function calcDayMasterAffinity(pillar1, pillar2) {
  const wx1 = getGanWuxing(pillar1[2].gan);
  const wx2 = getGanWuxing(pillar2[2].gan);

  if (wx1 === wx2) return 15;
  if (WUXING_SHENG[wx1] === wx2 || WUXING_SHENG[wx2] === wx1) return 10;
  if (WUXING_KE[wx1] === wx2 || WUXING_KE[wx2] === wx1) return -10;
  return 0;
}

function calculateCompatibility(bazi1, bazi2) {
  const pillar1 = parsePillars(bazi1);
  const pillar2 = parsePillars(bazi2);

  if (!pillar1 || !pillar2) {
    throw new Error('Invalid BaZi data: must have 4 pillars with gan and zhi');
  }

  const tianGanScore = calcTianGanScore(pillar1, pillar2);
  const diZhiScore = calcDiZhiScore(pillar1, pillar2);
  const wuXingScore = calcWuXingScore(bazi1.wuxing, bazi2.wuxing);

  const dayMasterBonus = calcDayMasterAffinity(pillar1, pillar2);

  const tianGanDetail = [];
  for (let i = 0; i < 4; i++) {
    const he = checkTianGanHe(pillar1[i].gan, pillar2[i].gan);
    if (he) {
      const labels = ['年', '月', '日', '时'];
      tianGanDetail.push({ pillar: labels[i], gan1: pillar1[i].gan, gan2: pillar2[i].gan, he });
    }
  }

  const diZhiDetail = [];
  for (let i = 0; i < 4; i++) {
    const liuhe = checkDiZhiLiuHe(pillar1[i].zhi, pillar2[i].zhi);
    if (liuhe) {
      const labels = ['年', '月', '日', '时'];
      diZhiDetail.push({ pillar: labels[i], zhi1: pillar1[i].zhi, zhi2: pillar2[i].zhi, he: liuhe });
    }
  }

  const zhiList1 = pillar1.map(p => p.zhi);
  const zhiList2 = pillar2.map(p => p.zhi);
  const sanheDetail = checkSanHe(zhiList1, zhiList2);

  const chongDetail = [];
  for (let i = 0; i < 4; i++) {
    if (checkDiZhiChong(pillar1[i].zhi, pillar2[i].zhi)) {
      const labels = ['年', '月', '日', '时'];
      chongDetail.push({ pillar: labels[i], zhi1: pillar1[i].zhi, zhi2: pillar2[i].zhi });
    }
  }

  const overall = Math.round(
    tianGanScore * 0.3 +
    diZhiScore * 0.35 +
    wuXingScore * 0.25 +
    (50 + dayMasterBonus) * 0.1
  );

  return {
    overall: Math.max(0, Math.min(100, overall)),
    tianGan: tianGanScore,
    diZhi: diZhiScore,
    wuXing: wuXingScore,
    dayMasterAffinity: dayMasterBonus,
    detail: {
      tianGanHe: tianGanDetail,
      diZhiLiuHe: diZhiDetail,
      sanHe: sanheDetail,
      diZhiChong: chongDetail
    }
  };
}

function parsePillars(bazi) {
  if (!bazi || !bazi.fourPillars) return null;

  const fp = bazi.fourPillars;
  const pillars = [];

  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = fp[key];
    if (!p || !p.gan || !p.zhi) {
      if (typeof p === 'string' && p.length === 2) {
        pillars.push({ gan: p[0], zhi: p[1] });
      } else {
        return null;
      }
    } else {
      pillars.push({ gan: p.gan, zhi: p.zhi });
    }
  }

  return pillars;
}

module.exports = {
  TIANGAN,
  DIZHI,
  WUXING_GAN,
  WUXING_ZHI,
  WUXING_SHENG,
  WUXING_KE,
  TIANGAN_HE,
  DIZHI_LIUHE,
  SANHE_GROUPS,
  DIZHI_CHONG,
  checkTianGanHe,
  checkDiZhiLiuHe,
  checkSanHe,
  checkDiZhiChong,
  calcTianGanScore,
  calcDiZhiScore,
  calcWuXingScore,
  calcDayMasterAffinity,
  calculateCompatibility,
  parsePillars,
  getGanWuxing,
  getZhiWuxing
};
