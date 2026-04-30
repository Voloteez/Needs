# 2026-02-18: Backend-Frontend Contract Wiring

**Commit**: `0c834e3`
**Author**: Bo Johannes Halvfstad
**Files Changed**: 23 (+631/-667 lines)

---

## Summary

Major alignment between backend API contracts and frontend expectations. Implemented two-tier knowledge search and fixed critical N+1 query issues.

---

## Backend Changes

### 1. Knowledge Search System
**Location**: `apps/server/services/knowledge.py` (new file, 240 lines)

Two-tier search implementation:
- **Tier 1**: Full-text search using PostgreSQL `tsquery`
- **Tier 2**: Semantic search using `pgvector` embeddings

```python
# Key function: search_knowledge()
# - Takes query string
# - Returns combined results from both tiers
# - Batch fetches to avoid N+1 (uses IN clause)
```

### 2. Database Schema Updates
**Location**: `apps/server/models/knowledge_item.py:20-40`

Added columns:
- `search_vector` - TSVECTOR for full-text search
- `embedding` - VECTOR(768) for semantic search

**Migration**: `apps/server/alembic/versions/009_add_search_vector_embedding_to_knowledge_items.py`

Created indexes:
- GIN index on `search_vector`
- ivfflat index on `embedding`

### 3. New API Endpoints
**Location**: `apps/server/routes/properties.py:line-varies`

- `POST /properties/{id}/activate` - Activates property with knowledge gate
- `POST /properties/{pid}/knowledge/generate` - Triggers AI generation

**Location**: `apps/server/routes/knowledge.py` (+26 lines)
- Additional knowledge management endpoints

### 4. Schema Alignment
**Location**: `apps/server/schemas/guest.py`

Fixed contracts to match `docs/prompt-engine/04-architecture`:
- `ChatResponse.response` - Changed field name
- `GuestPropertyResponse` - Updated shape
- `HomeEssentialsResponse` - New fields
- `MessageItem.role` - Fixed enum values
- `VerifyOTPResponse.has_password` - Added field
- `ContactHostRequest` - New schema

### 5. N+1 Query Fix
**Location**: `apps/server/services/guest.py:91+`

Changed from individual queries to batch fetch using `IN` clause.

---

## Frontend Changes

### 1. Vite Proxy Fix
**Location**: `apps/host-web/vite.config.ts:line-2`

```diff
- proxy: { '/api': 'http://localhost:3000' }
+ proxy: { '/v1': 'http://localhost:8000' }
```

**Location**: `apps/guest-web/vite.config.ts:line-4`
Same change.

### 2. Auth Service
**Location**: `apps/host-web/src/api/auth.ts`

- Fixed base URL from `/api` to `/v1`
- Added missing `register()` method

### 3. Dashboard Service
**Location**: `apps/host-web/src/api/dashboard.ts`

Rewrote to call real endpoints:
- `GET /v1/analytics/overview`
- `GET /v1/properties`
- `GET /v1/escalations`

### 4. Chat Service
**Location**: `apps/guest-web/src/services/real/chatService.ts:4`

```diff
- const BASE_URL = '/api/guest/'
+ const BASE_URL = '/v1/guest/'
```

### 5. Removed Orphan Files
Deleted 5 unused files:
- `apps/host-web/src/api/real/authService.ts`
- `apps/host-web/src/api/real/dashboardService.ts`
- `apps/host-web/src/api/real/guideService.ts`
- `apps/host-web/src/api/real/propertyService.ts`
- `apps/guest-web/src/api/api/authService.ts`

---

## Data Flow Changes

### Before
```
Frontend → /api/* → Mock service → Hardcoded data
```

### After
```
Frontend → /v1/* → Vite proxy → FastAPI:8000 → PostgreSQL
                                          ↓
                                    Gemini AI (for knowledge gen)
```

---

## Breaking Changes

1. **API Base URL**: `/api` → `/v1` (frontend must update all calls)
2. **Knowledge Search Response**: Now returns `semantic_results` + `keyword_results`
3. **ChatResponse**: Field renamed (check schema)

---

## Testing Notes

To test knowledge search:
```bash
# Start backend
cd apps/server && uvicorn main:app --reload

# Test search endpoint
curl -X POST http://localhost:8000/v1/knowledge/search \
  -H "Content-Type: application/json" \
  -d '{"query": "wifi password", "property_id": "..."}'
```

---

## Related Files

- Spec: `docs/prompt-engine/04-architecture (2).md` (API contracts)
- Spec: `docs/prompt-engine/06-knowledge-system.md` (search design)
