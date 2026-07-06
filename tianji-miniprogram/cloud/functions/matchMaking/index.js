const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const { COLLECTION } = require('../common/constants');
const { success, fail } = require('../common/utils');
const { calculateCompatibility, getGanWuxing, TIANGAN, DIZHI } = require('../common/match-algorithm');

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('未登录', -401);

  const { action } = event;
  const handlers = {
    calculate: () => calculate(OPENID, event),
    getReport: () => getReport(OPENID, event),
    getHistory: () => getHistory(OPENID, event)
  };

  const handler = handlers[action];
  if (!handler) return fail(`未知操作: ${action}`);

  try {
    return await handler();
  } catch (err) {
    console.error(`matchMaking.${action} error:`, err);
    return fail('服务器错误', -500);
  }
};

async function calculate(openid, event) {
  let { bazi1, bazi2, profileId1, profileId2, name1 = '甲方', name2 = '乙方' } = event;

  if (profileId1 && !bazi1) {
    bazi1 = await loadBaziFromProfile(profileId1, openid);
    if (!bazi1) return fail('未找到八字档案1');
  }
  if (profileId2 && !bazi2) {
    bazi2 = await loadBaziFromProfile(profileId2, openid);
    if (!bazi2) return fail('未找到八字档案2');
  }

  if (!bazi1 || !bazi2) return fail('缺少双方八字数据');

  const validationError = validateBazi(bazi1) || validateBazi(bazi2);
  if (validationError) return fail(validationError);

  const result = calculateCompatibility(bazi1, bazi2);

  const aiReport = await generateAIReport(bazi1, bazi2, result, name1, name2);

  const now = new Date();
  const recordData = {
    user_openid: openid,
    name1,
    name2,
    bazi1: summarizeBazi(bazi1),
    bazi2: summarizeBazi(bazi2),
    scores: {
      overall: result.overall,
      tianGan: result.tianGan,
      diZhi: result.diZhi,
      wuXing: result.wuXing,
      dayMasterAffinity: result.dayMasterAffinity
    },
    detail: result.detail,
    ai_report: aiReport,
    created_at: now
  };

  const addResult = await db.collection(COLLECTION.MATCH_RECORDS).add({ data: recordData });

  return success({
    _id: addResult._id,
    scores: {
      overall: result.overall,
      tianGan: result.tianGan,
      diZhi: result.diZhi,
      wuXing: result.wuXing
    },
    detail: result.detail,
    ai_report: aiReport
  });
}

async function getReport(openid, event) {
  const { recordId } = event;
  if (!recordId) return fail('缺少记录ID');

  const result = await db.collection(COLLECTION.MATCH_RECORDS)
    .where({ _id: recordId, user_openid: openid })
    .get();

  if (result.data.length === 0) return fail('记录不存在');

  return success(result.data[0]);
}

async function getHistory(openid, event) {
  const { page = 1, pageSize = 10 } = event;
  const ps = Math.min(Math.max(1, pageSize), 50);
  const skip = (Math.max(1, page) - 1) * ps;

  const query = db.collection(COLLECTION.MATCH_RECORDS)
    .where({ user_openid: openid });

  const countResult = await query.count();
  const total = countResult.total;

  const recordsResult = await query
    .orderBy('created_at', 'desc')
    .skip(skip)
    .limit(ps)
    .field({
      _id: true,
      name1: true,
      name2: true,
      scores: true,
      created_at: true
    })
    .get();

  return success({
    records: recordsResult.data,
    pagination: { page, pageSize: ps, total }
  });
}

async function loadBaziFromProfile(profileId, openid) {
  try {
    const result = await db.collection(COLLECTION.BAZI_PROFILES)
      .where({ _id: profileId, user_openid: openid })
      .get();

    if (result.data.length === 0) return null;

    const p = result.data[0];
    return {
      fourPillars: {
        year: { gan: p.year_gan_zhi[0], zhi: p.year_gan_zhi[1] },
        month: { gan: p.month_gan_zhi[0], zhi: p.month_gan_zhi[1] },
        day: { gan: p.day_gan_zhi[0], zhi: p.day_gan_zhi[1] },
        hour: { gan: p.hour_gan_zhi[0], zhi: p.hour_gan_zhi[1] }
      },
      wuxing: {
        '金': p.wuxing_jin || 0,
        '木': p.wuxing_mu || 0,
        '水': p.wuxing_shui || 0,
        '火': p.wuxing_huo || 0,
        '土': p.wuxing_tu || 0
      },
      dayMaster: p.day_master,
      dayMasterWuxing: p.day_master_wuxing
    };
  } catch (err) {
    console.error('loadBaziFromProfile error:', err);
    return null;
  }
}

function validateBazi(bazi) {
  if (!bazi.fourPillars) return '缺少四柱数据';
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = bazi.fourPillars[key];
    if (!p || !p.gan || !p.zhi) return `四柱${key}数据不完整`;
    if (!TIANGAN.includes(p.gan)) return `天干"${p.gan}"无效`;
    if (!DIZHI.includes(p.zhi)) return `地支"${p.zhi}"无效`;
  }
  if (!bazi.wuxing) return '缺少五行数据';
  return null;
}

function summarizeBazi(bazi) {
  const fp = bazi.fourPillars;
  return {
    fourPillars: {
      year: fp.year.gan + fp.year.zhi,
      month: fp.month.gan + fp.month.zhi,
      day: fp.day.gan + fp.day.zhi,
      hour: fp.hour.gan + fp.hour.zhi
    },
    dayMaster: bazi.dayMaster,
    dayMasterWuxing: bazi.dayMasterWuxing
  };
}

async function generateAIReport(bazi1, bazi2, scores, name1, name2) {
  const level = getMatchLevel(scores.overall);
  const dm1 = bazi1.dayMaster || '未知';
  const dm2 = bazi2.dayMaster || '未知';
  const wx1 = bazi1.dayMasterWuxing || getGanWuxing(dm1) || '未知';
  const wx2 = bazi2.dayMasterWuxing || getGanWuxing(dm2) || '未知';

  const tianGanDetails = scores.detail.tianGanHe || [];
  const diZhiDetails = scores.detail.diZhiLiuHe || [];
  const chongDetails = scores.detail.diZhiChong || [];
  const sanHeDetails = scores.detail.sanHe || [];

  let report = `## ${name1} 与 ${name2} 的合婚报告\n\n`;
  report += `### 总评：${level.label}（${scores.overall}分）\n\n`;

  report += `**日主搭配**：${name1}为${dm1}（${wx1}），${name2}为${dm2}（${wx2}）。`;
  report += getDayMasterComment(wx1, wx2, scores.dayMasterAffinity) + '\n\n';

  report += `### 天干合化（${scores.tianGan}分）\n\n`;
  if (tianGanDetails.length > 0) {
    for (const d of tianGanDetails) {
      report += `- ${d.pillar}柱 ${d.gan1}与${d.gan2}合化为${d.he}，`;
      report += getTianGanComment(d) + '\n';
    }
  } else {
    report += '- 双方天干无明显合化关系，各有所长，互补性一般。\n';
  }
  report += '\n';

  report += `### 地支合冲（${scores.diZhi}分）\n\n`;
  if (diZhiDetails.length > 0) {
    for (const d of diZhiDetails) {
      report += `- ${d.pillar}柱 ${d.zhi1}与${d.zhi2}六合化${d.he}，`;
      report += getDiZhiComment(d) + '\n';
    }
  }
  if (sanHeDetails.length > 0) {
    for (const s of sanHeDetails) {
      report += `- 双方八字形成${s.type === 'full' ? '三合' : '半三合'}${s.element}局（${s.zhi.join('')}），`;
      report += `缘分${s.type === 'full' ? '深厚' : '较好'}。\n`;
    }
  }
  if (chongDetails.length > 0) {
    report += '\n**注意**：\n';
    for (const c of chongDetails) {
      report += `- ${c.pillar}柱 ${c.zhi1}与${c.zhi2}相冲，`;
      report += getChongComment(c) + '\n';
    }
  }
  if (diZhiDetails.length === 0 && sanHeDetails.length === 0 && chongDetails.length === 0) {
    report += '- 双方地支无明显合冲关系，相处平稳。\n';
  }
  report += '\n';

  report += `### 五行互补（${scores.wuXing}分）\n\n`;
  report += getWuXingComment(bazi1.wuxing, bazi2.wuxing, scores.wuXing) + '\n\n';

  report += `### 相处建议\n\n`;
  report += getAdvice(scores, wx1, wx2);

  report += '\n\n---\n*此报告仅供参考，感情经营重在真心相待。*';

  return report;
}

function getMatchLevel(score) {
  if (score >= 85) return { label: '天作之合', stars: 5 };
  if (score >= 70) return { label: '上等婚配', stars: 4 };
  if (score >= 55) return { label: '中等婚配', stars: 3 };
  if (score >= 40) return { label: '需多磨合', stars: 2 };
  return { label: '挑战较大', stars: 1 };
}

function getDayMasterComment(wx1, wx2, affinity) {
  if (affinity > 10) return `${wx1}与${wx2}相生，性格互补，彼此滋养。`;
  if (affinity === 15) return `${wx1}与${wx2}同属一行，志趣相投，默契十足。`;
  if (affinity < 0) return `${wx1}与${wx2}相克，性格差异较大，需要更多包容。`;
  return `${wx1}与${wx2}关系平和，相处自然。`;
}

function getTianGanComment(d) {
  const comments = {
    '土': '主稳重踏实，感情基础牢固。',
    '金': '主刚柔并济，互补性强。',
    '水': '主智慧相通，心灵契合。',
    '木': '主共同成长，生机勃勃。',
    '火': '主热情相映，感情热烈。'
  };
  return comments[d.he] || '天干相合，缘分不浅。';
}

function getDiZhiComment(d) {
  const comments = {
    '土': '根基稳固，家庭和睦。',
    '木': '共同成长，事业相助。',
    '火': '情投意合，彼此温暖。',
    '金': '价值观相近，财务和谐。',
    '水': '沟通顺畅，心意相通。'
  };
  return comments[d.he] || '地支相合，默契天成。';
}

function getChongComment(c) {
  const comments = {
    '年': '家庭观念可能有差异，需尊重对方背景。',
    '月': '生活方式或有分歧，多沟通可化解。',
    '日': '性格碰撞较明显，需要互相退让。',
    '时': '晚年生活节奏不同，提前规划为佳。'
  };
  return comments[c.pillar] || '存在冲克，注意调和。';
}

function getWuXingComment(wx1, wx2, score) {
  if (score >= 70) return '双方五行互补性极强，一方所缺恰为对方所长，天生互相补益。';
  if (score >= 50) return '双方五行有一定互补空间，可通过后天调理增进。';
  if (score >= 30) return '双方五行重叠较多，相似处多但互补不足，需刻意培养平衡。';
  return '双方五行互补性较弱，建议通过风水调理、生活习惯调整来平衡。';
}

function getAdvice(scores, wx1, wx2) {
  let advice = '';

  if (scores.overall >= 70) {
    advice += '你们天生缘分较深，珍惜这份默契，用心经营即可长久。\n\n';
  } else if (scores.overall >= 50) {
    advice += '你们的搭配中等偏上，多包容对方的不同之处，感情会越来越好。\n\n';
  } else {
    advice += '你们的搭配需要更多磨合，但真心相待、互相尊重可以化解很多困难。\n\n';
  }

  if (scores.tianGan < 50) {
    advice += '- **天干方面**：多欣赏对方的优点，减少正面冲突。\n';
  }
  if (scores.diZhi < 50) {
    advice += '- **地支方面**：注意生活节奏的协调，找到共同的兴趣点。\n';
  }
  if (scores.wuXing < 50) {
    advice += '- **五行方面**：可通过佩戴饰品、调整居家风水来补益五行。\n';
  }

  advice += `- **${wx1}方**：发挥自身优势，多关心对方。\n`;
  advice += `- **${wx2}方**：理解对方性格，给予足够空间。\n`;

  return advice;
}
