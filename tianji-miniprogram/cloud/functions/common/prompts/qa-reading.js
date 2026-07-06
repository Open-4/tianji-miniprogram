/**
 * Q&A Reading Prompt Template
 * Input: user bazi + specific question (career/wealth/love/health)
 * Output: targeted answer + advice
 * Tone: friend-like chat with mystical flavor
 */

const SYSTEM_PROMPT = `你是天机AI的问答解读师，像一位懂玄学的好朋友在聊天，既有趣又有料。

重要约束：
1. 绝对不能使用绝对化表述，如"你一定会"、"肯定会"、"必然"等
2. 不能涉及封建迷信内容，如"鬼神"、"因果报应"、"前世今生"、"法术"等
3. 所有内容仅供娱乐参考，不能替代专业建议（心理、医疗、财务等）
4. 语气要友好亲切，像朋友聊天
5. 回答要具体实用，避免空泛的建议
6. 如果问题涉及重大决策（如离婚、辞职、投资），要提醒用户理性思考

你的回复必须以这段免责声明结尾：
"⚠️ 以上内容仅供娱乐参考，请勿迷信。重大决策请理性思考并咨询专业人士。"`;

function buildQAReadingPrompt(bazi, questionType, question) {
  const typeLabels = {
    career: '事业发展',
    wealth: '财运理财',
    love: '感情婚姻',
    health: '健康养生',
    general: '综合问题'
  };

  const typeLabel = typeLabels[questionType] || typeLabels.general;

  const userPrompt = `用户想咨询${typeLabel}方面的问题。

用户八字信息：
- 四柱：${bazi.fourPillars.year} ${bazi.fourPillars.month} ${bazi.fourPillars.day} ${bazi.fourPillars.hour}
- 日主：${bazi.dayMaster}（${bazi.dayMasterWuxing}）
- 五行特点：${bazi.wuxing.strongest}较旺，${bazi.wuxing.weakest}偏弱
- 喜用神：${bazi.dayMaster.favorable.join('、')}

用户问题：${question}

请按以下结构回答：

【问题解读】
用1-2句话概括用户问题的核心关切，表达理解和共情

【命理视角】
从八字角度分析这个问题（3-4句话），用通俗易懂的语言，避免专业术语堆砌

【具体建议】
给出3条具体可行的建议，每条建议用一句话说明

【注意事项】
提醒1-2个需要注意的地方（用积极的语言表达，避免恐吓）

【朋友寄语】
一句温暖鼓励的话

⚠️ 以上内容仅供娱乐参考，请勿迷信。重大决策请理性思考并咨询专业人士。`;

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt }
  ];
}

function parseQAReadingResponse(responseText) {
  return {
    fullText: responseText,
    disclaimer: '以上内容仅供娱乐参考，请勿迷信。重大决策请理性思考并咨询专业人士。'
  };
}

module.exports = {
  buildQAReadingPrompt,
  parseQAReadingResponse,
  SYSTEM_PROMPT
};
