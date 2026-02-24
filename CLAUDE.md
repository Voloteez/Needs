# NEEDS - AI Property Concierge

> This file provides context for Claude Code. It is read automatically when working in this repository.

---

## ⚡ FIRST: Read the Reference Index

**BEFORE doing any work, read `docs/reference/INDEX.md`**

This saves tokens and ensures accurate changes by telling you exactly where code is located.

```
Quick lookup categories:
AUTH | DATABASE | DATA-FLOW | AI-PIPELINE | API-CONTRACTS
INTEGRATIONS | HOST-CONSOLE | GUEST-EXPERIENCE | UI-COMPONENTS
ICONS | BACKGROUND-JOBS | LOCAL-STORAGE
```

**After making changes**: Update `docs/changelog/CHANGELOG.md` and `docs/reference/INDEX.md`

---

## What Is NEEDS?

NEEDS is a SaaS platform that automates guest communication for vacation rental hosts. Hosts connect their Hospitable account, answer AI-generated questions about their properties, and guests get instant AI-powered answers 24/7.

**Business Model:** $19/property/month, charged only when occupied.

**Target Market:** European vacation rental hosts, starting with France.

## Tech Stack

| Component | Technology |
|-----------|------------|
| Host Console | React 18 + TypeScript + Vite (port 5500) |
| Guest Experience | React 18 + TypeScript + Vite (port 3001) |
| Backend API | Python 3.11+ + FastAPI (port 8000) |
| Database | PostgreSQL 16 (via SQLAlchemy + Alembic) |
| Cache | Redis 7 |
| AI Primary | Google Gemini API |
| AI Fallback | Llama via Hugging Face |
| PMS Integration | Hospitable API (OAuth 2.0) |
| Maps | Leaflet + OpenStreetMap |

## Project Structure

```
needs/
├── apps/
│   ├── server/                   # BACKEND (FastAPI)
│   │   ├── main.py               # FastAPI application entry
│   │   ├── config.py             # Settings from environment
│   │   ├── deps.py               # Dependency injection (auth, db)
│   │   ├── routes/               # API endpoints
│   │   │   ├── auth.py
│   │   │   ├── properties.py
│   │   │   ├── knowledge.py
│   │   │   ├── chat.py
│   │   │   ├── escalations.py
│   │   │   └── ...
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   ├── services/             # Business logic layer
│   │   ├── integrations/         # External API clients
│   │   │   ├── gemini/
│   │   │   ├── hospitable/
│   │   │   ├── foursquare/
│   │   │   └── ...
│   │   ├── core/                 # Database, security, exceptions
│   │   ├── middleware/           # HTTP middleware
│   │   ├── jobs/                 # Background jobs & WebSocket
│   │   ├── alembic/              # Database migrations
│   │   └── tests/
│   │
│   ├── host-web/                 # HOST CONSOLE FRONTEND
│   │   └── src/
│   │       ├── api/              # API client functions
│   │       ├── components/       # Reusable UI components
│   │       │   ├── ui/           # Base components (Button, Input, etc.)
│   │       │   ├── layout/       # Header, Sidebar, PageLayout
│   │       │   ├── dashboard/    # Dashboard-specific components
│   │       │   └── ...
│   │       ├── pages/            # Route-level components (feature folders)
│   │       │   ├── auth/         # LoginPage, OAuthCallbackPage
│   │       │   ├── dashboard/    # DashboardPage
│   │       │   ├── properties/   # PropertiesPage, PropertyDetailPage
│   │       │   ├── escalations/  # EscalationsPage
│   │       │   └── analytics/    # AnalyticsPage
│   │       ├── hooks/            # Custom React hooks (including useAuth)
│   │       └── types/            # TypeScript type definitions
│   │
│   └── guest-web/                # GUEST EXPERIENCE FRONTEND
│       └── src/
│           ├── api/              # API client functions
│           ├── components/       # Guest-specific components
│           ├── pages/            # Guest pages (assistant, explore, etc.)
│           └── ...
│
├── packages/
│   └── shared/                   # SHARED CODE (SINGLE SOURCE OF TRUTH)
│       └── src/
│           ├── index.ts          # Main exports
│           ├── lib/utils.ts      # cn(), formatDate(), formatCurrency()
│           ├── components/ui/    # All UI components (Button, Card, etc.)
│           └── [types]           # Type definitions
│
└── docs/
    ├── PRD.md
    └── prompt-engine/            # Technical specifications
```

## Before Making Changes

**Always read the relevant documentation first:**

| Change Type | Read This |
|-------------|-----------|
| Database/models | `docs/prompt-engine/03-domain-model (1).md` |
| Architecture/file locations | `docs/prompt-engine/04-architecture (2).md` |
| Integrations | `docs/prompt-engine/05-integrations (1).md` |
| Security | `docs/prompt-engine/07-security (2).md` |

## Critical Rules (Non-Negotiable)

### 1. Tenant Isolation
Every database query MUST be scoped by `user_id`. A host must never see another host's data.

```python
# CORRECT
def get_properties(db: Session, user_id: UUID):
    return db.query(Property).filter(Property.user_id == user_id).all()

# WRONG - Missing user_id filter
def get_properties(db: Session):
    return db.query(Property).all()
```

### 2. No Secrets in AI Prompts
Never include API keys, tokens, passwords, or access codes in prompts sent to AI services.

### 3. Migrations for All Schema Changes
Never modify the database schema directly. Always use Alembic migrations.

### 4. Grounded AI Responses
Guest-facing AI responses must ONLY use information from approved knowledge items.

### 5. Input Validation
All API endpoints must validate input using Pydantic schemas. Never trust user input.

### 6. Backend Layered Architecture
Routes → Services → Models. Routes handle HTTP, services handle business logic.

```python
# CORRECT - Route calls service
@router.post("/properties/sync")
async def sync_properties(service: PropertyService = Depends()):
    return await service.sync_from_hospitable(...)

# WRONG - Route contains business logic
@router.post("/properties/sync")
async def sync_properties(db: Session = Depends()):
    # 50 lines of sync logic here... NO!
```

### 7. Auth Dependency
Use `deps.get_current_host` for authentication. It returns `Host` model.

```python
from deps import get_current_host

@router.get("/me")
async def get_me(host: Annotated[Host, Depends(get_current_host)]):
    return host
```

## Common Commands

```bash
# Start local databases
docker-compose up -d

# Backend development
cd apps/server
source venv/bin/activate  # Windows: venv\Scripts\activate
uvicorn main:app --reload --port 8000

# Host Console development
cd apps/host-web
pnpm dev  # runs on port 5500

# Guest Experience development
cd apps/guest-web
pnpm dev  # runs on port 3001

# Database migrations
cd apps/server
alembic revision --autogenerate -m "description"
alembic upgrade head
```

## ⚠️ MANDATORY: Shared Package Architecture

**This is a HARD REQUIREMENT. Do not deviate.**

### The Rule: Single Source of Truth

All shared code lives in `packages/shared/`. Both `host-web` and `guest-web` consume from it.

```
packages/shared/src/
├── lib/utils.ts           # cn(), formatDate(), formatCurrency()
├── components/ui/         # Button, Card, Input, Dialog, etc.
└── [type definitions]     # Shared TypeScript types
```

### When Adding UI Components

**ALWAYS add to `packages/shared/src/components/ui/`**, then re-export from app:

```typescript
// 1. Create in packages/shared/src/components/ui/new-component.tsx
export function NewComponent() { ... }

// 2. Export from packages/shared/src/components/ui/index.ts
export { NewComponent } from './new-component'

// 3. Re-export in apps/host-web/src/components/ui/new-component.tsx
export { NewComponent } from '@needs/shared/components/ui/new-component'

// 4. Same in apps/guest-web/src/components/ui/new-component.tsx
export { NewComponent } from '@needs/shared/components/ui/new-component'
```

### When Adding Utilities

**ALWAYS add to `packages/shared/src/lib/utils.ts`**:

```typescript
// packages/shared/src/lib/utils.ts
export function newUtility() { ... }

// apps/*/src/lib/utils.ts already re-exports everything
// So existing imports continue to work
```

### Import Patterns

| What | Import From |
|------|-------------|
| UI Components | `@/components/ui/button` or `@needs/shared/components/ui/button` |
| Utilities (cn, etc.) | `@/lib/utils` or `@needs/shared/lib/utils` |
| Types | `@needs/shared` |

### Why This Matters

- **One bug fix = one place** (not two)
- **Consistent UI** across host and guest apps
- **No code drift** between apps over time

### Enforcement

Before creating any new UI component or utility:
1. Check if it exists in `packages/shared/`
2. If not, create it there FIRST
3. Then re-export from the app-specific location

**NEVER duplicate code between host-web and guest-web.**

---

## Code Style

### Python (Backend)
- Use type hints everywhere
- Follow PEP 8
- Use async/await for I/O operations
- Docstrings for public functions

### TypeScript (Frontend)
- Strict TypeScript (no `any`)
- Functional components with hooks
- Props interfaces for all components
- Use `api/` folder for API calls, not in components
- Pages go in feature folders: `pages/{feature}/{Name}Page.tsx`

## Getting Help

- **Product questions:** See `docs/PRD.md`
- **Technical specs:** See `docs/prompt-engine/`
- **Integration details:** See `docs/prompt-engine/05-integrations (1).md`

---

## Implementation Workflow

### Rule 0: ALWAYS Check Specs First

Before ANY implementation, read the relevant spec in `docs/prompt-engine/`:

| Doc | Check When |
|-----|------------|
| 00-charter | Business rules |
| 01-product-scope | Checking if feature is in scope |
| 02-user-flows | Building UI, understanding UX |
| 03-domain-model | Database models, table structure |
| **04-architecture** | **File locations, tech stack, API CONTRACTS** |
| 05-integrations | External APIs (Hospitable, Gemini, etc.) |
| 06-knowledge-system | AI search, RAG, context management |
| 07-security | Auth, encryption, validation |
| 08-quality-operations | Testing, CI/CD, monitoring |
| 09-prompt-templates | AI prompts for Gemini |
| 10-calibration | AI testing and tuning |

**API contracts (request/response shapes) are in 04-architecture under "API ENDPOINTS & CONTRACTS"**

### Rule 1: State Awareness

Before building, identify what exists vs what's missing:
```
[What exists in the codebase]
[What's missing]
```

### Rule 2: API Contracts Are Source of Truth

Frontend and backend MUST match the contracts in 04-architecture exactly.

### Rule 3: Flexible Build Order

User can build in ANY order. Handle dependencies by:
- **Frontend-first**: Include mocks matching API contract shapes
- **Backend-first**: Match what frontend expects
- **Missing dependency**: Ask user - "You'll need X first, want me to include it?"

### Rule 4: Specs Win

If implementation conflicts with docs/prompt-engine/ specs, the specs are correct.

### Rule 5: Feature Scope

If requested feature is NOT in specs, discuss before implementing:
> "This isn't in the current specs. Want to add it? It would affect [X, Y, Z]."

---

## Documentation System

### Overview

This project uses a structured documentation system to:
1. Track code changes at the technical level (not just business descriptions)
2. Provide efficient references so Claude doesn't re-parse the entire codebase
3. Maintain project context across sessions

### Key Files

| File | Purpose |
|------|---------|
| `docs/reference/INDEX.md` | **READ FIRST** - Quick lookup by category (auth, database, data-flow, etc.) |
| `docs/changelog/CHANGELOG.md` | Summary of all commits with links to details |
| `docs/changelog/YYYY-MM-DD_name.md` | Detailed commit documentation |
| `docs/changelog/TEMPLATE.md` | Template for new changelog entries |

### Categories in Reference Index

The reference index uses specific functional categories (not just "frontend/backend"):

- **AUTH** - Authentication flow, OAuth, JWT
- **DATABASE** - Schema, models, migrations
- **DATA-FLOW** - How data moves through the system
- **AI-PIPELINE** - Gemini, knowledge search, prompts
- **API-CONTRACTS** - Request/response shapes
- **INTEGRATIONS** - Hospitable, Foursquare, Airbnb scraper
- **HOST-CONSOLE** - Host-facing features
- **GUEST-EXPERIENCE** - Guest-facing features
- **UI-COMPONENTS** - Reusable components
- **BACKGROUND-JOBS** - Async processing

### Documentation Requirements

#### When to Document

**ALWAYS document at:**
1. End of session (if code changes were made)
2. Before/after any commit to main
3. After merging feature branches

#### What to Document

For each change, record:
1. **Commit hash** - For reference
2. **Files changed** - With line numbers where relevant
3. **Code-level description** - What the code does, not business speak
4. **Data flow changes** - How data moves differently now
5. **Breaking changes** - API contracts, schema changes

#### How to Document Efficiently

**DON'T re-parse everything.** Instead:

1. Read `docs/reference/INDEX.md` first - it tells you where things are
2. Only read files you're actually changing
3. Update the INDEX.md if you add new patterns/locations
4. Use file:line references (e.g., `apps/server/routes/auth.py:45`)

#### Creating a Changelog Entry

```bash
# 1. Create entry file
docs/changelog/YYYY-MM-DD_short-name.md

# 2. Use the template
docs/changelog/TEMPLATE.md

# 3. Update the main changelog
docs/changelog/CHANGELOG.md

# 4. Update INDEX.md if new locations/patterns added
docs/reference/INDEX.md
```

### Quick Answers (Efficient Lookup)

Instead of re-reading code, check these first:

| Question | Check |
|----------|-------|
| "Where does X connect to DB?" | `docs/reference/INDEX.md` → DATABASE section |
| "Where is API endpoint Y?" | `docs/reference/INDEX.md` → API-CONTRACTS section |
| "How does data flow for Z?" | `docs/reference/INDEX.md` → DATA-FLOW section |
| "What changed in last commit?" | `docs/changelog/CHANGELOG.md` → Recent Changes |
| "When was feature X added?" | `docs/changelog/CHANGELOG.md` → search for feature |

### Token-Efficient Workflow

```
START SESSION
    ↓
Read docs/reference/INDEX.md (small file, full context)
    ↓
Need specific code? → Use file:line from INDEX
    ↓
Making changes? → Update only relevant sections
    ↓
END SESSION
    ↓
Document: Update CHANGELOG.md + INDEX.md if needed
```

### Current Project State

**Last documented commit**: 2026-02-27 - Shared Package Refactoring

**What's working:**
- Host console: dashboard, properties, multi-step onboarding wizard, settings
- Guest experience: AI chat, interactive digital guide, map with nearby places
- Backend: all core routes, two-tier knowledge search
- Integrations: Airbnb import, AI guide generation, Overpass API, Google Places
- UI systems: SVG icon system, rich text component, draft persistence
- Design: Apple-style Deep Squircle cards, prose formatting
- **Shared package**: `packages/shared` wired as single source of truth
- **13 UI components** in shared package (button, card, dialog, etc.)
- **Shared utilities**: cn(), formatDate(), formatCurrency()
- **Extracted components**: Dashboard widgets, knowledge constants

**Refactoring status:**
- Phase 1 (Quick Wins): COMPLETE
- Phase 2 (Wire packages/shared): COMPLETE
- Phase 3 (Component Extraction): COMPLETE
- Phase 4 (Remove Zustand): COMPLETE
- Phase 5 (Backend Cleanup): COMPLETE

**All refactoring phases complete!**

**See**: `docs/changelog/CHANGELOG.md` for full history
**See**: `docs/REFACTORING_PLAN.md` for refactoring roadmap