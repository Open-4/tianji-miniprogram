# AI解读云函数 API文档

## 概述

AI解读云函数提供基于大语言模型的运势解读服务，支持每日运势、八字详解、问答解读三种模式。

**云函数名称**: `ai-reading`

**核心特性**:
- 多LLM提供商支持（DeepSeek/Qwen/GPT-4，自动降级）
- 智能缓存（24小时/7天/30天TTL）
- 速率限制（免费用户3次/天）
- 内容安全过滤（微信msgSecCheck + 敏感词替换）
- 流式输出支持（SSE）

---

## 接口定义

### 请求参数

```javascript
wx.cloud.callFunction({
  name: 'ai-reading',
  data: {
    questionType: 'daily' | 'bazi' | 'qa',  // 问题类型
    bazi: {                                   // 八字数据（必需）
      fourPillars: {
        year: '甲子',
        month: '丙寅',
        day: '戊午',
        hour: '壬戌'
      },
      dayMaster: '戊',
      dayMasterWuxing: '土',
      wuxing: {
        count: { '金': 1, '木': 2, '水': 1, '火': 3, '土': 1 },
        missing: [],
        strongest: '火',
        weakest: '金'
      },
      dayMaster: {
        strength: '偏强',
        favorable: ['金', '水'],
        unfavorable: ['火', '土']
      },
      zodiac: '鼠',
      xingzuo: '摩羯座'
    },
    question: '今年事业运势如何？',          // 问答模式必需
    date: {                                  // 每日运势可选
      year: 2026,
      month: 7,
      day: 6
    },
    stream: false                            // 是否流式输出
  }
})
```

### 参数说明

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| questionType | string | 是 | `daily`=每日运势, `bazi`=八字详解, `qa`=问答解读 |
| bazi | object | 是 | 完整八字数据（来自bazi云函数） |
| question | string | qa模式必填 | 用户具体问题 |
| date | object | 否 | 目标日期（默认今天） |
| stream | boolean | 否 | 是否启用流式输出（默认false） |

---

## 响应格式

### 成功响应（code: 0）

```javascript
{
  code: 0,
  data: {
    // daily模式
    scores: {
      overall: 4,
      career: 4,
      wealth: 3,
      love: 5,
      health: 3
    },
    luckyElements: {
      color: '红色',
      number: 8,
      direction: '正南'
    },
    yiJi: {
      yi: ['签约', '出行', '约会'],
      ji: ['争吵', '冲动消费']
    },
    summary: '今日运势不错，贵人运旺盛...',
    advice: ['事业方面宜主动出击', '财运平稳，适合理财'],
    
    // bazi/qa模式
    fullText: '完整的解读文本...',
    
    // 通用字段
    disclaimer: '以上内容仅供娱乐参考，请勿迷信。',
    model: 'deepseek-chat',
    provider: 'DeepSeek'
  },
  fromCache: false  // 是否来自缓存
}
```

### 错误响应

```javascript
// 速率限制
{
  code: 429,
  message: '今日免费次数已用完，升级日卡解锁无限次',
  upgradeInfo: {
    productName: 'AI解读日卡',
    price: 500,
    priceLabel: '¥5.00',
    benefits: ['无限次AI解读', '优先响应速度', '专属解读模板']
  }
}

// 参数错误
{
  code: 400,
  message: '缺少八字数据'
}

// 服务不可用
{
  code: 503,
  message: 'AI服务暂时不可用，请稍后重试'
}

// 超时
{
  code: 504,
  message: 'AI服务响应超时，请稍后重试'
}
```

---

## 使用示例

### 1. 每日运势解读

```javascript
const baziData = {
  fourPillars: { year: '甲子', month: '丙寅', day: '戊午', hour: '壬戌' },
  dayMaster: '戊',
  dayMasterWuxing: '土',
  wuxing: {
    count: { '金': 1, '木': 2, '水': 1, '火': 3, '土': 1 },
    missing: [],
    strongest: '火',
    weakest: '金'
  },
  dayMaster: {
    strength: '偏强',
    favorable: ['金', '水'],
    unfavorable: ['火', '土']
  },
  zodiac: '鼠',
  xingzuo: '摩羯座'
};

wx.cloud.callFunction({
  name: 'ai-reading',
  data: {
    questionType: 'daily',
    bazi: baziData,
    date: { year: 2026, month: 7, day: 6 }
  }
}).then(res => {
  if (res.result.code === 0) {
    const { scores, luckyElements, yiJi } = res.result.data;
    console.log('整体运势:', scores.overall, '星');
    console.log('幸运色:', luckyElements.color);
  } else if (res.result.code === 429) {
    console.log('免费次数已用完，提示升级');
  }
});
```

### 2. 八字详解

```javascript
wx.cloud.callFunction({
  name: 'ai-reading',
  data: {
    questionType: 'bazi',
    bazi: baziData
  }
}).then(res => {
  if (res.result.code === 0) {
    console.log(res.result.data.fullText);
  }
});
```

### 3. 问答解读

```javascript
wx.cloud.callFunction({
  name: 'ai-reading',
  data: {
    questionType: 'qa',
    bazi: baziData,
    question: '今年适合跳槽吗？'
  }
}).then(res => {
  if (res.result.code === 0) {
    console.log(res.result.data.fullText);
  }
});
```

---

## 缓存策略

| 问题类型 | 缓存时长 | 缓存键 |
|---------|---------|--------|
| daily（每日运势） | 24小时 | openid + bazi + date + questionType |
| qa（问答解读） | 7天 | openid + bazi + date + questionType |
| bazi（八字详解） | 30天 | openid + bazi + questionType |

**缓存命中**: 返回 `fromCache: true`，响应时间 <100ms

---

## 速率限制

- **免费用户**: 每日3次AI解读
- **超额处理**: 返回429错误码 + 升级提示
- **计数重置**: 每日0点自动重置

**查询剩余次数**:
```javascript
const { getUserUsageStats } = require('./common/rate-limiter');
const stats = await getUserUsageStats(openid);
console.log(`今日已用: ${stats.usedToday}/${stats.limit}`);
```

---

## 内容安全

### 输入过滤
- 微信msgSecCheck API检查
- 敏感问题拦截（自杀、暴力等）

### 输出过滤
- 敏感词替换（"命中注定" → "有可能"）
- 封建迷信内容过滤
- 自动添加免责声明

### 免责声明
所有AI回复自动附加：
```
⚠️ 以上内容仅供娱乐参考，请勿迷信。
```

---

## 流式输出

启用流式输出（`stream: true`）后，响应格式为SSE：

```
data: {"type":"chunk","content":"今"}
data: {"type":"chunk","content":"日"}
data: {"type":"chunk","content":"运势"}
data: [DONE]
```

**前端接入**:
```javascript
const request = wx.request({
  url: 'cloud://ai-reading',
  enableChunked: true,
  success(res) {
    // 处理SSE流
  }
});
```

---

## 错误码说明

| 错误码 | 说明 | 处理建议 |
|-------|------|---------|
| 0 | 成功 | - |
| 400 | 参数错误 | 检查请求参数 |
| 429 | 速率限制 | 提示用户升级 |
| 500 | 服务内部错误 | 稍后重试 |
| 503 | 服务不可用 | 稍后重试 |
| 504 | 请求超时 | 稍后重试 |

---

## 架构说明

```
┌─────────────┐
│   前端调用   │
└──────┬──────┘
       │
┌──────▼──────────────────────────────────────┐
│         AI Reading Cloud Function           │
├─────────────────────────────────────────────┤
│  1. 速率限制检查 (rate-limiter.js)          │
│  2. 输入安全检查 (content-safety.js)        │
│  3. 缓存查询 (cache.js)                     │
│  4. LLM调用 (llm-provider.js)               │
│     ├─ DeepSeek (首选)                      │
│     ├─ Qwen (降级)                          │
│     └─ GPT-4 (最终降级)                     │
│  5. 输出安全检查 (content-safety.js)        │
│  6. 缓存写入 (cache.js)                     │
│  7. 记录历史 (reading_history)              │
└─────────────────────────────────────────────┘
```

---

## 环境变量配置

需要在云开发控制台配置以下环境变量：

```bash
LLM_API_KEY_DEEPSEEK=sk-xxx
LLM_API_KEY_QWEN=sk-xxx
LLM_API_KEY_GPT4=sk-xxx
```

---

## 数据库集合

### ai_cache
缓存AI解读结果

```javascript
{
  key: 'cache_key_hash',
  value: { /* 解读结果 */ },
  expireAt: 1234567890,
  createdAt: 1234567890,
  updatedAt: 1234567890
}
```

### user_quotas
用户每日配额

```javascript
{
  openid: 'user_openid',
  date: 1234567890,  // 当日0点时间戳
  usedCount: 2,
  createdAt: 1234567890,
  updatedAt: 1234567890
}
```

### reading_history
解读历史记录

```javascript
{
  openid: 'user_openid',
  type: 'daily',
  question: '',
  answer: '解读内容',
  baziData: { /* 八字数据 */ },
  model: 'deepseek-chat',
  createdAt: Date
}
```
