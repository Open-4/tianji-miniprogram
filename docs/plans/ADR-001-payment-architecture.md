# ADR-001: Payment System Architecture

**Status:** Proposed
**Date:** 2026-07-06
**Deciders:** 后端小算 (backend engineer)

## Context

天机 WeChat Mini Program is currently a pure client-side app with no backend infrastructure. We need to build a complete payment system from scratch to monetize AI fortune-telling services. The system must support:
- WeChat Pay for 8 SKUs across 3 categories (single-use, VIP passes, coin top-up)
- Tianji Coin virtual currency for reduced-friction repeat purchases
- VIP privilege lifecycle (activation, quota enforcement, expiration)
- Payment reconciliation and refund capabilities

Platform constraints: WeChat Cloud Development (wx-server-sdk), no traditional server. Cloud functions have 20s execution limit, 256MB memory. Cloud database has eventual consistency for cross-collection transactions.

## Decision

Adopt a **6-cloud-function architecture** with shared common modules, 4 database collections, and a client-side payment wrapper. Key decisions:

1. **Separate cloud functions per domain** (not monolithic) — createOrder, payCallback, checkVip, getCoinBalance, dailyReconcile, refundOrder
2. **Lazy VIP quota reset** (not scheduled trigger) — reset on first check each day, avoids cron complexity
3. **Optimistic coin balance** with transaction log — single `coin_accounts` record for balance, `coin_transactions` for audit trail
4. **Cloud function HTTP trigger for payCallback** — WeChat Pay sends XML to HTTPS endpoint, cloud function processes and returns XML response
5. **Order number format: TJ + YYYYMMDD + 6-digit random** — collision probability negligible at MVP scale, no sequence counter needed

## Options Considered

### Option A: Separate Cloud Functions (CHOSEN)
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium — more files but clear boundaries |
| Cost | Low — pay only for invocations |
| Scalability | High — each function scales independently |
| Team familiarity | Medium — standard WeChat cloud pattern |

**Pros:** Clear separation of concerns, independent deployment, easier testing, can set different timeouts per function
**Cons:** More boilerplate, shared code needs common module, inter-function calls add latency

### Option B: Single Monolithic Cloud Function
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low initially, High as it grows |
| Cost | Low — single deployment |
| Scalability | Low — all operations share same limits |
| Team familiarity | High — simple mental model |

**Pros:** Simple deployment, no inter-function communication, shared state trivial
**Cons:** 20s timeout shared across all operations, hard to test, deploy risk (change one thing redeploy everything), callback endpoint must share function with user-facing APIs

## Trade-off Analysis

**Separate vs. Monolithic**: At MVP scale (< 1000 DAU), either works. But payCallback needs HTTP trigger (WeChat Pay sends POST), while other functions use wx-server-sdk client calls. Mixing trigger types in one function adds routing complexity. Separate functions keep the HTTP-facing callback isolated from internal APIs.

**Lazy vs. Scheduled quota reset**: A scheduled trigger (cron) requires an additional cloud function with timer trigger config. Lazy reset (check date on each VIP validation, reset if date changed) eliminates the cron dependency and works correctly even if the trigger fails. Trade-off: lazy reset means the first VIP check each day is slightly slower (~5ms for date comparison), which is negligible.

**Optimistic balance vs. event sourcing**: Full event sourcing (compute balance from transaction log) is more robust but slower (requires aggregation query). Optimistic approach (store balance in `coin_accounts`, append to `coin_transactions`) gives O(1) balance reads while maintaining audit trail. Trade-off: potential drift between balance and transaction sum — mitigated by daily reconciliation.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT (Mini Program)                      │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐               │
│  │  Profile  │  │ VIP Page │  │ Recharge Page│               │
│  └─────┬────┘  └─────┬────┘  └──────┬───────┘               │
│        │              │               │                       │
│        └──────────────┼───────────────┘                       │
│                       │                                       │
│              ┌────────▼────────┐                              │
│              │ utils/payment.js│                              │
│              │  (payment wrap) │                              │
│              └────────┬────────┘                              │
└───────────────────────┼───────────────────────────────────────┘
                        │ wx.cloud.callFunction()
                        ▼
┌───────────────────────────────────────────────────────────────┐
│                   CLOUD FUNCTIONS                               │
│                                                                 │
│  ┌─────────────┐    ┌──────────────┐    ┌───────────────┐     │
│  │ createOrder  │    │  checkVip    │    │ getCoinBalance│     │
│  │              │    │              │    │               │     │
│  │ - validate   │    │ - check exp  │    │ - get balance │     │
│  │   SKU        │    │ - lazy reset │    │ - recent txns │     │
│  │ - gen order  │    │   quota      │    │               │     │
│  │ - wechat/coin│    │ - decrement  │    │               │     │
│  │   payment    │    │              │    │               │     │
│  └──────┬──────┘    └──────────────┘    └───────────────┘     │
│         │                                                      │
│         │ (wechat pay path)                                    │
│         ▼                                                      │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────────┐    │
│  │ payCallback   │    │ refundOrder  │    │ dailyReconcile│    │
│  │ (HTTP trigger)│    │              │    │ (timer trigger)│   │
│  │               │    │ - refund API │    │               │    │
│  │ - verify sig  │    │ - reverse    │    │ - compare     │    │
│  │ - idempotent  │    │   fulfill    │    │   bills       │    │
│  │ - fulfill     │    │              │    │               │    │
│  └──────────────┘    └──────────────┘    └───────────────┘    │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              common/ (shared modules)                    │    │
│  │  sku-config.js  │ constants.js  │ pay-utils.js         │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                   CLOUD DATABASE                                  │
│                                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │  orders   │  │ vip_info │  │ coin_accounts│  │coin_transactions│
│  │           │  │          │  │              │  │             │ │
│  │ order_no  │  │ user_id  │  │ user_id      │  │ user_id     │ │
│  │ sku_id    │  │ level    │  │ balance      │  │ amount      │ │
│  │ status    │  │ vip_type │  │              │  │ type        │ │
│  │ pay_type  │  │ expire   │  │              │  │ sku_id      │ │
│  │ price_fen │  │ quota{}  │  │              │  │ order_id    │ │
│  └──────────┘  └──────────┘  └──────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow — WeChat Pay Path

```
1. Client calls createOrder({ skuId: 'S001', payType: 'wechat' })
2. createOrder validates SKU, generates order_no, creates order record (status: 'pending')
3. createOrder calls WeChat unified order API (cloud.cloudPay.unifiedOrder)
4. createOrder returns { payment: { timeStamp, nonceStr, package, signType, paySign } }
5. Client calls wx.requestPayment(payment)
6. User completes payment in WeChat
7. WeChat Pay sends async notification to payCallback (HTTP trigger)
8. payCallback verifies signature, checks idempotency (order status != 'paid')
9. payCallback updates order status to 'paid', sets paid_at
10. payCallback fulfills based on SKU type:
    - S001/S002: increment user reading_count
    - T001/T002/T003: create/update vip_info
    - C001/C002/C003: add coins to coin_accounts + record transaction
11. payCallback returns XML success response to WeChat
```

## Data Flow — Coin Payment Path

```
1. Client calls createOrder({ skuId: 'S001', payType: 'coin' })
2. createOrder validates SKU, checks coin_accounts.balance >= sku.coinPrice
3. createOrder deducts coins from coin_accounts, records coin_transaction (type: 'consume')
4. createOrder creates order record (status: 'paid' immediately), sets paid_at
5. createOrder fulfills immediately (same logic as step 10 above)
6. createOrder returns { success: true, orderNo: '...' }
```

## API Contracts

### createOrder
```javascript
// Input
{
  skuId: string,    // 'S001' | 'S002' | 'T001' | 'T002' | 'T003' | 'C001' | 'C002' | 'C003'
  payType: string   // 'wechat' | 'coin'
}

// Output (wechat pay)
{
  code: 0,
  data: {
    orderNo: string,
    payment: {
      timeStamp: string,
      nonceStr: string,
      package: string,    // 'prepay_id=xxx'
      signType: string,   // 'RSA'
      paySign: string
    }
  }
}

// Output (coin pay)
{
  code: 0,
  data: {
    orderNo: string,
    newBalance: number
  }
}

// Error
{
  code: -1,
  message: string    // 'SKU不存在' | '余额不足' | '创建订单失败'
}
```

### checkVip
```javascript
// Input
{
  action: string    // 'fortune_reading' | 'deep_reading' | 'match_reading'
}

// Output
{
  code: 0,
  data: {
    isVip: boolean,
    level: number,       // 0 | 1 | 2
    hasQuota: boolean,
    quotaRemaining: {
      fortune_reading: number,
      deep_reading: number,
      match_reading: number
    },
    expireDate: string | null    // '2026-08-05' or null
  }
}

// Error (no quota)
{
  code: -2,
  message: '今日免费额度已用完'
}
```

### getCoinBalance
```javascript
// Input: none (uses cloud context OPENID)

// Output
{
  code: 0,
  data: {
    balance: number,
    recentTransactions: [
      {
        id: string,
        amount: number,
        type: string,      // 'recharge' | 'consume' | 'refund'
        skuId: string,
        createdAt: Date
      }
    ]
  }
}
```

### payCallback (HTTP trigger — not called by client)
```javascript
// Input: WeChat Pay XML notification (handled by cloud.cloudPay)
// Output: XML response { return_code: 'SUCCESS', return_msg: 'OK' }
```

## Database Schemas

### orders
```javascript
{
  _id: string,              // auto-generated
  _openid: string,          // cloud DB auto-injected
  orderNo: string,          // 'TJ20260706123456'
  skuId: string,            // 'S001'
  priceFen: number,         // 300
  payType: string,          // 'wechat' | 'coin'
  status: string,           // 'pending' | 'paid' | 'refunded' | 'failed'
  transactionId: string,    // WeChat Pay transaction_id (null for coin)
  createdAt: Date,
  paidAt: Date | null
}
// Index: { orderNo: unique }, { _openid, status }, { createdAt }
```

### vip_info
```javascript
{
  _id: string,
  _openid: string,
  level: number,            // 0 (normal) | 1 (monthly) | 2 (yearly)
  vipType: string | null,   // 'monthly' | 'yearly' | null
  startDate: Date | null,
  expireDate: Date | null,
  dailyQuota: {
    date: string,           // '2026-07-06' (last reset date)
    fortuneReading: number, // used count today
    deepReading: number,
    matchReading: number
  },
  createdAt: Date,
  updatedAt: Date
}
// Index: { _openid: unique }
```

### coin_accounts
```javascript
{
  _id: string,
  _openid: string,
  balance: number,          // current coin balance
  updatedAt: Date
}
// Index: { _openid: unique }
```

### coin_transactions
```javascript
{
  _id: string,
  _openid: string,
  amount: number,           // positive for recharge, negative for consume
  type: string,             // 'recharge' | 'consume' | 'refund'
  skuId: string | null,
  orderId: string | null,
  balanceAfter: number,     // balance after this transaction
  createdAt: Date
}
// Index: { _openid, createdAt }, { orderId }
```

## Shared Modules

### common/sku-config.js
```javascript
const SKU_CATALOG = {
  S001: { name: 'AI深度解读', priceFen: 300, coinPrice: 30, category: 'single', action: 'deep_reading' },
  S002: { name: '合婚报告', priceFen: 200, coinPrice: 20, category: 'single', action: 'match_reading' },
  T001: { name: '日卡', priceFen: 500, coinPrice: 50, category: 'pass', durationDays: 1 },
  T002: { name: '月卡', priceFen: 1500, coinPrice: 150, category: 'pass', durationDays: 30, vipLevel: 1, vipType: 'monthly' },
  T003: { name: '年卡', priceFen: 9800, coinPrice: 980, category: 'pass', durationDays: 365, vipLevel: 2, vipType: 'yearly' },
  C001: { name: '天机币6元', priceFen: 600, coinAmount: 70, category: 'coin' },
  C002: { name: '天机币30元', priceFen: 3000, coinAmount: 380, category: 'coin' },
  C003: { name: '天机币98元', priceFen: 9800, coinAmount: 1300, category: 'coin' }
};

// VIP quota caps by level
const VIP_QUOTA = {
  0: { fortuneReading: 1, deepReading: 0, matchReading: 0 },  // free tier
  1: { fortuneReading: 3, deepReading: 3, matchReading: 2 },  // monthly
  2: { fortuneReading: Infinity, deepReading: Infinity, matchReading: Infinity }  // yearly
};
```

### common/constants.js
```javascript
const ORDER_STATUS = { PENDING: 'pending', PAID: 'paid', REFUNDED: 'refunded', FAILED: 'failed' };
const PAY_TYPE = { WECHAT: 'wechat', COIN: 'coin' };
const COIN_TXN_TYPE = { RECHARGE: 'recharge', CONSUME: 'consume', REFUND: 'refund' };
```

### common/pay-utils.js
```javascript
// Generate order number: TJ + YYYYMMDD + 6-digit random
function generateOrderNo() { ... }

// Get today's date string in YYYY-MM-DD (Beijing time)
function getTodayStr() { ... }

// Add days to date, return Date
function addDays(date, days) { ... }
```

## Consequences

- **Easier**: Each cloud function can be tested, deployed, and scaled independently. New SKU types only need config changes + fulfillment logic update.
- **Easier**: Client-side payment wrapper abstracts all cloud function calls into a single `requestPayment(skuId, payType)` call.
- **Harder**: Shared modules must be copied into each cloud function's directory (WeChat Cloud doesn't support cross-function imports natively) — mitigated by keeping common modules minimal and using a build script or manual copy.
- **Harder**: Coin balance could drift from transaction log — mitigated by daily reconciliation function.
- **Revisit**: When DAU > 10K, order_no collision probability increases — switch to atomic sequence counter. When coin transactions grow large, add TTL index or archive old records.

## Action Items

1. [ ] Create `cloud/functions/` directory structure with common modules
2. [ ] Update `project.config.json` with `cloudfunctionRoot`
3. [ ] Implement `createOrder` cloud function
4. [ ] Implement `payCallback` cloud function with HTTP trigger
5. [ ] Implement `checkVip` cloud function with lazy quota reset
6. [ ] Implement `getCoinBalance` cloud function
7. [ ] Implement `refundOrder` and `dailyReconcile` cloud functions
8. [ ] Create `utils/payment.js` client-side wrapper
9. [ ] Create VIP page and Recharge page
10. [ ] Update profile page to use real payment flows
11. [ ] Write unit tests for all cloud functions
