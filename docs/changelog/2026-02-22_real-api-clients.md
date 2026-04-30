# 2026-02-22: Real API Clients & Backend Routes

**Commit**: `c6242dd`
**Files Changed**: 19 (+10676 lines)

---

## Summary

Added complete real API client layer for both frontends, ready to replace mock services when backend integration is complete. Also added backend dashboard and guides routes, plus password authentication migration.

---

## Frontend API Clients

### Host-Web (`apps/host-web/src/api/`)

#### client.ts (Centralized HTTP Client)
**Location**: `apps/host-web/src/api/client.ts`

```typescript
// Base URL from environment
export const API_BASE = import.meta.env.VITE_API_URL || '/v1'

// Custom error class
export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: Record<string, unknown>
}

// HTTP methods with automatic error handling
export async function get<T>(path: string): Promise<T>
export async function post<T>(path: string, body?: unknown): Promise<T>
export async function patch<T>(path: string, body: unknown): Promise<T>
export async function del<T>(path: string): Promise<T>
```

#### properties.ts (Property Management)
**Location**: `apps/host-web/src/api/properties.ts`

Endpoints per 04-architecture.md:
| Function | Endpoint | Purpose |
|----------|----------|---------|
| `getProperties()` | `GET /v1/properties` | List host's properties |
| `getProperty(id)` | `GET /v1/properties/{id}` | Get property detail |
| `updateProperty(id, data)` | `PATCH /v1/properties/{id}` | Update property |
| `activateProperty(id)` | `POST /v1/properties/{id}/activate` | Activate for guests |
| `syncProperties()` | `POST /v1/properties/sync` | Manual Hospitable sync |

Includes snake_case → camelCase transformation for frontend consumption.

#### analytics.ts
**Location**: `apps/host-web/src/api/analytics.ts`

| Function | Endpoint |
|----------|----------|
| `getAnalyticsOverview(days)` | `GET /v1/analytics/overview` |
| `getAnalyticsChart(metric, range)` | `GET /v1/analytics/chart/{metric}` |
| `getPropertyAnalytics(propertyId, range)` | `GET /v1/properties/{id}/analytics` |

#### conversations.ts
**Location**: `apps/host-web/src/api/conversations.ts`

| Function | Endpoint |
|----------|----------|
| `getConversations(params)` | `GET /v1/conversations` |
| `getConversation(id)` | `GET /v1/conversations/{id}` |
| `getConversationMessages(id)` | `GET /v1/conversations/{id}/messages` |
| `sendMessage(id, content)` | `POST /v1/conversations/{id}/messages` |
| `resolveConversation(id)` | `POST /v1/conversations/{id}/resolve` |

#### escalations.ts
**Location**: `apps/host-web/src/api/escalations.ts`

| Function | Endpoint |
|----------|----------|
| `getEscalations(params)` | `GET /v1/escalations` |
| `getEscalation(id)` | `GET /v1/escalations/{id}` |
| `resolveEscalation(id, response)` | `POST /v1/escalations/{id}/resolve` |
| `dismissEscalation(id, reason)` | `POST /v1/escalations/{id}/dismiss` |

#### guides.ts
**Location**: `apps/host-web/src/api/guides.ts`

| Function | Endpoint |
|----------|----------|
| `getGuide(propertyId)` | `GET /v1/properties/{id}/guide` |
| `updateGuide(propertyId, guide)` | `PUT /v1/properties/{id}/guide` |
| `generateGuideSection(propertyId, section)` | `POST /v1/properties/{id}/guide/generate` |
| `publishGuide(propertyId)` | `POST /v1/properties/{id}/guide/publish` |

#### digitalGuides.ts
**Location**: `apps/host-web/src/api/digitalGuides.ts`

| Function | Endpoint |
|----------|----------|
| `getDigitalGuide(propertyId)` | `GET /v1/properties/{id}/digital-guide` |
| `updateDigitalGuide(propertyId, data)` | `PUT /v1/properties/{id}/digital-guide` |

#### settings.ts
**Location**: `apps/host-web/src/api/settings.ts`

| Function | Endpoint |
|----------|----------|
| `getSettings()` | `GET /v1/settings` |
| `updateSettings(data)` | `PATCH /v1/settings` |
| `updateNotificationSettings(data)` | `PATCH /v1/settings/notifications` |
| `updatePassword(current, new)` | `POST /v1/settings/password` |

---

### Guest-Web (`apps/guest-web/src/api/`)

#### client.ts
**Location**: `apps/guest-web/src/api/client.ts`

Same pattern as host-web client.

#### chat.ts
**Location**: `apps/guest-web/src/api/chat.ts`

| Function | Endpoint |
|----------|----------|
| `sendMessage(propertyId, message, sessionId)` | `POST /v1/guest/chat` |
| `getChatHistory(propertyId, sessionId)` | `GET /v1/guest/chat/history` |

#### guide.ts
**Location**: `apps/guest-web/src/api/guide.ts`

| Function | Endpoint |
|----------|----------|
| `getGuide(propertyId)` | `GET /v1/guest/properties/{id}/guide` |
| `getPropertyInfo(propertyId)` | `GET /v1/guest/properties/{id}` |

#### recommendations.ts
**Location**: `apps/guest-web/src/api/recommendations.ts`

| Function | Endpoint |
|----------|----------|
| `getRecommendations(propertyId, category)` | `GET /v1/guest/properties/{id}/recommendations` |

#### analytics.ts
**Location**: `apps/guest-web/src/api/analytics.ts`

| Function | Endpoint |
|----------|----------|
| `trackEvent(event, data)` | `POST /v1/guest/analytics/event` |

---

## Backend Routes

### dashboard.py
**Location**: `apps/server/routes/dashboard.py`

```python
@router.get("/dashboard")
async def get_dashboard(current_host: CurrentHost, db: DbSession) -> dict:
    """
    Returns aggregated dashboard data:
    - Total properties, active properties
    - Messages today, response rate
    - Active escalations
    - Recent activity
    """
```

### guides.py
**Location**: `apps/server/routes/guides.py`

Guide management endpoints for property guides.

---

## Database Migration

### 20260215_add_password_hash_to_hosts.py
**Location**: `apps/server/alembic/versions/20260215_add_password_hash_to_hosts.py`

```python
# Adds password_hash column to hosts table
# Enables email/password authentication alongside Google OAuth
op.add_column('hosts', sa.Column('password_hash', sa.String(255), nullable=True))
```

---

## How to Switch from Mocks to Real API

Currently `apps/host-web/src/api/index.ts` uses mocks:

```typescript
const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'
export const authService = useMocks ? mockAuthService : realAuthService
```

To switch to real API:
1. Set `VITE_USE_MOCKS=false` in `.env`
2. Update `index.ts` to import real services:

```typescript
import { getProperties, getProperty } from './properties'
import { getAnalyticsOverview } from './analytics'
// etc.
```

---

## Data Flow

### Current (Mocks)
```
Component → api/index.ts → mock/*Service.ts → hardcoded data
```

### After Switch (Real)
```
Component → api/index.ts → api/*.ts → client.ts → /v1/* → FastAPI → PostgreSQL
```

---

## Files Added

| File | Lines | Purpose |
|------|-------|---------|
| `host-web/src/api/client.ts` | 150 | HTTP client wrapper |
| `host-web/src/api/properties.ts` | 280 | Property API |
| `host-web/src/api/analytics.ts` | 200 | Analytics API |
| `host-web/src/api/conversations.ts` | 180 | Conversations API |
| `host-web/src/api/escalations.ts` | 150 | Escalations API |
| `host-web/src/api/guides.ts` | 200 | Guides API |
| `host-web/src/api/digitalGuides.ts` | 80 | Digital guides API |
| `host-web/src/api/settings.ts` | 190 | Settings API |
| `guest-web/src/api/client.ts` | 120 | Guest HTTP client |
| `guest-web/src/api/chat.ts` | 130 | Chat API |
| `guest-web/src/api/guide.ts` | 40 | Guide API |
| `guest-web/src/api/recommendations.ts` | 40 | Recommendations API |
| `guest-web/src/api/analytics.ts` | 20 | Event tracking |
| `server/routes/dashboard.py` | 100 | Dashboard endpoint |
| `server/routes/guides.py` | 80 | Guides endpoint |
| `server/alembic/.../password_hash.py` | 50 | Migration |

---

## Related

- API contracts: `docs/prompt-engine/04-architecture (2).md`
- Previous commit: `07f3968` (documentation system)
