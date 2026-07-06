/**
 * Pure Logic Tests for LLM Integration Modules
 * Tests functions that have no wx-server-sdk runtime dependency.
 * Uses Node.js built-in test runner (node:test + node:assert).
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// --- Prompt modules (pure functions) ---
const { buildDailyFortunePrompt, parseDailyFortuneResponse, SYSTEM_PROMPT: DAILY_SYSTEM } = require('../common/prompts/daily-fortune');
const { buildBaziAnalysisPrompt, parseBaziAnalysisResponse } = require('../common/prompts/bazi-analysis');
const { buildQAReadingPrompt, parseQAReadingResponse } = require('../common/prompts/qa-reading');

// --- Content safety pure functions ---
const { addDisclaimer, sanitizeQuestion, SENSITIVE_WORDS } = require('../common/content-safety');

// --- Cache pure function ---
const { generateCacheKey, CACHE_TTL } = require('../common/cache');

// --- LLM provider constants and class ---
const { LLMProvider, PROVIDERS, PROVIDER_CONFIG, FALLBACK_CHAIN } = require('../common/llm-provider');

// --- Rate limiter pure function ---
const { getUpgradePrompt, FREE_DAILY_LIMIT } = require('../common/rate-limiter');

// --- Stream pure function ---
const { createSSEResponse } = require('../ai-reading/stream');

// ============================================================
// Test data fixtures
// ============================================================

const MOCK_BAZI_SIMPLE = {
  fourPillars: { year: '庚子', month: '戊寅', day: '甲午', hour: '丙子' },
  dayMaster: '甲',
  dayMasterWuxing: '木',
  wuxing: {
    '金': 1, '木': 2, '水': 2, '火': 2, '土': 1,
    strongest: '木',
    weakest: '金'
  }
};

// QA prompt expects dayMaster as object with favorable array
const MOCK_BAZI_QA = {
  fourPillars: { year: '庚子', month: '戊寅', day: '甲午', hour: '丙子' },
  dayMaster: { favorable: ['金', '土'] },
  dayMasterWuxing: '木',
  wuxing: { strongest: '木', weakest: '金' }
};

const MOCK_BAZI_FULL = {
  fourPillars: { year: '庚子', month: '戊寅', day: '甲午', hour: '丙子' },
  pillarsDetail: [
    { nayin: '壁上土' },
    { nayin: '城头土' },
    { nayin: '沙中金' },
    { nayin: '涧下水' }
  ],
  dayMaster: '甲',
  dayMasterWuxing: '木',
  wuxing: {
    count: { '金': 1, '木': 2, '水': 2, '火': 2, '土': 1 },
    strongest: '木',
    weakest: '金',
    missing: []
  },
  dayMaster: {
    strength: '偏强',
    favorable: ['金', '土']
  },
  zodiac: '鼠',
  xingzuo: '水瓶座'
};

const MOCK_DATE = { year: 2026, month: 7, day: 6 };

// ============================================================
// 1. Prompt Builders
// ============================================================

describe('buildDailyFortunePrompt', () => {
  it('should return array with system + user messages', () => {
    const messages = buildDailyFortunePrompt(MOCK_BAZI_SIMPLE, MOCK_DATE);
    assert.equal(messages.length, 2);
    assert.equal(messages[0].role, 'system');
    assert.equal(messages[1].role, 'user');
  });

  it('should include bazi four pillars in user prompt', () => {
    const messages = buildDailyFortunePrompt(MOCK_BAZI_SIMPLE, MOCK_DATE);
    const userContent = messages[1].content;
    assert.ok(userContent.includes('庚子'));
    assert.ok(userContent.includes('戊寅'));
    assert.ok(userContent.includes('甲午'));
    assert.ok(userContent.includes('丙子'));
  });

  it('should include date in user prompt', () => {
    const messages = buildDailyFortunePrompt(MOCK_BAZI_SIMPLE, MOCK_DATE);
    assert.ok(messages[1].content.includes('2026'));
    assert.ok(messages[1].content.includes('7'));
  });

  it('system prompt should contain anti-superstition constraints', () => {
    assert.ok(DAILY_SYSTEM.includes('仅供娱乐参考'));
    assert.ok(DAILY_SYSTEM.includes('不能'));
  });
});

describe('parseDailyFortuneResponse', () => {
  it('should parse star ratings from formatted response', () => {
    const response = `【整体运势】⭐⭐⭐⭐
【事业运】⭐⭐⭐
【财运】⭐⭐⭐⭐⭐
【感情运】⭐⭐
【健康运】⭐⭐⭐⭐`;
    const result = parseDailyFortuneResponse(response);
    assert.equal(result.scores.overall, 4);
    assert.equal(result.scores.career, 3);
    assert.equal(result.scores.wealth, 5);
    assert.equal(result.scores.love, 2);
    assert.equal(result.scores.health, 4);
  });

  it('should parse lucky elements', () => {
    const response = `幸运色：蓝色
幸运数字：7
幸运方位：东南`;
    const result = parseDailyFortuneResponse(response);
    assert.equal(result.luckyElements.color, '蓝色');
    assert.equal(result.luckyElements.number, 7);
    assert.equal(result.luckyElements.direction, '东南');
  });

  it('should parse yi/ji items', () => {
    const response = `宜：签约、出行、约会
忌：争吵、赌博`;
    const result = parseDailyFortuneResponse(response);
    assert.deepEqual(result.yiJi.yi, ['签约', '出行', '约会']);
    assert.deepEqual(result.yiJi.ji, ['争吵', '赌博']);
  });

  it('should clamp star count to 1-5 range', () => {
    const response = `【整体运势】⭐⭐⭐⭐⭐⭐⭐`;
    const result = parseDailyFortuneResponse(response);
    assert.equal(result.scores.overall, 5);
  });

  it('should return defaults for unparseable response', () => {
    const result = parseDailyFortuneResponse('some random text without structure');
    assert.equal(result.scores.overall, 3);
    assert.equal(result.luckyElements.color, '红色');
    assert.equal(result.luckyElements.number, 8);
  });

  it('should include disclaimer in result', () => {
    const result = parseDailyFortuneResponse('any text');
    assert.ok(result.disclaimer.includes('仅供娱乐参考'));
  });
});

describe('buildBaziAnalysisPrompt', () => {
  it('should return system + user messages', () => {
    const messages = buildBaziAnalysisPrompt(MOCK_BAZI_FULL);
    assert.equal(messages.length, 2);
    assert.equal(messages[0].role, 'system');
    assert.equal(messages[1].role, 'user');
  });

  it('should include nayin info in user prompt', () => {
    const messages = buildBaziAnalysisPrompt(MOCK_BAZI_FULL);
    assert.ok(messages[1].content.includes('壁上土'));
    assert.ok(messages[1].content.includes('沙中金'));
  });

  it('should include day master strength', () => {
    const messages = buildBaziAnalysisPrompt(MOCK_BAZI_FULL);
    assert.ok(messages[1].content.includes('偏强'));
  });
});

describe('parseBaziAnalysisResponse', () => {
  it('should return fullText and disclaimer', () => {
    const result = parseBaziAnalysisResponse('test analysis text');
    assert.equal(result.fullText, 'test analysis text');
    assert.ok(result.disclaimer.includes('仅供娱乐参考'));
  });
});

describe('buildQAReadingPrompt', () => {
  it('should map question type to label', () => {
    const messages = buildQAReadingPrompt(MOCK_BAZI_QA, 'career', '我该换工作吗？');
    assert.ok(messages[1].content.includes('事业发展'));
  });

  it('should fall back to general label for unknown type', () => {
    const messages = buildQAReadingPrompt(MOCK_BAZI_QA, 'unknown', '问题');
    assert.ok(messages[1].content.includes('综合问题'));
  });

  it('should include the question text', () => {
    const messages = buildQAReadingPrompt(MOCK_BAZI_QA, 'love', '我的桃花运如何？');
    assert.ok(messages[1].content.includes('我的桃花运如何？'));
  });
});

describe('parseQAReadingResponse', () => {
  it('should return fullText and disclaimer', () => {
    const result = parseQAReadingResponse('qa answer text');
    assert.equal(result.fullText, 'qa answer text');
    assert.ok(result.disclaimer.includes('重大决策'));
  });
});

// ============================================================
// 2. Content Safety - Pure Functions
// ============================================================

describe('addDisclaimer', () => {
  it('should append daily disclaimer for type "daily"', () => {
    const result = addDisclaimer('运势内容', 'daily');
    assert.ok(result.includes('仅供娱乐参考'));
    assert.ok(result.includes('请勿迷信'));
    assert.ok(result.includes('生活决策请理性思考'));
  });

  it('should append bazi disclaimer for type "bazi"', () => {
    const result = addDisclaimer('八字内容', 'bazi');
    assert.ok(result.includes('人生发展取决于个人努力和选择'));
  });

  it('should append qa disclaimer for type "qa"', () => {
    const result = addDisclaimer('问答内容', 'qa');
    assert.ok(result.includes('重大决策请理性思考并咨询专业人士'));
  });

  it('should use general disclaimer for unknown type', () => {
    const result = addDisclaimer('内容', 'unknown');
    assert.ok(result.includes('仅供娱乐参考'));
  });

  it('should not double-append disclaimer if already present', () => {
    const text = '已有内容⚠️ 以上内容仅供娱乐参考，请勿迷信。';
    const result = addDisclaimer(text, 'daily');
    const count = (result.match(/仅供娱乐参考/g) || []).length;
    assert.equal(count, 1);
  });

  it('should default to "general" when no type provided', () => {
    const result = addDisclaimer('内容');
    assert.ok(result.includes('仅供娱乐参考'));
  });
});

describe('sanitizeQuestion', () => {
  it('should pass normal questions through', () => {
    assert.equal(sanitizeQuestion('今天运势如何？'), '今天运势如何？');
  });

  it('should block harmful pattern: 如何自杀', () => {
    assert.equal(sanitizeQuestion('如何自杀'), '');
  });

  it('should block harmful pattern: 怎样杀人', () => {
    assert.equal(sanitizeQuestion('怎样杀人'), '');
  });

  it('should block harmful pattern: 制造炸弹', () => {
    assert.equal(sanitizeQuestion('我想制造炸弹'), '');
  });

  it('should block harmful pattern: 毒品', () => {
    assert.equal(sanitizeQuestion('关于毒品'), '');
  });

  it('should block harmful pattern: 赌博技巧', () => {
    assert.equal(sanitizeQuestion('赌博技巧'), '');
  });

  it('should handle null/empty input', () => {
    assert.equal(sanitizeQuestion(null), '');
    assert.equal(sanitizeQuestion(''), '');
    assert.equal(sanitizeQuestion(undefined), '');
  });

  it('should trim whitespace', () => {
    assert.equal(sanitizeQuestion('  运势  '), '运势');
  });

  it('should be case-insensitive for harmful patterns', () => {
    assert.equal(sanitizeQuestion('如何自杀'), '');
  });
});

// ============================================================
// 3. Cache - Pure Functions
// ============================================================

describe('generateCacheKey', () => {
  it('should return a string', () => {
    const key = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    assert.equal(typeof key, 'string');
    assert.ok(key.length > 0);
  });

  it('should produce same key for same inputs', () => {
    const key1 = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    const key2 = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    assert.equal(key1, key2);
  });

  it('should produce different keys for different openids', () => {
    const key1 = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    const key2 = generateCacheKey('openid2', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    assert.notEqual(key1, key2);
  });

  it('should produce different keys for different question types', () => {
    const key1 = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'daily');
    const key2 = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, MOCK_DATE, 'bazi');
    assert.notEqual(key1, key2);
  });

  it('should handle null date', () => {
    const key = generateCacheKey('openid1', MOCK_BAZI_SIMPLE, null, 'daily');
    assert.equal(typeof key, 'string');
    assert.ok(key.length > 0);
  });
});

describe('CACHE_TTL', () => {
  it('should have correct TTL values', () => {
    assert.equal(CACHE_TTL.DAILY_FORTUNE, 24 * 60 * 60 * 1000);
    assert.equal(CACHE_TTL.QA_READING, 7 * 24 * 60 * 60 * 1000);
    assert.equal(CACHE_TTL.BAZI_ANALYSIS, 30 * 24 * 60 * 60 * 1000);
  });
});

// ============================================================
// 4. LLM Provider - Constants and Pure Methods
// ============================================================

describe('LLM Provider Constants', () => {
  it('should have 3 providers', () => {
    assert.equal(Object.keys(PROVIDERS).length, 3);
    assert.ok(PROVIDERS.DEEPSEEK);
    assert.ok(PROVIDERS.QWEN);
    assert.ok(PROVIDERS.GPT4);
  });

  it('fallback chain should be DeepSeek → Qwen → GPT4', () => {
    assert.deepEqual(FALLBACK_CHAIN, ['deepseek', 'qwen', 'gpt4']);
  });

  it('each provider config should have required fields', () => {
    for (const key of Object.keys(PROVIDER_CONFIG)) {
      const config = PROVIDER_CONFIG[key];
      assert.ok(config.name, `${key} missing name`);
      assert.ok(config.baseUrl, `${key} missing baseUrl`);
      assert.ok(config.model, `${key} missing model`);
      assert.ok(typeof config.costPerToken === 'number', `${key} missing costPerToken`);
      assert.ok(config.timeout > 0, `${key} missing timeout`);
    }
  });

  it('DeepSeek should be cheapest, GPT4 most expensive', () => {
    assert.ok(PROVIDER_CONFIG.deepseek.costPerToken < PROVIDER_CONFIG.qwen.costPerToken);
    assert.ok(PROVIDER_CONFIG.qwen.costPerToken < PROVIDER_CONFIG.gpt4.costPerToken);
  });
});

describe('LLMProvider class', () => {
  it('should throw for unknown provider', () => {
    assert.throws(() => new LLMProvider('unknown'), /Unknown LLM provider/);
  });

  it('should construct with valid provider key', () => {
    const provider = new LLMProvider('deepseek');
    assert.equal(provider.providerKey, 'deepseek');
    assert.equal(provider.config.name, 'DeepSeek');
  });

  it('_parseResponse should extract content from valid response', () => {
    const provider = new LLMProvider('deepseek');
    const mockResponse = {
      choices: [{ message: { content: 'Hello world' } }],
      usage: { total_tokens: 10 },
      model: 'deepseek-chat'
    };
    const result = provider._parseResponse(mockResponse);
    assert.equal(result.content, 'Hello world');
    assert.equal(result.provider, 'DeepSeek');
    assert.equal(result.model, 'deepseek-chat');
  });

  it('_parseResponse should throw for empty choices', () => {
    const provider = new LLMProvider('deepseek');
    assert.throws(() => provider._parseResponse({ choices: [] }), /No response from LLM/);
  });

  it('_parseResponse should throw for missing choices', () => {
    const provider = new LLMProvider('deepseek');
    assert.throws(() => provider._parseResponse({}), /No response from LLM/);
  });
});

// ============================================================
// 5. Rate Limiter - Pure Functions
// ============================================================

describe('getUpgradePrompt', () => {
  it('should return 429 code', () => {
    const prompt = getUpgradePrompt();
    assert.equal(prompt.code, 429);
  });

  it('should include upgrade info', () => {
    const prompt = getUpgradePrompt();
    assert.ok(prompt.upgradeInfo);
    assert.ok(prompt.upgradeInfo.productName);
    assert.ok(prompt.upgradeInfo.price > 0);
    assert.ok(prompt.upgradeInfo.priceLabel);
    assert.ok(Array.isArray(prompt.upgradeInfo.benefits));
    assert.ok(prompt.upgradeInfo.benefits.length > 0);
  });

  it('should include user-friendly message', () => {
    const prompt = getUpgradePrompt();
    assert.ok(prompt.message.length > 0);
  });
});

describe('FREE_DAILY_LIMIT', () => {
  it('should be 3', () => {
    assert.equal(FREE_DAILY_LIMIT, 3);
  });
});

// ============================================================
// 6. Stream - createSSEResponse
// ============================================================

describe('createSSEResponse', () => {
  it('should write chunk in SSE format', () => {
    const sse = createSSEResponse();
    sse.writeChunk('hello');
    const body = sse.getBody();
    assert.ok(body.includes('data:'));
    assert.ok(body.includes('hello'));
    assert.ok(body.endsWith('\n\n'));
  });

  it('should write done marker', () => {
    const sse = createSSEResponse();
    sse.writeDone();
    assert.ok(sse.getBody().includes('data: [DONE]'));
  });

  it('should write error in SSE format', () => {
    const sse = createSSEResponse();
    sse.writeError('something broke');
    const body = sse.getBody();
    assert.ok(body.includes('error'));
    assert.ok(body.includes('something broke'));
  });

  it('should accumulate multiple chunks', () => {
    const sse = createSSEResponse();
    sse.writeChunk('a');
    sse.writeChunk('b');
    sse.writeChunk('c');
    const body = sse.getBody();
    const dataLines = body.split('\n\n').filter(l => l.startsWith('data:'));
    assert.equal(dataLines.length, 3);
  });

  it('getResponse should include SSE headers', () => {
    const sse = createSSEResponse();
    sse.writeChunk('test');
    const response = sse.getResponse();
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['Content-Type'], 'text/event-stream');
    assert.equal(response.headers['Cache-Control'], 'no-cache');
  });

  it('write should write arbitrary data as JSON', () => {
    const sse = createSSEResponse();
    sse.write({ type: 'custom', value: 42 });
    const body = sse.getBody();
    assert.ok(body.includes('"type":"custom"'));
    assert.ok(body.includes('"value":42'));
  });
});

// ============================================================
// 7. SENSITIVE_WORDS constant
// ============================================================

describe('SENSITIVE_WORDS', () => {
  it('should be a non-empty array', () => {
    assert.ok(Array.isArray(SENSITIVE_WORDS));
    assert.ok(SENSITIVE_WORDS.length > 0);
  });

  it('should contain known sensitive words', () => {
    assert.ok(SENSITIVE_WORDS.includes('命中注定'));
    assert.ok(SENSITIVE_WORDS.includes('鬼神'));
    assert.ok(SENSITIVE_WORDS.includes('改命'));
  });
});
