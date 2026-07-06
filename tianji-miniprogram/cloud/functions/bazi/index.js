// 天机 - 八字计算云函数
// 路径: cloud/functions/bazi/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const baziEngine = require('./bazi-engine');

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  const { action } = event;

  switch (action) {
    case 'calculate': {
      const { birthInfo } = event;
      if (!birthInfo || !birthInfo.year || !birthInfo.month || !birthInfo.day) {
        return { success: false, error: '请提供完整的出生信息（年、月、日）' };
      }

      try {
        const result = baziEngine.calculateBazi(birthInfo);
        const reading = baziEngine.generateBaziReading(result);
        const xiJi = baziEngine.calculateWuXingXiJi(result);

        return {
          success: true,
          data: {
            ...result,
            reading,
            xiJi
          }
        };
      } catch (err) {
        console.error('八字计算失败:', err);
        return { success: false, error: err.message || '八字计算失败，请检查输入信息' };
      }
    }

    case 'saveProfile': {
      const { birthInfo } = event;
      if (!birthInfo) {
        return { success: false, error: '请提供出生信息' };
      }

      try {
        const baziResult = baziEngine.calculateBazi(birthInfo);

        const existing = await db.collection('bazi_profiles')
          .where({ userId: openid })
          .get();

        const profileData = {
          userId: openid,
          birthInfo: baziResult.birthInfo,
          fourPillars: baziResult.fourPillars,
          fiveElements: baziResult.fiveElements,
          missingElements: baziResult.missingElements,
          shengxiao: baziResult.shengxiao,
          westernZodiac: baziResult.westernZodiac,
          dayMaster: baziResult.dayMaster,
          naYin: baziResult.naYin,
          baziString: baziResult.baziString,
          updatedAt: db.serverDate()
        };

        if (existing.data.length > 0) {
          await db.collection('bazi_profiles').doc(existing.data[0]._id).update({
            data: profileData
          });
        } else {
          profileData.createdAt = db.serverDate();
          await db.collection('bazi_profiles').add({ data: profileData });
        }

        return { success: true, data: baziResult };
      } catch (err) {
        console.error('保存八字档案失败:', err);
        return { success: false, error: '保存失败' };
      }
    }

    case 'getProfile': {
      try {
        const result = await db.collection('bazi_profiles')
          .where({ userId: openid })
          .orderBy('updatedAt', 'desc')
          .limit(1)
          .get();
        return { success: true, data: result.data[0] || null };
      } catch (err) {
        return { success: false, error: '获取档案失败' };
      }
    }

    case 'getDailyFortune': {
      try {
        const { date } = event;
        const profile = await db.collection('bazi_profiles')
          .where({ userId: openid })
          .orderBy('updatedAt', 'desc')
          .limit(1)
          .get();

        if (!profile.data[0]) {
          return { success: false, error: '请先设置生辰信息' };
        }

        const baziData = profile.data[0];
        const fortune = calculateEnhancedFortune(baziData, date);
        return { success: true, data: fortune };
      } catch (err) {
        console.error('运势计算失败:', err);
        return { success: false, error: '运势计算失败' };
      }
    }

    default:
      return { success: false, error: '未知action: ' + action };
  }
};

// 增强版运势计算（含大运/流年/流月）
function calculateEnhancedFortune(baziData, dateStr) {
  const date = dateStr ? new Date(dateStr) : new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const dayPillar = baziData.fourPillars.day;
  const dayGan = dayPillar.gan;
  const dayElement = baziData.dayMaster ? baziData.dayMaster.element : '木';

  // 基础种子（基于日柱和日期）
  const seed = hashCode(dayPillar.full + dateStr);

  // 大运计算
  const dayun = calculateDayun(baziData, year);

  // 流年运势
  const liunianElement = getYearElement(year);
  const liunianScore = getElementInteraction(liunianElement, dayElement);

  // 流月运势
  const liuyueElement = getMonthElement(month);
  const liuyueScore = getElementInteraction(liuyueElement, dayElement);

  // 综合5维评分
  const baseScores = {
    overall: (seed % 5) + 1,
    career: ((seed * 7) % 5) + 1,
    wealth: ((seed * 13) % 5) + 1,
    love: ((seed * 17) % 5) + 1,
    health: ((seed * 23) % 5) + 1
  };

  // 加入大运/流年/流月影响
  const dayunModifier = dayun.score || 0;
  const liunianModifier = liunianScore;
  const liuyueModifier = liuyueScore;

  const fortunes = {};
  for (const key of Object.keys(baseScores)) {
    let score = baseScores[key] + dayunModifier * 0.3 + liunianModifier * 0.4 + liuyueModifier * 0.3;
    score = Math.max(1, Math.min(5, Math.round(score)));
    fortunes[key] = score;
  }

  // 幸运元素
  const luckyColors = ['红色', '黄色', '绿色', '蓝色', '白色', '紫色', '金色', '橙色'];
  const luckyNums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const directions = ['正东', '正南', '正西', '正北', '东南', '东北', '西南', '西北'];

  const fortune = {
    date: dateStr || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    fortunes,
    luckyColor: luckyColors[seed % luckyColors.length],
    luckyNumber: luckyNums[seed % luckyNums.length],
    luckyDirection: directions[seed % directions.length],
    dayun: {
      pillar: dayun.pillar,
      element: dayun.element,
      description: `当前大运${dayun.pillar}，${dayun.element}运${dayun.score > 0 ? '旺' : dayun.score < 0 ? '弱' : '平'}`
    },
    liunian: {
      year,
      element: liunianElement,
      score: liunianScore,
      description: `${year}年${liunianElement}年，对日主${dayElement}${liunianScore > 0 ? '有利' : liunianScore < 0 ? '有压' : '平稳'}`
    },
    liuyue: {
      month,
      element: liuyueElement,
      score: liuyueScore,
      description: `${month}月${liuyueElement}月，${liuyueScore > 0 ? '助力' : liuyueScore < 0 ? '阻力' : '平稳'}`
    },
    summary: getFortuneSummary(fortunes.overall),
    yi: getYiItems(seed),
    ji: getJiItems(seed)
  };

  return fortune;
}

// 大运计算（简化版）
function calculateDayun(baziData, currentYear) {
  const birthYear = baziData.birthInfo ? baziData.birthInfo.solar.year : currentYear;
  const monthPillar = baziData.fourPillars.month;

  // 起运岁数（简化：男命阳年顺排，阴年逆排；女命相反）
  const startAge = 5 + (birthYear % 5);

  // 当前大运
  const dayunIndex = Math.floor((currentYear - birthYear) / 10);
  const monthGanIndex = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'].indexOf(monthPillar.gan);
  const monthZhiIndex = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(monthPillar.zhi);

  const dayunGanIndex = (monthGanIndex + dayunIndex + 10) % 10;
  const dayunZhiIndex = (monthZhiIndex + dayunIndex + 12) % 12;

  const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];

  const dayunPillar = TIAN_GAN[dayunGanIndex] + DI_ZHI[dayunZhiIndex];
  const dayunElement = TIAN_GAN_WUXING[dayunGanIndex];
  const dayElement = baziData.dayMaster ? baziData.dayMaster.element : '木';

  const score = getElementInteraction(dayunElement, dayElement);

  return {
    pillar: dayunPillar,
    element: dayunElement,
    index: dayunIndex,
    startAge: startAge + dayunIndex * 10,
    endAge: startAge + (dayunIndex + 1) * 10 - 1,
    score
  };
}

// 年份五行
function getYearElement(year) {
  const TIAN_GAN_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  const ganIndex = (year - 4) % 10;
  return TIAN_GAN_WUXING[ganIndex];
}

// 月份五行
function getMonthElement(month) {
  const monthElements = {
    1: '土', 2: '木', 3: '木', 4: '木',
    5: '火', 6: '火', 7: '火', 8: '土',
    9: '金', 10: '金', 11: '水', 12: '水'
  };
  return monthElements[month] || '土';
}

// 五行相互作用评分
function getElementInteraction(element1, element2) {
  const WUXING_SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  const WUXING_KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };

  if (element1 === element2) return 0.5; // 同元素：平稳
  if (WUXING_SHENG[element1] === element2) return 1; // element1生element2：有利
  if (WUXING_SHENG[element2] === element1) return 1.5; // element2生element1：很有利
  if (WUXING_KE[element1] === element2) return -0.5; // element1克element2：小不利
  if (WUXING_KE[element2] === element1) return -1; // element2克element1：不利
  return 0;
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

function getYiItems(seed) {
  const items = ['签约', '出行', '约会', '搬家', '开业', '学习', '社交', '投资', '运动', '冥想'];
  const result = [];
  for (let i = 0; i < 3; i++) {
    result.push(items[(seed + i * 3) % items.length]);
  }
  return result;
}

function getJiItems(seed) {
  const items = ['争吵', '赌博', '熬夜', '冲动消费', '跳槽', '借贷', '暴饮暴食', '独断专行'];
  const result = [];
  for (let i = 0; i < 3; i++) {
    result.push(items[(seed + i * 5) % items.length]);
  }
  return result;
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}
