# NEEDS Learning System Architecture Plan

> **Purpose:** Design a cost-efficient AI system that learns from conversations, caches responses, and improves over time without repeated API calls.

---

## Executive Summary

**Problem:** Every guest question currently triggers a Gemini API call (~$0.001-0.01 per call). With 100 properties × 10 guests/month × 20 questions = 20,000 API calls/month.

**Solution:** Build an intelligent learning system with two storage tiers:
1. **Property-Specific Cache** - Property-specific Q&A (WiFi, checkout, house rules)
2. **Demographic Knowledge Base** - Shared learnings across properties (restaurants, attractions, local tips)

**Key Principles:**
- **Auto-approval by default** - No manual host review required
- **AI-driven lookup** - AI decides when to check cache vs. generate fresh
- **Cross-property sharing** - Demographic/recommendation data benefits all properties in an area

**Cost Reduction Target:** 60-80% fewer Gemini API calls

---

## Learning Types: Property-Specific vs Demographic

A critical insight: **not all learnings are equal**. Some are unique to a property, others apply broadly.

### Property-Specific Learnings
Data that only applies to ONE property:
- WiFi password
- Check-in/checkout times
- Parking codes
- House rules
- Appliance instructions
- Property-specific quirks

**Storage:** `response_cache` table (scoped to `property_id`)

### Demographic Learnings
Data that applies to a GEOGRAPHIC AREA:
- Restaurant recommendations
- Attractions & activities
- Local tips & customs
- Transportation options
- Emergency services
- Neighborhood information

**Storage:** `demographic_knowledge` table (scoped to `area_hash` - lat/lng grid)

```
┌─────────────────────────────────────────────────────────────┐
│  LEARNING TYPE CLASSIFICATION                               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Guest Question: "What's the WiFi password?"                │
│  → Property-Specific (only this property)                   │
│  → Store in response_cache (property_id scope)              │
│                                                             │
│  Guest Question: "Good Italian restaurants nearby?"         │
│  → Demographic (applies to all properties in area)          │
│  → Store in demographic_knowledge (area_hash scope)         │
│  → Benefits ALL properties within ~2km                      │
│                                                             │
│  Guest Question: "What time does the pool close?"           │
│  → Property-Specific                                        │
│                                                             │
│  Guest Question: "Is Uber available here?"                  │
│  → Demographic (regional)                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### AI Classification Logic

The AI determines learning type based on question context:

```python
def classify_learning(question: str, response: str, property_context: dict) -> str:
    """AI classifies whether a learning is property-specific or demographic."""

    # Keywords suggesting property-specific
    property_keywords = [
        'wifi', 'password', 'code', 'checkout', 'check-in',
        'key', 'garage', 'alarm', 'thermostat', 'washing machine',
        'apartment', 'house', 'room', 'bedroom', 'kitchen'
    ]

    # Keywords suggesting demographic
    demographic_keywords = [
        'restaurant', 'cafe', 'bar', 'museum', 'attraction',
        'uber', 'taxi', 'transport', 'train', 'bus', 'metro',
        'supermarket', 'pharmacy', 'hospital', 'emergency',
        'neighborhood', 'area', 'nearby', 'around here'
    ]

    # AI makes final decision based on context
    # This is a hint - Gemini does the actual classification
    return 'property_specific' | 'demographic'
```

---

## Current Flow (Expensive)

```
Guest Question
    ↓
Fetch top 20 knowledge items (by times_used)
    ↓
Call Gemini API (EVERY TIME) ← Expensive
    ↓
Return response
    ↓
Increment times_used
```

**Problems:**
- "What's the WiFi?" and "WiFi password please" = 2 separate Gemini calls
- Same question from Guest A and Guest B = 2 separate calls
- No semantic understanding of similar questions
- Knowledge items ranked by popularity, not relevance

---

## Proposed Architecture

### Tier 1: Response Cache (Fastest, Cheapest)

**Concept:** Cache exact and near-exact question/response pairs per property.

```
┌─────────────────────────────────────────────────────────────┐
│                    RESPONSE CACHE                           │
│  Table: response_cache                                      │
├─────────────────────────────────────────────────────────────┤
│  property_id        UUID (FK)                               │
│  question_hash      VARCHAR(64)  -- SHA256 of normalized Q  │
│  question_text      TEXT         -- Original question       │
│  response_text      TEXT         -- Cached AI response      │
│  confidence         INTEGER      -- Original confidence     │
│  knowledge_item_ids JSONB        -- Sources used            │
│  hit_count          INTEGER      -- Times this cache hit    │
│  created_at         TIMESTAMP                               │
│  expires_at         TIMESTAMP    -- 30 days default         │
│  last_hit_at        TIMESTAMP                               │
└─────────────────────────────────────────────────────────────┘
```

**Question Normalization:**
```python
def normalize_question(q: str) -> str:
    """Normalize question for cache matching."""
    q = q.lower().strip()
    q = re.sub(r'[^\w\s]', '', q)  # Remove punctuation
    q = re.sub(r'\s+', ' ', q)     # Collapse whitespace
    # Remove filler words
    fillers = ['please', 'can you tell me', 'what is', 'whats', 'where is']
    for filler in fillers:
        q = q.replace(filler, '')
    return q.strip()

# "What's the WiFi password?" → "wifi password"
# "WiFi password please"      → "wifi password"
# Both hash to same value = CACHE HIT
```

**Flow with Cache:**
```
Guest Question: "What's the WiFi password?"
    ↓
Normalize: "wifi password"
    ↓
Hash: SHA256("wifi password") = "abc123..."
    ↓
Check: SELECT * FROM response_cache
       WHERE property_id=X AND question_hash='abc123'
       AND expires_at > NOW()
    ↓
    ├─ CACHE HIT → Return cached response (NO API CALL)
    │              Update hit_count, last_hit_at
    │
    └─ CACHE MISS → Continue to Tier 2
```

**Cache Invalidation:**
- Expires after 30 days (configurable)
- Invalidated when related knowledge_item is updated
- Manual purge by host

---

### Tier 2: Semantic Knowledge Search (Smarter Matching)

**Concept:** Use embeddings to find relevant knowledge items even when wording differs.

```
┌─────────────────────────────────────────────────────────────┐
│              KNOWLEDGE ITEM (Enhanced)                      │
│  Table: knowledge_items (add columns)                       │
├─────────────────────────────────────────────────────────────┤
│  ...existing columns...                                     │
│  question_embedding  VECTOR(768)  -- Gemini embedding       │
│  answer_embedding    VECTOR(768)  -- For answer similarity  │
│  embedding_model     VARCHAR(50)  -- Model version          │
│  embedded_at         TIMESTAMP    -- When computed          │
└─────────────────────────────────────────────────────────────┘
```

**How Embeddings Work:**
```python
# One-time: Generate embeddings for all knowledge items
for item in knowledge_items:
    item.question_embedding = gemini.embed(item.question)
    item.answer_embedding = gemini.embed(item.answer)

# Per question: Embed the guest question
question_embedding = gemini.embed("Where do I park my car?")

# Search: Find similar knowledge items using cosine similarity
SELECT *,
    1 - (question_embedding <=> $1) as similarity
FROM knowledge_items
WHERE property_id = $2
ORDER BY similarity DESC
LIMIT 5;
```

**Similarity Matching:**
```
Guest: "Where do I park my car?"
    ↓
Embed question → vector [0.1, 0.3, ...]
    ↓
Cosine similarity search against knowledge_items.question_embedding
    ↓
Results:
  1. "Where is parking?" (similarity: 0.92) ← HIGH MATCH
  2. "Is there a garage?" (similarity: 0.85)
  3. "What's the WiFi?" (similarity: 0.12) ← LOW, ignore
    ↓
If top match similarity > 0.85 AND knowledge_item has answer:
  → Return answer directly (NO GEMINI CALL)
  → Or use as primary context for Gemini (cheaper, more accurate)
```

**Cost Savings:**
- Embedding API: ~$0.0001 per call (10x cheaper than generation)
- Store once, query many times
- PostgreSQL pgvector extension for fast similarity search

---

### Tier 3: Automatic Learning with Auto-Approval

**Concept:** When AI generates a high-confidence response, automatically save it. **No manual approval required** - the AI's confidence score is sufficient.

```
┌─────────────────────────────────────────────────────────────┐
│              DEMOGRAPHIC KNOWLEDGE                          │
│  Table: demographic_knowledge                               │
├─────────────────────────────────────────────────────────────┤
│  id                 UUID                                    │
│  area_hash          VARCHAR(20)  -- lat/lng grid hash       │
│  area_lat           DECIMAL(9,6) -- Center latitude         │
│  area_lng           DECIMAL(9,6) -- Center longitude        │
│  question           TEXT                                    │
│  question_embedding VECTOR(768)                             │
│  response           TEXT                                    │
│  category           VARCHAR(50)  -- restaurant, transport   │
│  confidence         INTEGER      -- Original AI confidence  │
│  times_used         INTEGER      -- Usage tracking          │
│  created_at         TIMESTAMP                               │
│  expires_at         TIMESTAMP    -- 90 days for recs        │
│  last_used_at       TIMESTAMP                               │
└─────────────────────────────────────────────────────────────┘
```

**Auto-Approval Rules:**
```python
# After Gemini generates a response:
if confidence >= 85 and not is_escalated:
    learning_type = classify_learning(question, response)

    if learning_type == 'demographic':
        # Save to shared demographic knowledge
        create_demographic_knowledge(
            area_hash=compute_area_hash(property.lat, property.lng),
            question=guest_question,
            response=ai_response,
            category=detect_category(question),
            confidence=confidence,
        )
    else:
        # Save to property-specific cache
        create_response_cache(
            property_id=property_id,
            question=guest_question,
            response=ai_response,
            confidence=confidence,
        )

# Auto-approved immediately - no host review needed
```

**Why Auto-Approval Works:**
- High confidence (85%+) means AI is already certain
- Escalations go to hosts anyway - low confidence never gets cached
- Reduces friction - hosts don't need to review every learning
- System self-corrects: if a cached answer causes escalations, it gets flagged

---

## Intelligent Cache Lookup (AI-Driven)

**Key Insight:** The AI doesn't blindly check cache for EVERY question. It decides whether a cache lookup is worthwhile based on the question type.

### When AI Should Check Cache

```python
def should_check_cache(question: str) -> tuple[bool, str]:
    """
    AI determines if cache lookup is beneficial.
    Returns (should_check, cache_type)
    """

    # ALWAYS check cache for factual property questions
    factual_patterns = [
        'wifi', 'password', 'code', 'checkout', 'check-in',
        'parking', 'key', 'address', 'how to', 'where is'
    ]

    # ALWAYS check demographic cache for local info
    demographic_patterns = [
        'restaurant', 'cafe', 'bar', 'nearby', 'around',
        'transport', 'uber', 'train', 'bus', 'pharmacy'
    ]

    # SKIP cache for conversational/contextual messages
    skip_patterns = [
        'thank', 'hello', 'hi', 'bye', 'please help',
        'i have a problem', 'something is wrong'
    ]

    # AI makes nuanced decision
    # This pseudocode shows the logic - actual implementation uses Gemini
```

### When AI Skips Cache

The AI generates fresh responses (no cache check) when:

1. **Conversational messages** - "Hi!" "Thanks!" don't need cache
2. **Unique situations** - "The shower is flooding" needs fresh AI
3. **Follow-up questions** - Context-dependent, needs full AI
4. **Complaints/issues** - Should escalate, not cache

```
┌─────────────────────────────────────────────────────────────┐
│  INTELLIGENT CACHE DECISION                                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  "What's the WiFi?"          → CHECK property cache         │
│  "Good restaurants nearby?"  → CHECK demographic cache      │
│  "Thank you!"                → SKIP cache (conversational)  │
│  "The heater isn't working"  → SKIP cache (needs AI/escal.) │
│  "How was your day?"         → SKIP cache (conversational)  │
│  "What's the checkout time?" → CHECK property cache         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Implementation Approach

The cache decision is part of the AI's first-pass analysis:

```python
async def process_guest_message(message: str, property_id: UUID):
    # Step 1: AI analyzes message intent
    analysis = await gemini.analyze_intent(message)

    if analysis.is_conversational:
        # Simple acknowledgment, no cache needed
        return await gemini.generate_response(message, property_context)

    if analysis.requires_escalation:
        # Problem/complaint, skip cache, might escalate
        return await gemini.generate_with_escalation_check(message, property_context)

    # Step 2: Determine cache type
    if analysis.is_demographic:
        # Check shared demographic knowledge first
        cached = await demographic_cache.search(message, property.area_hash)
        if cached and cached.confidence > 0.85:
            return cached.response

    elif analysis.is_property_specific:
        # Check property cache first
        cached = await response_cache.search(message, property_id)
        if cached:
            return cached.response

    # Step 3: No cache hit, generate fresh response
    response = await gemini.generate_response(message, property_context)

    # Step 4: Auto-learn if high confidence
    if response.confidence >= 85:
        await save_learning(message, response, analysis.learning_type)

    return response
```

---

## Complete Flow (Intelligent Learning System)

```
Guest Question Arrives
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: AI Intent Analysis                                  │
│                                                             │
│ Question: "Good Italian restaurants nearby?"                │
│                                                             │
│ AI determines:                                              │
│   • is_conversational: false                                │
│   • requires_escalation: false                              │
│   • learning_type: demographic                              │
│   • should_check_cache: true                                │
│   • cache_type: demographic                                 │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Cache Lookup (Demographic)                          │
│                                                             │
│ area_hash = grid_hash(property.lat, property.lng)           │
│                                                             │
│ SELECT FROM demographic_knowledge                           │
│ WHERE area_hash = 'paris_48.85_2.35'                        │
│   AND category = 'restaurant'                               │
│   AND expires_at > NOW()                                    │
│ ORDER BY similarity(embedding, question) DESC               │
│                                                             │
│ Result: HIT! "Best Italian restaurants in Marais" (0.89)    │
│ → Return cached response (NO API CALL)                      │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
Response: "Here are some great Italian restaurants..."
(Cost: $0 - served from demographic cache)

═══════════════════════════════════════════════════════════════

Alternative Flow: Property-Specific Question

Guest Question: "What's the WiFi password?"
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 1: AI Intent Analysis                                  │
│                                                             │
│   • learning_type: property_specific                        │
│   • should_check_cache: true                                │
│   • cache_type: property                                    │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Cache Lookup (Property)                             │
│                                                             │
│ SELECT FROM response_cache                                  │
│ WHERE property_id = 'abc-123'                               │
│   AND question_hash = hash("wifi password")                 │
│                                                             │
│ Result: HIT! → Return cached (NO API CALL)                  │
└─────────────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════

Alternative Flow: Cache Miss (Learning Opportunity)

Guest Question: "Is there a good bakery for croissants?"
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 2: Cache Lookup (Demographic)                          │
│                                                             │
│ Result: MISS (no cached bakery recommendations)             │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 3: Generate with Gemini                                │
│                                                             │
│ Call Gemini with property context + knowledge base          │
│ Response: "There's an excellent bakery called..."           │
│ Confidence: 92%                                             │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│ STEP 4: Auto-Learn (No Approval Needed)                     │
│                                                             │
│ confidence >= 85? YES                                       │
│ learning_type = demographic                                 │
│                                                             │
│ INSERT INTO demographic_knowledge (                         │
│   area_hash = 'paris_48.85_2.35',                           │
│   question = 'bakery croissants',                           │
│   response = 'There's an excellent bakery...',              │
│   category = 'food',                                        │
│   confidence = 92                                           │
│ )                                                           │
│                                                             │
│ → Now ALL properties in this area benefit!                  │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
Response: "There's an excellent bakery called..."
(Cost: ~$0.01 for Gemini, but next time = FREE for everyone nearby)
```

---

## Recommendation System Integration

**Current State:** `recommendation_cache` table exists but isn't used in guest flow.

**Proposed Integration:**
```
Guest: "What are good restaurants nearby?"
    ↓
Check recommendation_cache:
  area_lat = round(property.lat, 3)
  area_lng = round(property.lng, 3)
  search_hash = SHA256("restaurants|midrange|2km")
    ↓
CACHE HIT? → Return cached Foursquare results
CACHE MISS? →
  1. Call Foursquare API
  2. Store in recommendation_cache (30-day TTL)
  3. Return results
    ↓
Format as AI response: "Here are some great restaurants..."
```

**Cost Savings:**
- Foursquare: $0.01 per call
- With caching: Same area + same query type = FREE
- Properties in same neighborhood share cache

---

## Database Schema Changes

### New Tables

```sql
-- Property-Specific Response Cache
-- Stores property-specific Q&A (WiFi, checkout, etc.)
CREATE TABLE response_cache (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    question_hash       VARCHAR(64) NOT NULL,
    question_text       TEXT NOT NULL,
    question_embedding  VECTOR(768),           -- For semantic similarity
    response_text       TEXT NOT NULL,
    confidence          INTEGER NOT NULL,
    knowledge_item_ids  JSONB DEFAULT '[]',
    hit_count           INTEGER DEFAULT 0,
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at          TIMESTAMP WITH TIME ZONE NOT NULL,  -- 30 days default
    last_hit_at         TIMESTAMP WITH TIME ZONE,

    CONSTRAINT unique_property_question UNIQUE(property_id, question_hash)
);

CREATE INDEX idx_response_cache_lookup
    ON response_cache(property_id, question_hash, expires_at);
CREATE INDEX idx_response_cache_embedding
    ON response_cache USING ivfflat (question_embedding vector_cosine_ops);

-- Demographic Knowledge Base (Shared Across Properties)
-- Stores location-based learnings that benefit all nearby properties
CREATE TABLE demographic_knowledge (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_hash           VARCHAR(20) NOT NULL,   -- Grid hash for ~2km area
    area_lat            DECIMAL(9,6) NOT NULL,  -- Center latitude
    area_lng            DECIMAL(9,6) NOT NULL,  -- Center longitude
    question            TEXT NOT NULL,
    question_embedding  VECTOR(768),
    response            TEXT NOT NULL,
    category            VARCHAR(50) NOT NULL,   -- restaurant, transport, etc.
    confidence          INTEGER NOT NULL,
    source_property_id  UUID REFERENCES properties(id) ON DELETE SET NULL,
    times_used          INTEGER DEFAULT 0,
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at          TIMESTAMP WITH TIME ZONE NOT NULL,  -- 90 days default
    last_used_at        TIMESTAMP WITH TIME ZONE,

    CONSTRAINT unique_area_question UNIQUE(area_hash, question_embedding)
);

CREATE INDEX idx_demographic_area
    ON demographic_knowledge(area_hash, category, expires_at);
CREATE INDEX idx_demographic_embedding
    ON demographic_knowledge USING ivfflat (question_embedding vector_cosine_ops);
CREATE INDEX idx_demographic_location
    ON demographic_knowledge(area_lat, area_lng);

-- Area hash computation (for grouping nearby properties)
-- Example: grid_hash(48.8566, 2.3522) = 'eu_48.86_2.35'
-- Properties within ~2km share the same area_hash
```

### Area Hash Function

```python
def compute_area_hash(lat: float, lng: float) -> str:
    """
    Compute geographic area hash for demographic knowledge sharing.
    Groups properties within ~2km of each other.
    """
    # Round to 2 decimal places (~1.1km precision at equator)
    grid_lat = round(lat, 2)
    grid_lng = round(lng, 2)

    # Determine region prefix
    if lat >= 35 and lat <= 70 and lng >= -10 and lng <= 40:
        region = 'eu'  # Europe
    else:
        region = 'gl'  # Global

    return f"{region}_{grid_lat}_{grid_lng}"

# Examples:
# Paris: compute_area_hash(48.8566, 2.3522) → 'eu_48.86_2.35'
# Multiple properties in Marais district share this hash
```

### Modify Existing Tables

```sql
-- Add embeddings to knowledge_items
ALTER TABLE knowledge_items ADD COLUMN question_embedding VECTOR(768);
ALTER TABLE knowledge_items ADD COLUMN answer_embedding VECTOR(768);
ALTER TABLE knowledge_items ADD COLUMN embedding_model VARCHAR(50);
ALTER TABLE knowledge_items ADD COLUMN embedded_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX idx_knowledge_items_q_embedding
    ON knowledge_items USING ivfflat (question_embedding vector_cosine_ops);
```

---

## Implementation Phases

### Phase 1: Property Response Cache
**Impact:** 30-40% cost reduction for property-specific questions

- [ ] Create `response_cache` table + migration
- [ ] Enable pgvector extension in PostgreSQL
- [ ] Implement question normalization + hashing
- [ ] Add embedding generation for questions
- [ ] Implement cache lookup in guest service
- [ ] Auto-save high-confidence responses
- [ ] Cache invalidation on knowledge_item update

### Phase 2: AI Intent Analysis
**Impact:** Intelligent routing, skip cache for conversational messages

- [ ] Add intent classification to Gemini prompt
- [ ] Implement `should_check_cache()` logic
- [ ] Add learning type classification (property vs demographic)
- [ ] Skip cache for conversational/escalation messages
- [ ] Track cache hit/miss metrics

### Phase 3: Demographic Knowledge Base
**Impact:** 20-30% additional savings, cross-property benefits

- [ ] Create `demographic_knowledge` table + migration
- [ ] Implement `compute_area_hash()` function
- [ ] Add demographic cache lookup
- [ ] Auto-save demographic learnings
- [ ] Longer TTL for demographic data (90 days)

### Phase 4: Recommendation Integration
**Impact:** External API cost reduction (Foursquare)

- [ ] Wire existing `recommendation_cache` into demographic flow
- [ ] Merge Foursquare results with AI-learned recommendations
- [ ] Unified response format for recommendations

---

## Cost Projection

**Current (No Caching):**
- 20,000 questions/month × $0.005 avg = **$100/month**

**With Response Cache (Phase 1):**
- 40% cache hit rate
- 12,000 Gemini calls × $0.005 = **$60/month**

**With Semantic Search (Phase 2):**
- Additional 30% answered by embeddings
- 8,400 Gemini calls × $0.005 = **$42/month**
- Plus embedding costs: 20,000 × $0.0001 = $2/month
- **Total: $44/month**

**With Auto-Learning (Phase 3):**
- Continuous improvement
- Estimated additional 10% reduction
- **~$40/month** (60% reduction from baseline)

---

## Host Dashboard Additions

### AI Performance Analytics
```
┌─────────────────────────────────────────────────────────────┐
│  AI Performance - Le Petit Nid                              │
├─────────────────────────────────────────────────────────────┤
│  This Month:                                                │
│  • 156 questions answered                                   │
│  • 89 from property cache (57%)                            │
│  • 42 from demographic knowledge (27%)                      │
│  • 25 required Gemini API (16%)                             │
│  • Estimated savings: €4.50                                 │
│                                                             │
│  Top Cached Questions (Property):                           │
│  1. WiFi password (34 hits)                                │
│  2. Checkout time (28 hits)                                 │
│  3. Parking location (19 hits)                              │
│                                                             │
│  Top Shared Knowledge (Area):                               │
│  1. Italian restaurants (12 hits across 3 properties)       │
│  2. Metro directions (8 hits across 2 properties)           │
│  3. Pharmacy locations (6 hits across 4 properties)         │
└─────────────────────────────────────────────────────────────┘
```

### Learning Insights (Optional View)
```
┌─────────────────────────────────────────────────────────────┐
│  Recent AI Learnings (auto-approved)                        │
├─────────────────────────────────────────────────────────────┤
│  📍 Property-Specific:                                      │
│  • "Pool hours" → "Open 8am-9pm, towels in cabinet"         │
│  • "Trash day" → "Collection is Tuesday morning"            │
│                                                             │
│  🌍 Shared with Area (4 properties benefit):                │
│  • "Best croissants" → "Boulangerie Paul, 5 min walk"       │
│  • "Uber availability" → "Yes, also try Bolt app"           │
│                                                             │
│  ⚠️ If any learning is incorrect:                           │
│  [Flag for Correction]                                      │
└─────────────────────────────────────────────────────────────┘
```

Note: Hosts don't need to approve learnings, but can flag incorrect ones if they notice issues.

---

## Design Decisions (Resolved)

1. **Auto-approval:** ✅ Yes - high-confidence (85%+) responses are auto-approved immediately. No manual host review required.

2. **Cross-property learning:** ✅ Yes - demographic/recommendation learnings are shared across all properties in the same geographic area (~2km grid).

3. **Cache lookup strategy:** ✅ AI-driven - the AI decides when to check cache based on question type. Conversational messages skip cache entirely.

4. **Learning types:** ✅ Two types - property-specific (WiFi, checkout) and demographic (restaurants, transport).

## Open Questions

1. **Cache TTL:** Property cache = 30 days, Demographic = 90 days. Should these be configurable per host?

2. **Embedding model:** Gemini embedding vs. OpenAI ada-002? Gemini is simpler (same provider), ada-002 might be better quality.

3. **Area grid size:** Currently ~2km grid. Should high-density cities use smaller grids (more precise)?

4. **Escalation learning:** When an escalated issue is resolved, should we create a learning from the resolution?

---

## Next Steps

1. Review this plan
2. Decide on implementation order
3. Create database migrations
4. Implement Phase 1 (Response Cache)
5. Test with real traffic
6. Continue to Phase 2-4

---

## Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-03-01 | Initial plan |
| 2.0 | 2026-03-02 | Major revision: Added learning types (property vs demographic), auto-approval, intelligent cache lookup, removed manual host review workflow |
