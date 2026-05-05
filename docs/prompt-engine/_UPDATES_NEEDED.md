# Documentation Updates Needed

> This file tracks discrepancies between the prompt-engine docs and the actual codebase.
> Generated: February 2026
> Updated: February 9, 2026 (Architectural Reconciliation)

---

## Reconciliation Completed (Feb 9, 2026)

### Fixes Applied

| Fix | File | Description |
|-----|------|-------------|
| Settings update endpoint | `routes/settings.py` | Was a stub, now saves `notification_email_emergency` |
| Home essentials | `services/guest.py` | Now extracts wifi/door code from knowledge items |
| Development roadmap | `docs/development_roadmap.md` | Updated status of AI, Analytics to reflect reality |
| Legacy chat deprecation | `routes/chat.py` | Added deprecation notice (uses mock AI) |
| Test configuration | `tests/conftest.py` | Fixed httpx AsyncClient API (ASGITransport) |

### Key Finding: Roadmap Was Outdated

| Component | Roadmap Said | Reality |
|-----------|--------------|---------|
| AI Integration (Gemini) | 🔴 NOT STARTED | ✅ COMPLETE in GuestService |
| Analytics Dashboard | 🔴 NOT STARTED | ✅ Backend complete |
| Settings Page | 🔴 NOT STARTED | 🟡 Partial (now saves settings) |

### Duplicate Chat Pathways

There are two chat endpoints:
1. `POST /v1/guest/{access_code}/messages` → `ChatService` (MOCK AI) - LEGACY
2. `POST /v1/guest/chat` → `GuestService` (REAL GEMINI) - CURRENT

The legacy routes/chat.py is marked as deprecated but kept for backwards compatibility.

---

## Summary of Major Changes

The codebase underwent a major restructuring (commit b98f58e, Feb 6 2026):
- `apps/api` → `apps/server`
- Flat structure: removed nested `app/` folder
- `api/v1/` → `routes/`
- Separated `core/` into `core/`, `middleware/`, `jobs/`
- Consolidated dependency injection into single `deps.py`

---

## 00-charter.md

### Discrepancies Found

| Section | Doc Says | Reality |
|---------|----------|---------|
| Host Authentication | "Hospitable OAuth only (no email/password)" | Frontend has email/password + Google OAuth buttons |
| File paths | References `app/` structure | Structure is now flat under `apps/server/` |

### Changes Needed
1. Update host authentication section to reflect reality OR mark as "planned" if Hospitable-only is the goal
2. Update all file path examples

---

## 03-domain-model.md

### Discrepancies Found

| Table/Field | Doc Says | Reality |
|-------------|----------|---------|
| Model paths | `app/models/` | `models/` (relative to apps/server) |
| guest_sessions.otp_hash | NOT NULL | Nullable in model |
| guest_sessions.trip_password_hash | `trip_password_hash` | Field is called `password_hash` |
| guest_sessions | - | Has `access_code` field (not in spec) |
| guest_sessions.status | Default "pending" | Default "active" in model |

### Changes Needed
1. Update Implementation Status section paths from `app/models/` to `models/`
2. Add `access_code` field to guest_sessions spec
3. Update field names and nullability to match actual model
4. Clarify `password_hash` vs `trip_password_hash` naming

---

## 04-architecture.md

### Discrepancies Found

| Section | Doc Says | Reality |
|---------|----------|---------|
| Backend location | `apps/api/` | `apps/server/` |
| Routes location | `apps/api/app/api/v1/` | `apps/server/routes/` |
| Models location | `apps/api/app/models/` | `apps/server/models/` |
| Schemas location | `apps/api/app/schemas/` | `apps/server/schemas/` |
| Services location | `apps/api/app/services/` | `apps/server/services/` |
| Core location | `apps/api/app/core/` | `apps/server/core/` + `middleware/` + `jobs/` |
| Integrations | `apps/api/app/integrations/` | `apps/server/integrations/` |
| WebSocket | `apps/api/app/websocket/` | `apps/server/jobs/websocket.py` |
| Project name | "nexus" (in repo map) | "needs" |
| Marketing status | "Complete" | Now includes full dashboard functionality |
| API component status | "Core infrastructure complete, routes are placeholders" | Routes are now fully implemented |
| Host auth | "Hospitable OAuth only" | Email/password + Google OAuth in frontend |

### Changes Needed
1. Update ALL file path references throughout document
2. Update Golden Repo Map with new structure
3. Update component statuses
4. Fix project name references
5. Update Quick Reference File Location Rules table

---

## 05-integrations.md

### Likely Discrepancies
- Integration client paths reference old structure
- Need to verify actual vs documented integration implementations

---

## 07-security.md

### Likely Discrepancies
- Auth flow documentation may not match actual implementation
- Path references

---

## Other Docs (01, 02, 06, 08, 09, 10)

Need review for:
- Any path references
- Any architectural assumptions
- Implementation status sections

---

## Priority Order

1. **04-architecture.md** - Most critical, affects all development
2. **03-domain-model.md** - Database schema is source of truth
3. **00-charter.md** - Core rules and principles
4. **05-integrations.md** - External API contracts
5. **07-security.md** - Security rules
6. Rest of docs

---

## New Structure Reference

```
apps/server/                     # BACKEND (was apps/api/)
├── main.py                      # FastAPI application entry
├── config.py                    # Settings from environment
├── deps.py                      # Dependency injection (auth, db)
├── routes/                      # API endpoints (was app/api/v1/)
│   ├── auth.py
│   ├── properties.py
│   ├── knowledge.py
│   ├── chat.py
│   ├── guest.py
│   ├── escalations.py
│   ├── analytics.py
│   ├── settings.py
│   ├── conversations.py
│   ├── webhooks.py
│   ├── health.py
│   └── ws.py
├── models/                      # SQLAlchemy ORM models
├── schemas/                     # Pydantic request/response schemas
├── services/                    # Business logic layer
├── integrations/                # External API clients
│   ├── gemini/
│   ├── hospitable/
│   ├── foursquare/
│   ├── tripadvisor/
│   ├── geoapify/
│   ├── resend/
│   └── r2/
├── core/                        # Database, security, exceptions
├── middleware/                  # HTTP middleware
├── jobs/                        # Background jobs & WebSocket
├── alembic/                     # Database migrations
└── tests/
```
