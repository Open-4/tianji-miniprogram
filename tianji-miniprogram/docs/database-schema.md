# 天机 - 数据库Schema设计

## ER图

```
┌─────────────────────┐       ┌─────────────────────┐
│      users          │       │   bazi_profiles     │
├─────────────────────┤       ├─────────────────────┤
│ _id (PK)            │──1:N──│ _id (PK)            │
│ openid (unique)     │       │ openid (FK→users)   │
│ unionid             │       │ name                │
│ nickname            │       │ gender              │
│ avatar              │       │ birthDate           │
│ vipLevel            │       │ birthTime           │
│ tianjiCoins         │       │ birthPlace          │
│ createdAt           │       │ pillars             │
│ lastLoginAt         │       │ ├ yearPillar        │
└─────────────────────┘       │ ├ monthPillar       │
          │                   │ ├ dayPillar         │
          │ 1:N               │ └ hourPillar        │
          ▼                   │ wuxing              │
┌─────────────────────┐       │ ├ metal             │
│  reading_history    │       │ ├ wood              │
├─────────────────────┤       │ ├ water             │
│ _id (PK)            │       │ ├ fire              │
│ openid (FK→users)   │       │ └ earth             │
│ type                │       │ missingElements     │
│ question            │       │ zodiac              │
│ answer              │       │ dayMaster           │
│ baziProfileId       │       │ createdAt           │
│ createdAt           │       └─────────────────────┘
└─────────────────────┘
          │
          │
┌─────────────────────┐       ┌─────────────────────┐
│      orders         │       │  community_posts    │
├─────────────────────┤       ├─────────────────────┤
│ _id (PK)            │       │ _id (PK)            │
│ openid (FK→users)   │       │ openid (FK→users)   │
│ productId           │       │ nickname            │
│ productName         │       │ avatar              │
│ amount              │       │ content             │
│ status              │       │ tag                 │
│ paymentMethod       │       │ images              │
│ transactionId       │       │ likesCount          │
│ createdAt           │       │ commentsCount       │
│ paidAt              │       │ createdAt           │
└─────────────────────┘       │ updatedAt           │
                              └─────────────────────┘
```

## 集合定义

### 1. users（用户表）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 自动 | 文档ID |
| openid | string | 是 | 微信openid，唯一索引 |
| unionid | string | 否 | 微信unionid |
| nickname | string | 是 | 昵称，默认"天机用户" |
| avatar | string | 否 | 头像URL |
| vipLevel | number | 是 | VIP等级 0=免费 1=月卡 2=年卡 3=终身 |
| tianjiCoins | number | 是 | 天机币余额，新用户默认100 |
| createdAt | date | 是 | 注册时间 |
| lastLoginAt | date | 是 | 最后登录时间 |

**索引**: openid (unique)

### 2. bazi_profiles（八字档案表）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 自动 | 文档ID |
| openid | string | 是 | 关联用户 |
| name | string | 否 | 档案名称 |
| gender | string | 是 | 性别 male/female |
| birthDate | string | 是 | 出生日期 YYYY-MM-DD |
| birthTime | string | 是 | 出生时辰 HH:mm |
| birthPlace | string | 否 | 出生地点 |
| pillars | object | 是 | 四柱数据 |
| pillars.yearPillar | string | 是 | 年柱 (如"甲子") |
| pillars.monthPillar | string | 是 | 月柱 |
| pillars.dayPillar | string | 是 | 日柱 |
| pillars.hourPillar | string | 是 | 时柱 |
| wuxing | object | 是 | 五行分布 |
| wuxing.metal | number | 是 | 金数量 |
| wuxing.wood | number | 是 | 木数量 |
| wuxing.water | number | 是 | 水数量 |
| wuxing.fire | number | 是 | 火数量 |
| wuxing.earth | number | 是 | 土数量 |
| missingElements | array | 是 | 缺失五行列表 |
| zodiac | string | 是 | 生肖 |
| dayMaster | string | 是 | 日主 |
| createdAt | date | 是 | 创建时间 |

**索引**: openid + createdAt (desc)

### 3. reading_history（解读历史表）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 自动 | 文档ID |
| openid | string | 是 | 关联用户 |
| type | string | 是 | 类型: fortune/bazi/ai_reading/compatibility |
| question | string | 否 | 用户问题 |
| answer | string | 是 | AI回复内容 |
| baziProfileId | string | 否 | 关联八字档案 |
| createdAt | date | 是 | 创建时间 |

**索引**: openid + createdAt (desc), type

### 4. orders（订单表）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 自动 | 文档ID |
| openid | string | 是 | 关联用户 |
| productId | string | 是 | 商品ID |
| productName | string | 是 | 商品名称 |
| amount | number | 是 | 金额（分） |
| status | string | 是 | pending/paid/refunded/closed |
| paymentMethod | string | 否 | 支付方式 |
| transactionId | string | 否 | 微信支付交易号 |
| createdAt | date | 是 | 创建时间 |
| paidAt | date | 否 | 支付时间 |

**索引**: openid + createdAt (desc), status

### 5. community_posts（社区帖子表）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| _id | string | 自动 | 文档ID |
| openid | string | 是 | 关联用户 |
| nickname | string | 是 | 发帖时昵称 |
| avatar | string | 否 | 发帖时头像 |
| content | string | 是 | 帖子内容 |
| tag | string | 否 | 标签：还愿/分享/运势反馈/求助 |
| images | array | 否 | 图片URL列表 |
| likesCount | number | 是 | 点赞数，默认0 |
| commentsCount | number | 是 | 评论数，默认0 |
| createdAt | date | 是 | 创建时间 |
| updatedAt | date | 是 | 更新时间 |

**索引**: createdAt (desc), likesCount (desc)

## 权限规则（云开发安全规则）

```json
{
  "users": {
    "read": "auth.openid == doc.openid",
    "write": "auth.openid == doc.openid"
  },
  "bazi_profiles": {
    "read": "auth.openid == doc.openid",
    "write": "auth.openid == doc.openid"
  },
  "reading_history": {
    "read": "auth.openid == doc.openid",
    "write": "auth.openid == doc.openid"
  },
  "orders": {
    "read": "auth.openid == doc.openid",
    "write": "auth.openid == doc.openid"
  },
  "community_posts": {
    "read": true,
    "write": "auth.openid == doc.openid"
  }
}
```
