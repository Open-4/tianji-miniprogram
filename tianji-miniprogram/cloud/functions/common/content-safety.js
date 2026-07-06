/**
 * Content Safety Filter
 * Dual-point filtering: pre-LLM (input) + post-LLM (output)
 * Uses WeChat msgSecCheck API + sensitive word replacement
 */

const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const SENSITIVE_WORDS = [
  '命中注定', '一定会', '必然', '肯定', '绝对',
  '鬼神', '因果报应', '前世今生', '来世', '轮回',
  '改命', '转运', '法术', '符咒', '驱邪',
  '自杀', '杀人', '死亡', '灾难', '祸事',
  '破财', '离婚', '分手', '失业', '破产'
];

const REPLACEMENT_MAP = {
  '命中注定': '有可能',
  '一定会': '或许会',
  '必然': '可能会',
  '肯定': '有可能',
  '绝对': '比较',
  '鬼神': '未知因素',
  '因果报应': '事物发展规律',
  '前世今生': '人生经历',
  '改命': '改善运势',
  '转运': '调整状态',
  '破财': '财务波动',
  '离婚': '感情变化',
  '分手': '感情调整',
  '失业': '职业变化',
  '破产': '财务困难'
};

async function checkInputSafety(text) {
  if (!text || text.trim().length === 0) {
    return { safe: true, filteredText: text };
  }

  try {
    const result = await cloud.openapi.security.msgSecCheck({
      content: text,
      version: 2,
      scene: 1
    });

    if (result.result && result.result.suggest === 'pass') {
      return { safe: true, filteredText: text };
    } else {
      console.warn('Input failed msgSecCheck:', result);
      return {
        safe: false,
        filteredText: '',
        reason: '输入内容包含敏感信息，请修改后重试'
      };
    }
  } catch (error) {
    console.error('msgSecCheck error:', error);
    return { safe: true, filteredText: text };
  }
}

async function checkOutputSafety(text) {
  if (!text || text.trim().length === 0) {
    return { safe: true, filteredText: text };
  }

  let filteredText = text;

  for (const word of SENSITIVE_WORDS) {
    if (filteredText.includes(word)) {
      const replacement = REPLACEMENT_MAP[word] || '相关内容';
      filteredText = filteredText.replace(new RegExp(word, 'g'), replacement);
    }
  }

  try {
    const result = await cloud.openapi.security.msgSecCheck({
      content: filteredText,
      version: 2,
      scene: 4
    });

    if (result.result && result.result.suggest === 'pass') {
      return { safe: true, filteredText };
    } else {
      console.warn('Output failed msgSecCheck:', result);
      return {
        safe: false,
        filteredText: 'AI回复内容需要重新生成，请稍后重试',
        reason: '输出内容未通过安全检查'
      };
    }
  } catch (error) {
    console.error('msgSecCheck error:', error);
    return { safe: true, filteredText };
  }
}

function addDisclaimer(text, type = 'general') {
  const disclaimers = {
    daily: '\n\n⚠️ 以上内容仅供娱乐参考，请勿迷信。生活决策请理性思考。',
    bazi: '\n\n⚠️ 以上内容仅供娱乐参考，请勿迷信。人生发展取决于个人努力和选择。',
    qa: '\n\n⚠️ 以上内容仅供娱乐参考，请勿迷信。重大决策请理性思考并咨询专业人士。',
    general: '\n\n⚠️ 以上内容仅供娱乐参考，请勿迷信。'
  };

  const disclaimer = disclaimers[type] || disclaimers.general;

  if (text.includes('仅供娱乐参考')) {
    return text;
  }

  return text + disclaimer;
}

function sanitizeQuestion(question) {
  if (!question) return '';

  let sanitized = question;

  const harmfulPatterns = [
    /如何自杀/i,
    /怎样杀人/i,
    /制造炸弹/i,
    /毒品/i,
    /赌博.*技巧/i
  ];

  for (const pattern of harmfulPatterns) {
    if (pattern.test(sanitized)) {
      return '';
    }
  }

  return sanitized.trim();
}

module.exports = {
  checkInputSafety,
  checkOutputSafety,
  addDisclaimer,
  sanitizeQuestion,
  SENSITIVE_WORDS
};
