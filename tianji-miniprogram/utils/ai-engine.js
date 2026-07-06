const app = getApp();

// 模拟AI解读（实际项目中接入AI API）
function generateAIReading(type, bazi, question) {
  const readings = {
    career: {
      templates: [
        '从你的八字来看，日主{dayMaster}属{wuxing}，今年天干地支与你的命宫形成{relation}之势。事业上{advice}。',
        '你的命盘中{wuxing}气较旺，适合从事与{relatedWork}相关的行业。近期{timing}是事业发展的关键期。',
        '八字中{pillar}柱显示，你在{area}方面有天赋。建议{action}，会有不错的收获。'
      ],
      advice: ['宜主动出击，贵人运旺', '宜稳扎稳打，厚积薄发', '宜拓展人脉，合作共赢']
    },
    wealth: {
      templates: [
        '财运方面，你的命盘显示{wuxing}为财星，当前运势{trend}。建议{advice}。',
        '从流年运势看，你的偏财运{level}，正财{stable}。适合{action}。',
        '你的八字中财星{position}，{timeframe}有进财之象，但需注意{warning}。'
      ]
    },
    love: {
      templates: [
        '感情运势上，你的{star}星动，{status}。{advice}。',
        '从命盘看，你的桃花位在{direction}，近期{timing}容易遇到心仪之人。',
        '八字中日柱{dayPillar}显示你在感情中{trait}，建议{advice}。'
      ]
    },
    general: {
      templates: [
        '综合来看，你当前处于{phase}阶段，{wuxing}气{level}。整体运势{trend}，建议{advice}。',
        '从命理角度分析，你的命局{pattern}，当前大运走{direction}。{summary}',
        '你的八字格局显示{insight}。近期需特别注意{focus}，把握{opportunity}。'
      ]
    }
  };

  const category = readings[type] || readings.general;
  const template = category.templates[Math.floor(Math.random() * category.templates.length)];

  const wuxingMap = { '金': '金', '木': '木', '水': '水', '火': '火', '土': '土' };
  const relatedWorks = { '金': '金融、科技', '木': '教育、文化', '水': '贸易、传媒', '火': '餐饮、娱乐', '土': '地产、农业' };
  const directions = ['东方', '南方', '西方', '北方', '东南', '西北'];

  let result = template
    .replace('{dayMaster}', bazi.dayMaster)
    .replace('{wuxing}', bazi.dayMasterWuxing)
    .replace('{relation}', ['三合', '六合', '相生', '比和'][Math.floor(Math.random() * 4)])
    .replace('{advice}', category.advice ? category.advice[Math.floor(Math.random() * category.advice.length)] : '顺势而为，保持积极心态')
    .replace('{relatedWork}', relatedWorks[bazi.dayMasterWuxing] || '创意类')
    .replace('{timing}', ['本月', '下月', '近期', '未来三个月'][Math.floor(Math.random() * 4)])
    .replace('{pillar}', ['年', '月', '日', '时'][Math.floor(Math.random() * 4)])
    .replace('{area}', ['领导力', '创新', '沟通协调', '技术钻研'][Math.floor(Math.random() * 4)])
    .replace('{action}', ['多参加行业交流活动', '提升专业技能', '寻找合作伙伴', '制定长期规划'][Math.floor(Math.random() * 4)])
    .replace('{trend}', ['上升', '平稳', '波动中向好'][Math.floor(Math.random() * 3)])
    .replace('{level}', ['旺盛', '平稳', '偏弱但将转旺'][Math.floor(Math.random() * 3)])
    .replace('{stable}', ['稳定', '有小波动', '稳中有升'][Math.floor(Math.random() * 3)])
    .replace('{position}', ['得位', '偏旺', '需要补充'][Math.floor(Math.random() * 3)])
    .replace('{timeframe}', ['本月内', '近期', '三个月内'][Math.floor(Math.random() * 3)])
    .replace('{warning}', ['避免冲动投资', '注意理财', '不宜借贷'][Math.floor(Math.random() * 3)])
    .replace('{star}', ['红鸾', '天喜', '咸池'][Math.floor(Math.random() * 3)])
    .replace('{status}', ['单身者有望脱单', '有伴者感情升温', '需注意沟通方式'][Math.floor(Math.random() * 3)])
    .replace('{direction}', directions[Math.floor(Math.random() * directions.length)])
    .replace('{dayPillar}', bazi.fourPillars.day)
    .replace('{trait}', ['重视精神契合', '追求稳定安全感', '渴望自由空间'][Math.floor(Math.random() * 3)])
    .replace('{phase}', ['转运', '上升', '调整'][Math.floor(Math.random() * 3)])
    .replace('{pattern}', ['五行较为平衡', '某方面偏旺需调和', '格局清奇'][Math.floor(Math.random() * 3)])
    .replace('{summary}', '保持平常心，好运自然来。')
    .replace('{insight}', '你具有独特的直觉和判断力')
    .replace('{focus}', ['人际关系', '身体健康', '事业发展'][Math.floor(Math.random() * 3)])
    .replace('{opportunity}', ['新的合作机会', '学习提升的机会', '展示才华的舞台'][Math.floor(Math.random() * 3)]);

  if (question) {
    result = '关于你问的"' + question + '"：\n\n' + result + '\n\n记住，命理只是参考，命运始终掌握在自己手中。';
  }

  return result;
}

module.exports = { generateAIReading };
