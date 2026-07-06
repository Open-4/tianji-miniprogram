# 云函数 API 文档

## 1. wanianli - 万年历云函数

### 功能
农历公历互转(1900-2100)、24节气计算、闰月处理

### 调用方式
```js
wx.cloud.callFunction({
  name: 'wanianli',
  data: { action, year, month, day, lunarYear, lunarMonth, lunarDay, isLeap }
})
```

### Actions

#### solarToLunar - 公历转农历
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | "solarToLunar" |
| year | number | 是 | 公历年(1900-2100) |
| month | number | 是 | 公历月(1-12) |
| day | number | 是 | 公历日(1-31) |

**返回示例:**
```json
{
  "code": 0,
  "data": {
    "lunarYear": 2024,
    "lunarMonth": 1,
    "lunarDay": 15,
    "isLeap": false,
    "yearGanZhi": "甲辰",
    "zodiac": "龙",
    "monthName": "正月",
    "dayName": "十五",
    "fullLabel": "甲辰年 正月十五",
    "solarYear": 2024,
    "solarMonth": 2,
    "solarDay": 24,
    "currentSolarTerm": { "year": 2024, "month": 2, "day": 19, "termName": "雨水" },
    "nextSolarTerm": { "year": 2024, "month": 3, "day": 5, "termName": "惊蛰" }
  }
}
```

#### lunarToSolar - 农历转公历
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | "lunarToSolar" |
| lunarYear | number | 是 | 农历年 |
| lunarMonth | number | 是 | 农历月 |
| lunarDay | number | 是 | 农历日 |
| isLeap | boolean | 否 | 是否闰月 |

#### getSolarTerms - 获取某年24节气
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | "getSolarTerms" |
| year | number | 是 | 年份 |

#### getMonthCalendar - 获取月历
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | "getMonthCalendar" |
| year | number | 是 | 公历年 |
| month | number | 是 | 公历月 |

---

## 2. bazi - 八字计算云函数

### 功能
四柱计算、五行分布(含百分比)、纳音、藏干、日主分析、生肖星座

### 调用方式
```js
wx.cloud.callFunction({
  name: 'bazi',
  data: { year, month, day, hour }
})
```

### 参数
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| year | number | 是 | 公历年(1900-2100) |
| month | number | 是 | 公历月(1-12) |
| day | number | 是 | 公历日(1-31) |
| hour | number | 是 | 小时(0-23) |

### 返回示例
```json
{
  "code": 0,
  "data": {
    "fourPillars": {
      "year": "甲子",
      "month": "丙寅",
      "day": "戊午",
      "hour": "壬戌"
    },
    "pillarsDetail": [
      {
        "gan": "甲",
        "zhi": "子",
        "pillar": "甲子",
        "wuxing_gan": "木",
        "wuxing_zhi": "水",
        "nayin": "海中金",
        "canggan": ["癸"]
      }
    ],
    "wuxing": {
      "count": { "金": 1, "木": 3, "水": 2, "火": 1, "土": 1 },
      "percentage": { "金": 12, "木": 37, "水": 25, "火": 13, "土": 13 },
      "cangganCount": { "金": 2, "木": 2, "水": 3, "火": 2, "土": 3 },
      "missing": [],
      "strongest": "木",
      "weakest": "金"
    },
    "dayMaster": {
      "dayMaster": "戊",
      "dayMasterWuxing": "土",
      "strength": "偏弱",
      "isStrong": false,
      "favorable": ["土", "火"],
      "unfavorable": ["木", "金", "水"],
      "tenGods": {
        "biJian": "土",
        "yinXing": "火",
        "shiShang": "金",
        "caiXing": "水",
        "guanSha": "木"
      },
      "favorableColors": ["黄色", "红色"],
      "favorableDirections": ["中央", "南方"],
      "favorableNumbers": [5, 0, 2, 7]
    },
    "zodiac": "鼠",
    "xingzuo": "摩羯座",
    "yearNayin": "海中金",
    "hourName": "戌时(19-21)",
    "inputInfo": { "year": 1984, "month": 12, "day": 15, "hour": 20 }
  }
}
```

### 核心算法说明

| 模块 | 算法 | 说明 |
|------|------|------|
| 年柱 | 立春分界 | 立春前按上一年计算 |
| 月柱 | 五虎遁月法 | 甲己之年丙作首 + 节气定月 |
| 日柱 | 基准推算法 | 1900-01-01基准 + 天数偏移 |
| 时柱 | 五鼠遁元法 | 甲己还加甲 + 时辰地支 |
| 纳音 | 六十甲子查表 | 完整纳音五行对照 |
| 五行 | 天干+地支+藏干 | 三层五行统计含百分比 |
| 日主 | 强弱分析 | 生我+同我 vs 克泄耗 |

---

## 3. fortune - 运势计算云函数

### 功能
大运/流年/流月维度 + 5维评分 + 幸运元素 + 宜忌

### 调用方式
```js
wx.cloud.callFunction({
  name: 'fortune',
  data: { bazi, gender, year, month, day }
})
```

### 参数
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| bazi | object | 是 | bazi云函数返回的完整八字数据 |
| gender | string | 是 | "male" 或 "female" |
| year | number | 否 | 目标年份(默认今天) |
| month | number | 否 | 目标月份 |
| day | number | 否 | 目标日期 |

### 返回示例
```json
{
  "code": 0,
  "data": {
    "scores": {
      "overall": 4,
      "career": 4,
      "wealth": 3,
      "love": 5,
      "health": 3
    },
    "summary": "运势不错，贵人运旺，适合推进重要事项。",
    "advice": [
      "当前大运壬辰走水运，为喜用方向，宜把握机遇",
      "流年甲辰生我日主，今年整体运势向好",
      "桃花运旺，单身者有望遇到心仪对象"
    ],
    "luckyElements": {
      "luckyColor": "红色",
      "luckyNumber": 2,
      "luckyDirection": "南方",
      "luckyElement": "火"
    },
    "yiJi": {
      "yi": ["约会", "社交", "出行"],
      "ji": ["冷战", "冲动消费"]
    },
    "daYun": {
      "current": {
        "pillar": "壬辰",
        "wuxing_gan": "水",
        "wuxing_zhi": "土",
        "startAge": 6,
        "endAge": 15,
        "startYear": 1990,
        "endYear": 1999,
        "isCurrent": true
      },
      "list": [...],
      "startAge": 6,
      "direction": "顺行"
    },
    "liuNian": {
      "year": 2024,
      "gan": "甲",
      "zhi": "辰",
      "pillar": "甲辰",
      "wuxing_gan": "木",
      "wuxing_zhi": "土"
    },
    "liuYue": {
      "month": 6,
      "gan": "庚",
      "zhi": "午",
      "pillar": "庚午",
      "wuxing_gan": "金",
      "wuxing_zhi": "火"
    }
  }
}
```

### 运势算法说明

| 维度 | 算法 | 权重 |
|------|------|------|
| 大运 | 五行与日主关系 × 0.3 | 30% |
| 流年 | 五行与日主关系 × 0.25 | 25% |
| 流月 | 五行与日主关系 × 0.2 | 20% |
| 日柱 | 正弦波动因子 × 0.15 | 15% |
| 维度差异 | 各维度独立正弦偏移 | 10% |

**评分范围**: 1-5星 (1=极差, 5=极好)
