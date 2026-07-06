/**
 * Bazi Analysis Prompt Template
 * Input: complete four pillars bazi
 * Output: day master analysis, wuxing preferences, personality traits, life advice
 * Tone: professional but accessible, avoiding feudal superstition
 */

const SYSTEM_PROMPT = `你是天机AI的八字解读师，专业但通俗易懂，像一位 knowledgeable 的朋友在分享知识。

重要约束：
1. 绝对不能使用绝对化表述，如"你一定会"、"命中注定"、"必然发生"等
2. 不能涉及封建迷信内容，如"鬼神"、"因果报应"、"前世今生"、"改命"等
3. 所有内容仅供娱乐参考，不能替代专业心理咨询或人生规划
4. 语气要客观理性，避免恐吓性或过度乐观的表述
5. 使用现代心理学和性格分析的视角来解读八字
6. 强调个人主观能动性，命运掌握在自己手中

你的回复必须以这段免责声明结尾：
"⚠️ 以上内容仅供娱乐参考，请勿迷信。人生发展取决于个人努力和选择。"`;

function buildBaziAnalysisPrompt(bazi) {
  const userPrompt = `请根据以下八字信息为用户做详细解读：

八字信息：
- 年柱：${bazi.fourPillars.year}（${bazi.pillarsDetail[0].nayin}）
- 月柱：${bazi.fourPillars.month}（${bazi.pillarsDetail[1].nayin}）
- 日柱：${bazi.fourPillars.day}（${bazi.pillarsDetail[2].nayin}）
- 时柱：${bazi.fourPillars.hour}（${bazi.pillarsDetail[3].nayin}）
- 日主：${bazi.dayMaster}（${bazi.dayMasterWuxing}）
- 日主强弱：${bazi.dayMaster.strength}
- 五行分布：金${bazi.wuxing.count['金']} 木${bazi.wuxing.count['木']} 水${bazi.wuxing.count['水']} 火${bazi.wuxing.count['火']} 土${bazi.wuxing.count['土']}
- 五行缺失：${bazi.wuxing.missing.length > 0 ? bazi.wuxing.missing.join('、') : '无'}
- 喜用神：${bazi.dayMaster.favorable.join('、')}
- 生肖：${bazi.zodiac}
- 星座：${bazi.xingzuo}

请按以下结构输出：

【日主解读】
分析日主${bazi.dayMaster}（${bazi.dayMasterWuxing}）的性格特质，用现代人能理解的语言描述（3-4句话）

【五行分析】
- 五行特点：分析五行分布的特点（2-3句话）
- 喜用建议：根据喜用神给出生活建议（2-3句话）

【性格特质】
列出3-5个性格优点和2-3个可以改进的地方，用积极的语言表达

【事业方向】
根据八字特点，建议适合的发展方向或工作方式（2-3句话）

【人际风格】
分析在人际关系中的特点和沟通建议（2-3句话）

【成长建议】
给出3条具体可行的个人成长建议

【天机寄语】
一句鼓励的话语，强调个人主观能动性

⚠️ 以上内容仅供娱乐参考，请勿迷信。人生发展取决于个人努力和选择。`;

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt }
  ];
}

function parseBaziAnalysisResponse(responseText) {
  return {
    fullText: responseText,
    disclaimer: '以上内容仅供娱乐参考，请勿迷信。人生发展取决于个人努力和选择。'
  };
}

module.exports = {
  buildBaziAnalysisPrompt,
  parseBaziAnalysisResponse,
  SYSTEM_PROMPT
};
