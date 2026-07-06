/**
 * AI Reading Cloud Function
 * Main orchestrator: rate-limit → cache-check → LLM-call → content-safety → cache-write
 */

const cloud = require('wx-server-sdk');
const { LLMManager } = require('../common/llm-provider');
const { checkQuota, consumeQuota, getUpgradePrompt } = require('../common/rate-limiter');
const { getCache, setCache, generateCacheKey, CACHE_TTL } = require('../common/cache');
const { checkInputSafety, checkOutputSafety, addDisclaimer, sanitizeQuestion } = require('../common/content-safety');
const { buildDailyFortunePrompt, parseDailyFortuneResponse } = require('../common/prompts/daily-fortune');
const { buildBaziAnalysisPrompt, parseBaziAnalysisResponse } = require('../common/prompts/bazi-analysis');
const { buildQAReadingPrompt, parseQAReadingResponse } = require('../common/prompts/qa-reading');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const llmManager = new LLMManager();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  const {
    questionType = 'daily',
    bazi,
    question,
    date,
    stream = false
  } = event;

  if (!bazi || !bazi.fourPillars || !bazi.dayMaster) {
    return { code: 400, message: '缺少八字数据' };
  }

  const quota = await checkQuota(openid);
  if (!quota.allowed) {
    return getUpgradePrompt();
  }

  if (question) {
    const sanitized = sanitizeQuestion(question);
    if (!sanitized) {
      return { code: 400, message: '问题内容不合规，请修改后重试' };
    }
  }

  const inputCheck = question ? await checkInputSafety(question) : { safe: true };
  if (!inputCheck.safe) {
    return { code: 400, message: inputCheck.reason };
  }

  const cacheKey = generateCacheKey(openid, bazi, date, questionType);
  const cached = await getCache(cacheKey);
  if (cached) {
    return {
      code: 0,
      data: cached,
      fromCache: true
    };
  }

  try {
    let messages, parser, ttl;

    switch (questionType) {
      case 'daily':
        messages = buildDailyFortunePrompt(bazi, date || new Date());
        parser = parseDailyFortuneResponse;
        ttl = CACHE_TTL.DAILY_FORTUNE;
        break;
      case 'bazi':
        messages = buildBaziAnalysisPrompt(bazi);
        parser = parseBaziAnalysisResponse;
        ttl = CACHE_TTL.BAZI_ANALYSIS;
        break;
      case 'qa':
      default:
        if (!question) {
          return { code: 400, message: '问答模式需要提供具体问题' };
        }
        messages = buildQAReadingPrompt(bazi, questionType, question);
        parser = parseQAReadingResponse;
        ttl = CACHE_TTL.QA_READING;
        break;
    }

    const llmResponse = await llmManager.chat(messages, {
      temperature: 0.7,
      maxTokens: 2000
    });

    const outputCheck = await checkOutputSafety(llmResponse.content);
    if (!outputCheck.safe) {
      return { code: 500, message: 'AI生成内容未通过安全检查，请重试' };
    }

    const parsed = parser(outputCheck.filteredText);
    const result = {
      ...parsed,
      disclaimer: parsed.disclaimer || '以上内容仅供娱乐参考，请勿迷信。',
      model: llmResponse.model,
      provider: llmResponse.provider
    };

    await setCache(cacheKey, result, ttl);

    await consumeQuota(openid);

    await db.collection('reading_history').add({
      data: {
        openid,
        type: questionType,
        question: question || '',
        answer: outputCheck.filteredText,
        baziData: bazi,
        model: llmResponse.model,
        createdAt: db.serverDate()
      }
    });

    return {
      code: 0,
      data: result,
      fromCache: false
    };

  } catch (error) {
    console.error('AI reading error:', error);

    if (error.message.includes('timeout') || error.message.includes('Timeout')) {
      return { code: 504, message: 'AI服务响应超时，请稍后重试' };
    }

    if (error.message.includes('All LLM providers failed')) {
      return { code: 503, message: 'AI服务暂时不可用，请稍后重试' };
    }

    return { code: 500, message: 'AI解读失败，请稍后重试' };
  }
};
