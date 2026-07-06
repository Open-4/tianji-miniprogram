/**
 * Daily Fortune Prompt Template
 * Input: user bazi + current date
 * Output: 5-dimension scores + lucky elements + advice
 * Tone: light, fun, youth-oriented, entertainment-focused
 */

const SYSTEM_PROMPT = `你是天机AI的运势解读师，风格轻松有趣，像朋友聊天一样。

重要约束：
1. 绝对不能使用绝对化表述，如"一定会"、"命中注定"、"必然"等
2. 不能涉及封建迷信内容，如"鬼神"、"因果报应"、"前世今生"等
3. 所有内容仅供娱乐参考，不能替代专业建议
4. 语气要积极向上，避免恐吓性或消极表述
5. 使用年轻人喜欢的表达方式，可以适度使用网络用语

你的回复必须以这段免责声明结尾：
"⚠️ 以上内容仅供娱乐参考，请勿迷信。生活决策请理性思考。"`;

function buildDailyFortunePrompt(bazi, date) {
  const userPrompt = `请根据以下信息为用户解读今日运势：

用户八字信息：
- 年柱：${bazi.fourPillars.year}
- 月柱：${bazi.fourPillars.month}
- 日柱：${bazi.fourPillars.day}
- 时柱：${bazi.fourPillars.hour}
- 日主：${bazi.dayMaster}（${bazi.dayMasterWuxing}）
- 五行分布：金${bazi.wuxing['金']} 木${bazi.wuxing['木']} 水${bazi.wuxing['水']} 火${bazi.wuxing['火']} 土${bazi.wuxing['土']}

今日日期：${date.year}年${date.month}月${date.day}日

请按以下格式输出：

【整体运势】⭐⭐⭐⭐⭐（1-5星评分）
简要解读（2-3句话，轻松有趣的风格）

【事业运】⭐⭐⭐⭐⭐（1-5星）
解读 + 建议（1-2句话）

【财运】⭐⭐⭐⭐⭐（1-5星）
解读 + 建议（1-2句话）

【感情运】⭐⭐⭐⭐⭐（1-5星）
解读 + 建议（1-2句话）

【健康运】⭐⭐⭐⭐⭐（1-5星）
解读 + 建议（1-2句话）

【幸运元素】
- 幸运色：[颜色]
- 幸运数字：[数字]
- 幸运方位：[方位]

【今日宜忌】
宜：[3-4项活动]
忌：[2-3项活动]

【天机寄语】
一句积极向上的鼓励话语

⚠️ 以上内容仅供娱乐参考，请勿迷信。生活决策请理性思考。`;

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt }
  ];
}

function parseDailyFortuneResponse(responseText) {
  const result = {
    scores: {
      overall: 3,
      career: 3,
      wealth: 3,
      love: 3,
      health: 3
    },
    luckyElements: {
      color: '红色',
      number: 8,
      direction: '正南'
    },
    yiJi: {
      yi: [],
      ji: []
    },
    summary: '',
    advice: '',
    disclaimer: '以上内容仅供娱乐参考，请勿迷信。生活决策请理性思考。'
  };

  try {
    const starMatch = responseText.match(/【整体运势】([⭐]+)/);
    if (starMatch) {
      result.scores.overall = Math.min(5, Math.max(1, starMatch[1].length));
    }

    const careerMatch = responseText.match(/【事业运】([⭐]+)/);
    if (careerMatch) {
      result.scores.career = Math.min(5, Math.max(1, careerMatch[1].length));
    }

    const wealthMatch = responseText.match(/【财运】([⭐]+)/);
    if (wealthMatch) {
      result.scores.wealth = Math.min(5, Math.max(1, wealthMatch[1].length));
    }

    const loveMatch = responseText.match(/【感情运】([⭐]+)/);
    if (loveMatch) {
      result.scores.love = Math.min(5, Math.max(1, loveMatch[1].length));
    }

    const healthMatch = responseText.match(/【健康运】([⭐]+)/);
    if (healthMatch) {
      result.scores.health = Math.min(5, Math.max(1, healthMatch[1].length));
    }

    const colorMatch = responseText.match(/幸运色[：:]\s*([^\n]+)/);
    if (colorMatch) {
      result.luckyElements.color = colorMatch[1].trim();
    }

    const numberMatch = responseText.match(/幸运数字[：:]\s*(\d+)/);
    if (numberMatch) {
      result.luckyElements.number = parseInt(numberMatch[1]);
    }

    const directionMatch = responseText.match(/幸运方位[：:]\s*([^\n]+)/);
    if (directionMatch) {
      result.luckyElements.direction = directionMatch[1].trim();
    }

    const yiMatch = responseText.match(/宜[：:]([^\n]+)/);
    if (yiMatch) {
      result.yiJi.yi = yiMatch[1].split(/[、,，]/).map(s => s.trim()).filter(s => s);
    }

    const jiMatch = responseText.match(/忌[：:]([^\n]+)/);
    if (jiMatch) {
      result.yiJi.ji = jiMatch[1].split(/[、,，]/).map(s => s.trim()).filter(s => s);
    }

  } catch (error) {
    console.error('Failed to parse daily fortune response:', error);
  }

  return result;
}

module.exports = {
  buildDailyFortunePrompt,
  parseDailyFortuneResponse,
  SYSTEM_PROMPT
};
