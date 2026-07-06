# ADR-001: AI Fortune Reading Platform Architecture

**Status:** Proposed
**Date:** 2026-07-06
**Deciders:** Backend team, Product owner

## Context

WeChat Mini Program "天机" needs to integrate LLM-powered fortune readings. The system must:
- Support multiple LLM providers (DeepSeek, Qwen, GPT-4) with cost optimization
- Provide streaming output with <1s first token latency
- Implement caching to reduce API costs (>30% hit rate target)
- Enforce rate limiting (3 free queries/day)
- Filter content for regulatory compliance (no feudal superstition)
- Operate within WeChat cloud functions (no custom server)

**Scale:** ~1000 DAU, ~3000 requests/day
**Budget constraint:** Prefer domestic models (DeepSeek/Qwen) over GPT-4

## Decision

We will implement a layered architecture with:
1. **Strategy pattern** for LLM provider abstraction
2. **Database-backed cache** with TTL management
3. **SSE streaming** via cloud function chunked responses
4. **Database-based rate limiting** with daily quotas
5. **Dual-point content safety** (pre-LLM prompt constraints + post-LLM filtering)

## Options Considered

### Decision 1: LLM Provider Abstraction Pattern

#### Option A: Strategy Pattern ✅ RECOMMENDED
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium |
| Cost | Low |
| Scalability | High |
| Team familiarity | High |

**Pros:**
- Runtime provider switching based on cost/availability
- Easy to add new providers (implement interface)
- Clear separation of concerns
- Supports fallback chains

**Cons:**
- Requires interface definition upfront
- Slightly more code than simple if-else

#### Option B: Adapter Pattern
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium |
| Cost | Low |
| Scalability | High |
| Team familiarity | Medium |

**Pros:**
- Unified interface for different APIs
- Good for incompatible interfaces

**Cons:**
- Overkill when providers have similar APIs
- Less flexible for runtime switching

#### Option C: Factory Pattern
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Low |
| Scalability | Medium |
| Team familiarity | High |

**Pros:**
- Simple to implement
- Easy to understand

**Cons:**
- No runtime switching
- Harder to implement fallback logic

**Trade-off Analysis:**
Strategy pattern wins because we need runtime provider selection based on:
- Cost (DeepSeek cheapest, GPT-4 most expensive)
- Availability (fallback on API errors)
- Quality (different models for different reading types)

---

### Decision 2: Cache Layer Design

#### Option A: Database-backed Cache ✅ RECOMMENDED
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Low |
| Scalability | Medium |
| Team familiarity | High |

**Pros:**
- Persists across cloud function invocations
- No additional infrastructure (uses existing cloud DB)
- Automatic cleanup via TTL queries
- Shared across all cloud function instances

**Cons:**
- Higher latency than in-memory (~50-100ms vs <1ms)
- Database read/write costs

#### Option B: In-memory Cache (cloud function global)
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Very Low |
| Scalability | Low |
| Team familiarity | High |

**Pros:**
- Extremely fast (<1ms)
- No database costs

**Cons:**
- Lost on cloud function cold start
- Not shared across instances
- Unreliable for distributed environment

#### Option C: Hybrid (in-memory + database)
| Dimension | Assessment |
|-----------|------------|
| Complexity | High |
| Cost | Medium |
| Scalability | High |
| Team familiarity | Medium |

**Pros:**
- Best of both worlds
- Fallback to database on cache miss

**Cons:**
- Complex synchronization logic
- Overkill for 1000 DAU scale

**Trade-off Analysis:**
Database cache wins because:
- WeChat cloud functions are stateless and distributed
- 50-100ms latency acceptable for our use case
- At 1000 DAU, database costs negligible
- Persistence ensures cache survives cold starts

---

### Decision 3: Streaming Protocol

#### Option A: SSE via Chunked Response ✅ RECOMMENDED
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium |
| Cost | Low |
| Scalability | High |
| Team familiarity | Medium |

**Pros:**
- Native support in WeChat cloud functions
- Unidirectional (server→client) fits our use case
- Compatible with WeChat Mini Program `enableChunked`
- Simple to implement

**Cons:**
- No client→server communication during stream
- Requires proper error handling for interrupted connections

#### Option B: WebSocket
| Dimension | Assessment |
|-----------|------------|
| Complexity | High |
| Cost | Medium |
| Scalability | Medium |
| Team familiarity | Low |

**Pros:**
- Bidirectional communication
- Persistent connection

**Cons:**
- Not supported in WeChat cloud functions
- Requires custom WebSocket server (violates constraint)
- Overkill for unidirectional streaming

#### Option C: Polling
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | High |
| Scalability | Low |
| Team familiarity | High |

**Pros:**
- Simple to implement
- Works everywhere

**Cons:**
- High latency (polling interval)
- Wastes bandwidth
- Poor user experience

**Trade-off Analysis:**
SSE wins because:
- WeChat cloud functions support chunked transfer encoding
- Our use case is unidirectional (server streams to client)
- WebSocket not possible within constraints
- Polling violates <1s first token requirement

---

### Decision 4: Rate Limiting Storage

#### Option A: Database-based Rate Limiting ✅ RECOMMENDED
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Low |
| Scalability | Medium |
| Team familiarity | High |

**Pros:**
- Persists across cloud function invocations
- Shared across all instances
- Automatic daily reset via date-based keys
- Audit trail for usage analytics

**Cons:**
- Database read/write on every request
- Slightly higher latency

#### Option B: In-memory Rate Limiting
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Very Low |
| Scalability | Low |
| Team familiarity | High |

**Pros:**
- Extremely fast
- No database costs

**Cons:**
- Lost on cold start
- Not shared across instances
- Users could bypass by hitting different instances

#### Option C: Redis
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium |
| Cost | Medium |
| Scalability | High |
| Team familiarity | Medium |

**Pros:**
- Fast and persistent
- Built-in TTL support
- Designed for rate limiting

**Cons:**
- Additional infrastructure cost
- Not available in WeChat cloud environment
- Overkill for 1000 DAU

**Trade-off Analysis:**
Database rate limiting wins because:
- WeChat cloud functions are distributed and stateless
- Must persist across instances
- At 1000 DAU, database overhead acceptable
- Redis not available in WeChat cloud environment

---

### Decision 5: Content Safety Integration Point

#### Option A: Dual-point (Pre-LLM + Post-LLM) ✅ RECOMMENDED
| Dimension | Assessment |
|-----------|------------|
| Complexity | Medium |
| Cost | Medium |
| Scalability | High |
| Team familiarity | Medium |

**Pros:**
- Defense in depth
- Pre-LLM: prevents problematic prompts from reaching model
- Post-LLM: catches model hallucinations or edge cases
- Prompt constraints reduce LLM costs (fewer retries)

**Cons:**
- Two filtering passes add latency
- More complex implementation

#### Option B: Pre-LLM Only
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | Low |
| Scalability | High |
| Team familiarity | High |

**Pros:**
- Simple implementation
- Prevents problematic inputs
- Reduces LLM API costs

**Cons:**
- Cannot catch model hallucinations
- Model may still generate prohibited content despite constraints

#### Option C: Post-LLM Only
| Dimension | Assessment |
|-----------|------------|
| Complexity | Low |
| Cost | High |
| Scalability | Medium |
| Team familiarity | High |

**Pros:**
- Catches all output issues
- Simple implementation

**Cons:**
- Wastes LLM API calls on blocked inputs
- Higher costs
- Slower (must wait for LLM response before filtering)

**Trade-off Analysis:**
Dual-point wins because:
- Regulatory compliance is critical (cannot risk prohibited content)
- Pre-LLM filtering reduces costs (fewer wasted API calls)
- Post-LLM filtering catches model edge cases
- Latency overhead acceptable (~100ms per filter)

---

## Trade-off Analysis Summary

| Decision | Chosen Option | Primary Driver | Rejected Alternative | Why Rejected |
|----------|---------------|----------------|----------------------|--------------|
| LLM Abstraction | Strategy Pattern | Runtime switching + fallback | Factory | No runtime flexibility |
| Cache Layer | Database-backed | Persistence + distributed | In-memory | Lost on cold start |
| Streaming | SSE | WeChat compatibility | WebSocket | Not supported in cloud functions |
| Rate Limiting | Database-based | Distributed + persistent | In-memory | Not shared across instances |
| Content Safety | Dual-point | Defense in depth | Pre-LLM only | Cannot catch model issues |

## Consequences

### What becomes easier
- Adding new LLM providers (implement strategy interface)
- Scaling to multiple cloud function instances (database-backed state)
- Monitoring and analytics (database audit trail)
- Regulatory compliance (dual-layer filtering)

### What becomes harder
- Initial setup complexity (5 architectural decisions to implement)
- Latency optimization (database reads on every request)
- Testing (must mock multiple LLM providers)

### What we'll need to revisit
- Cache TTL tuning after 1 month of production data
- Rate limit thresholds based on user feedback
- LLM provider selection based on cost/quality metrics
- Streaming performance at >5000 DAU scale

## Action Items

1. [ ] Implement LLM provider strategy interface (`cloud/functions/common/llm-provider.js`)
2. [ ] Implement DeepSeek/Qwen/GPT-4 adapters with fallback chain
3. [ ] Create prompt template system with disclaimer injection
4. [ ] Implement database-backed cache with TTL management
5. [ ] Implement database-based rate limiting with daily quotas
6. [ ] Implement dual-point content safety filter
7. [ ] Implement SSE streaming adapter for cloud functions
8. [ ] Create AI reading cloud function orchestrating all layers
9. [ ] Write API documentation with request/response schemas
10. [ ] Performance testing: verify <1s first token latency
11. [ ] Load testing: verify 1000 DAU capacity
12. [ ] Compliance testing: verify content filtering effectiveness

## Stage State Update

```
┌─────────────────────────────────────────────────────────────┐
│  ARCHITECTURE DECISION RECORD                               │
├─────────────────────────────────────────────────────────────┤
│  ✅ 5 key decisions documented with trade-offs              │
│  ✅ Options evaluated against constraints                   │
│  ✅ Consequences identified                                 │
│  ✅ Action items defined                                    │
└─────────────────────────────────────────────────────────────┘
```

**Next step:** Proceed to implementation following the action items in order. Each component should be tested independently before integration.
