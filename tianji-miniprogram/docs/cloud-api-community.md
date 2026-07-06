# 社区 & 增值服务 — 云函数 API 文档

> 任务编号：5.1 / 5.3 / 5.6 / 5.7 | 负责：后端小算  
> 日期：2026-07-06

---

## 一、社区 API — `community`

### 通用说明

- 调用方式：`wx.cloud.callFunction({ name: 'community', data: { action, ...params } })`
- 鉴权：自动获取用户 openid，无需传参
- 响应格式：`{ code: 0, data: {...} }` 成功 / `{ code: -1, message: '...' }` 失败

### 1.1 createPost — 发帖

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `createPost` |
| content | string | 是 | 正文内容（≤2000字） |
| images | array | 否 | 图片 URL 列表（≤9张） |
| tag | string | 否 | 标签，默认 `讨论`。可选：讨论/还愿/分享/打卡/运势反馈 |
| nickname | string | 否 | 显示昵称 |
| avatar | string | 否 | 头像 URL |

**响应**：`{ _id, status, message }`

**内容安全**：自动调用微信 msgSecCheck，违规内容自动拦截或进入待审核状态。

### 1.2 getFeed — 获取帖子列表

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getFeed` |
| page | int | 否 | 页码，默认 1 |
| pageSize | int | 否 | 每页条数，默认 10，最大 50 |
| sortBy | string | 否 | `latest`（按时间）或 `hot`（按热度），默认 latest |
| tag | string | 否 | 按标签筛选 |

**响应**：`{ posts: [...], pagination: { page, pageSize, total, totalPages } }`

### 1.3 getPostDetail — 帖子详情

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getPostDetail` |
| postId | string | 是 | 帖子 ID |

**响应**：帖子完整数据，含 `liked`（当前用户是否点赞）和前 20 条顶级评论。

### 1.4 updatePost — 编辑帖子

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `updatePost` |
| postId | string | 是 | 帖子 ID |
| content | string | 否 | 新内容 |
| images | array | 否 | 新图片列表 |
| tag | string | 否 | 新标签 |

**权限**：仅作者可编辑。

### 1.5 deletePost — 删除帖子

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `deletePost` |
| postId | string | 是 | 帖子 ID |

**权限**：仅作者可删除。软删除（status → deleted）。

### 1.6 addComment — 发评论

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `addComment` |
| postId | string | 是 | 帖子 ID |
| content | string | 是 | 评论内容（≤500字） |
| replyToCommentId | string | 否 | 回复目标评论 ID（楼中楼） |
| replyToUser | string | 否 | 回复目标用户昵称 |

**响应**：`{ _id, message }`

### 1.7 getComments — 获取评论列表

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getComments` |
| postId | string | 是 | 帖子 ID |
| page | int | 否 | 页码 |
| pageSize | int | 否 | 每页条数 |

**响应**：`{ comments: [...], pagination }` — 每条评论含 `replies` 数组（楼中楼回复）。

### 1.8 likePost — 点赞/取消点赞

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `likePost` |
| postId | string | 是 | 帖子 ID |

**响应**：`{ liked: true/false }` — toggle 行为。

### 1.9 likeComment — 评论点赞

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `likeComment` |
| commentId | string | 是 | 评论 ID |

### 1.10 reportPost — 举报帖子

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `reportPost` |
| postId | string | 是 | 帖子 ID |
| reason | string | 是 | 举报原因 |
| description | string | 否 | 详细描述 |

---

## 二、合婚配对 API — `matchMaking`

### 2.1 calculate — 计算合婚

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `calculate` |
| bazi1 | object | 条件必填 | 甲方八字数据（与 profileId1 二选一） |
| bazi2 | object | 条件必填 | 乙方八字数据（与 profileId2 二选一） |
| profileId1 | string | 条件必填 | 甲方档案 ID |
| profileId2 | string | 条件必填 | 乙方档案 ID |
| name1 | string | 否 | 甲方姓名，默认"甲方" |
| name2 | string | 否 | 乙方姓名，默认"乙方" |

**响应**：
```json
{
  "_id": "记录ID",
  "scores": {
    "overall": 75,
    "tianGan": 80,
    "diZhi": 70,
    "wuXing": 65
  },
  "detail": {
    "tianGanHe": [{ "pillar": "年", "gan1": "甲", "gan2": "己", "he": "土" }],
    "diZhiLiuHe": [{ "pillar": "年", "zhi1": "子", "zhi2": "丑", "he": "土" }],
    "sanHe": [{ "type": "full", "element": "水", "zhi": ["申", "子", "辰"] }],
    "diZhiChong": [{ "pillar": "日", "zhi1": "子", "zhi2": "午" }]
  },
  "ai_report": "Markdown 格式的完整合婚报告"
}
```

### 2.2 getReport — 获取历史报告

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getReport` |
| recordId | string | 是 | 记录 ID |

### 2.3 getHistory — 合婚历史

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getHistory` |
| page | int | 否 | 页码 |
| pageSize | int | 否 | 每页条数 |

---

## 三、订阅消息推送 API — `subscribePush`

### 3.1 subscribe — 订阅

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `subscribe` |
| type | string | 是 | `dailyFortune` / `readingComplete` / `vipExpiry` |

### 3.2 unsubscribe — 取消订阅

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `unsubscribe` |
| type | string | 是 | 订阅类型 |

### 3.3 getSubscriptions — 查询订阅状态

**响应**：`{ subscriptions: [{ type, active, created_at }] }`

### 3.4 sendDailyFortune — 发送每日运势

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `sendDailyFortune` |
| toOpenid | string | 是 | 目标用户 |
| fortuneSummary | string | 否 | 运势摘要 |
| luckyElement | string | 否 | 幸运五行 |
| yiItems | string | 否 | 宜事项 |

### 3.5 sendReadingComplete — 解读完成通知

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `sendReadingComplete` |
| toOpenid | string | 是 | 目标用户 |
| readingType | string | 否 | 解读类型 |
| summary | string | 否 | 摘要 |

### 3.6 sendVipExpiry — VIP 到期提醒

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `sendVipExpiry` |
| toOpenid | string | 是 | 目标用户 |
| expireDate | string | 否 | 到期日期 |
| vipLevel | int | 否 | VIP 等级 |

### 3.7 batchSendDailyFortune — 批量推送每日运势

管理员操作，向所有订阅用户推送。每次最多处理 100 个用户。

---

## 四、内容安全审核 API — `contentReview`

### 公开操作

#### checkText — 文本检测

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `checkText` |
| content | string | 是 | 待检测文本 |

**响应**：`{ suggestion, blocked, label }`

#### checkImage — 图片检测

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `checkImage` |
| fileUrl | string | 是 | 图片 URL |

### 管理员操作（需 ADMIN_OPENIDS 权限）

#### getPendingList — 待审核列表

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getPendingList` |
| page | int | 否 | 页码 |
| pageSize | int | 否 | 每页条数 |
| type | string | 否 | 审核类型，默认 `post` |

#### getReportList — 举报列表

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `getReportList` |
| status | string | 否 | 举报状态，默认 `pending` |

#### approve — 审核通过

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `approve` |
| postId | string | 是 | 帖子 ID |

#### reject — 审核驳回

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `reject` |
| postId | string | 是 | 帖子 ID |
| reason | string | 否 | 驳回原因 |

#### banPost — 封禁帖子（从举报处理）

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 固定 `banPost` |
| postId | string | 是 | 帖子 ID |
| reportId | string | 否 | 关联举报 ID |
| reason | string | 否 | 封禁原因 |

---

## 五、环境变量

| 变量名 | 说明 |
|--------|------|
| `ADMIN_OPENIDS` | 管理员 openid 列表，逗号分隔 |
| `TPL_DAILY_FORTUNE` | 每日运势订阅消息模板 ID |
| `TPL_READING_COMPLETE` | 解读完成通知模板 ID |
| `TPL_VIP_EXPIRY` | VIP 到期提醒模板 ID |

---

## 六、数据集合

| 集合名 | 用途 |
|--------|------|
| `posts` | 社区帖子 |
| `comments` | 评论 |
| `posts_likes` | 帖子点赞记录 |
| `comments_likes` | 评论点赞记录 |
| `reports` | 举报记录 |
| `match_records` | 合婚记录 |
| `subscriptions` | 订阅消息记录 |

---

*文档版本: v1.0*  
*创建日期: 2026-07-06*
