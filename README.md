# Needs — AI Property Concierge for Vacation Rentals

**Automate guest communication. Answer questions 24/7. Stop repeating yourself.**

Needs is an AI-powered concierge platform for vacation rental hosts. Guests get instant, accurate answers about their stay — WiFi passwords, check-in procedures, local recommendations, house rules — while hosts reclaim hours of their week.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-blue?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-green?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Powered%20by-Google%20Gemini-4285F4?logo=google&logoColor=white)

---

## The Problem

Short-term rental hosts answer the same questions over and over:

> *"What's the WiFi password?"*
> *"Where do I park?"*
> *"How does the coffee machine work?"*
> *"Any restaurant recommendations nearby?"*
> *"What time is check-out?"*

This leads to **delayed responses**, **inconsistent information**, **frustrated guests**, and **avoidable negative reviews** — not because the property was bad, but because communication was slow.

**The numbers:**
- Average host spends **8-12 hours/week** on repetitive guest messaging
- **67%** of negative reviews cite communication issues, not property quality
- Guests expect responses within **15 minutes** — hosts can't always deliver

## The Solution

Needs creates a **property-specific knowledge base** from host-approved information, then uses AI to deliver instant, grounded responses to guest inquiries.

```
Host answers smart questions about their property (once, ~15 min)
        ↓
AI builds a comprehensive knowledge base
        ↓
Guest gets a personal concierge link
        ↓
Guest asks anything → AI responds in <3 seconds using ONLY approved info
        ↓
Can't answer? → Escalates to host with full context
```

**Zero hallucinations.** Every AI response is traceable to host-approved knowledge. When the AI doesn't know something, it says so.

---

## Key Features

### For Hosts

| Feature | Description |
|---------|-------------|
| **Smart Onboarding** | AI-generated questions tailored to your property type. Answer once, never repeat. ~15 minutes to a fully working concierge. |
| **Knowledge Base** | All property info stored, organized, and searchable. Update anytime — changes reflect instantly in guest responses. |
| **Interactive Guide** | Auto-generated digital guidebook guests can browse. Beautiful, mobile-friendly, always up to date. |
| **Airbnb Import** | Import property details directly from your Airbnb listing URL. No retyping. |
| **Escalation System** | When the AI can't answer, it escalates to you with the full conversation context. Respond once, AI learns for next time. |
| **Analytics Dashboard** | See what guests ask most, response accuracy, resolution rates, and engagement metrics. Know your guests better. |
| **Multi-Property** | Manage unlimited properties from a single dashboard. Each gets its own knowledge base and concierge link. |
| **Hospitable Sync** | Connect your Hospitable PMS via OAuth. Properties, reservations, and guest info sync automatically. |

### For Guests

| Feature | Description |
|---------|-------------|
| **AI Chat** | Ask anything about the property in natural language. Instant, accurate answers — 24/7, any timezone. |
| **Digital Guide** | Browse a beautiful interactive guidebook with property info, house rules, appliance guides, and local tips. |
| **Local Recommendations** | AI-powered suggestions for restaurants, activities, attractions, and hidden gems — personalized to trip context. |
| **Multi-language** | Ask in any language, get answers in any language. The AI handles translation seamlessly. |
| **No App Required** | Works in any browser. Guests just click a link — no downloads, no sign-ups. |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                               │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │Host Dashboard │  │Guest Experience│  │  Marketing Site  │  │
│  │  React + Vite │  │ React + Vite  │  │    Next.js 16    │  │
│  │   :5500       │  │   :3001       │  │                  │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────────┘  │
│         │                  │                   │              │
└─────────┼──────────────────┼───────────────────┼──────────────┘
          │                  │                   │
          ▼                  ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                     BACKEND API                              │
│                 Python FastAPI :8000                          │
│                                                              │
│  ┌─────────┐ ┌──────────┐ ┌────────┐ ┌──────────────────┐   │
│  │  Auth   │ │Properties│ │  Chat  │ │   Knowledge      │   │
│  │ Routes  │ │  Routes  │ │ Routes │ │    Routes         │   │
│  └────┬────┘ └────┬─────┘ └───┬────┘ └────────┬─────────┘   │
│       │           │           │                │             │
│  ┌────▼───────────▼───────────▼────────────────▼──────────┐  │
│  │                  Service Layer                          │  │
│  └────┬───────────┬───────────┬────────────────┬──────────┘  │
│       │           │           │                │             │
└───────┼───────────┼───────────┼────────────────┼─────────────┘
        │           │           │                │
        ▼           ▼           ▼                ▼
┌──────────┐ ┌──────────┐ ┌──────────┐  ┌──────────────────┐
│PostgreSQL│ │  Redis   │ │  Gemini  │  │  Integrations    │
│ pgvector │ │  Cache   │ │   AI     │  │ Hospitable       │
│          │ │          │ │          │  │ Foursquare       │
│          │ │          │ │          │  │ TripAdvisor      │
│          │ │          │ │          │  │ Geoapify         │
└──────────┘ └──────────┘ └──────────┘  │ Resend           │
                                        │ Cloudflare R2    │
                                        └──────────────────┘
```

### Monorepo Structure

```
needs/
├── apps/
│   ├── marketing/          Next.js 16 — Landing page, auth, API routes
│   ├── host-web/           React + Vite — Host dashboard (port 5500)
│   ├── guest-web/          React + Vite — Guest experience (port 3001)
│   └── server/             Python FastAPI — Backend API (port 8000)
├── packages/
│   └── shared/             Shared UI components, types, utilities
├── docs/                   PRD, technical specs, prompt engineering
├── prisma/                 Database schema & migrations
└── docker-compose.yml      PostgreSQL 16 + Redis 7
```

### Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Marketing & Auth** | Next.js 16, Tailwind CSS, Prisma | SSR for SEO, server actions for auth |
| **Host Dashboard** | React 18, Vite, Zustand, Tailwind | Fast HMR, lightweight state management |
| **Guest Experience** | React 18, Vite, Tailwind | Mobile-first, fast load times |
| **Backend API** | Python 3.11+, FastAPI, SQLAlchemy | Async-native, auto-docs, type-safe |
| **Database** | PostgreSQL 16 + pgvector | Vector search for RAG, battle-tested |
| **Cache** | Redis 7 | Session cache, rate limiting, pub/sub |
| **AI Engine** | Google Gemini (primary) | Best price/performance for grounded QA |
| **AI Fallback** | Llama via Hugging Face | Offline fallback, no vendor lock-in |
| **PMS** | Hospitable API (OAuth 2.0) | Largest independent PMS for short-term rentals |
| **Places** | Foursquare + TripAdvisor + Geoapify | Rich POI data, reviews, geocoding |
| **Email** | Resend | Developer-friendly transactional email |
| **Storage** | Cloudflare R2 | S3-compatible, no egress fees |
| **Maps** | Leaflet + OpenStreetMap | Free, customizable, privacy-friendly |

### How the AI Works — Three-Tier Knowledge Retrieval

The chat system uses a **three-tier retrieval pipeline** to find the best knowledge for each guest question. This isn't a simple keyword search — it combines full-text search, vector similarity, and LLM re-ranking.

```
Guest: "Where can I park my car?"
              ↓
┌─────────────────────────────────────────────────────┐
│  TIER 1: Full-Text Search (PostgreSQL TSVECTOR)     │
│                                                      │
│  - Weighted: question = 'A', answer = 'B'           │
│  - Computed column with ts_rank scoring              │
│  - Fast, catches exact keyword matches               │
│  → Returns top 10 candidates                         │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│  TIER 2: Vector Similarity (pgvector, 768-dim)      │
│                                                      │
│  - Guest message → Gemini embedding-001              │
│  - Cosine similarity against knowledge embeddings    │
│  - Catches semantic matches keyword search misses    │
│  → Returns top 5 candidates, merged with Tier 1      │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│  TIER 3: LLM Generation (Gemini 1.5 Flash)         │
│                                                      │
│  - System prompt enforces grounded-only responses    │
│  - temperature=0.3, topP=0.8, topK=40               │
│  - Only uses retrieved context — never hallucinates  │
│  - If confidence < threshold → escalate to host      │
│  → Response delivered in <3 seconds                  │
└─────────────────────────────────────────────────────┘
```

**Why three tiers?** Full-text search is fast but misses semantic meaning ("parking" vs "where to leave my vehicle"). Vector search catches meaning but is slower. Combining both with LLM re-ranking gives the best accuracy at speed.

### Knowledge Item Schema

Each knowledge item is a Q&A pair with search infrastructure:

```python
class KnowledgeItem:
    id:              UUID          # Primary key
    property_id:     UUID          # FK → properties (CASCADE delete)
    question:        Text          # The question this answers
    answer:          Text | None   # Host-provided answer (null = unanswered)
    search_vector:   TSVECTOR      # Computed: weighted A (question) + B (answer)
    embedding:       Vector(768)   # Gemini embedding-001 vector
    category:        String(50)    # basics, amenities, location, rules, etc.
    is_required:     Boolean       # Must be answered before going live
    source:          String(50)    # ai_generated, host_manual, airbnb_import
    confidence:      Float         # AI confidence in the answer (0-1)
    times_served:    Integer       # How many times this was used in a response
    last_served_at:  DateTime      # Last time it was retrieved
```

### Database Schema (18 Tables)

```
hosts                    Properties synced from Hospitable
├── hospitable_tokens    OAuth tokens (Fernet-encrypted at rest)
├── sessions             JWT sessions with refresh tokens
├── properties           Vacation rental properties
│   ├── knowledge_items  Q&A pairs with TSVECTOR + pgvector embeddings
│   ├── knowledge_gaps   Questions the AI couldn't answer (auto-captured)
│   ├── bookings         Reservation data from PMS
│   ├── guest_sessions   Per-stay guest access (access code + expiry)
│   │   ├── trip_preferences   Guest preferences for recommendations
│   │   └── messages     Chat messages (guest + AI + host)
│   ├── escalations      AI-to-host escalation with context
│   ├── reviews          Post-stay reviews
│   ├── recommendations  Cached local recommendations (Foursquare/TripAdvisor)
│   ├── recommendation_cache  TTL-based cache for places API calls
│   ├── billable_records Monthly billing snapshots
│   └── emergency_incidents   Safety alerts
├── sync_logs            PMS sync history (success/failure tracking)
└── audit_logs           Immutable security audit trail (2-year retention)
```

All tables use **UUID primary keys**, **timezone-aware timestamps**, and **soft deletes** (`deleted_at`) where applicable. Every query is scoped by `host_id` for tenant isolation.

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/v1/auth/register` | Create a new host account |
| `POST` | `/v1/auth/login` | Login → JWT access + refresh tokens |
| `POST` | `/v1/auth/refresh` | Refresh an expired access token |
| `GET` | `/v1/auth/hospitable/connect` | Initiate Hospitable OAuth flow |
| `GET` | `/v1/auth/hospitable/callback` | Handle OAuth callback |

### Properties
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/properties` | List all properties for authenticated host |
| `POST` | `/v1/properties` | Create a new property |
| `GET` | `/v1/properties/:id` | Get property details |
| `PUT` | `/v1/properties/:id` | Update property info |
| `DELETE` | `/v1/properties/:id` | Delete a property |

### Knowledge Base
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/properties/:id/knowledge` | List knowledge items for a property |
| `POST` | `/v1/properties/:id/knowledge` | Add a knowledge item |
| `PUT` | `/v1/knowledge/:id` | Update a knowledge item |
| `DELETE` | `/v1/knowledge/:id` | Remove a knowledge item |

### Guest Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/v1/guest/chat` | Send message → get AI response |
| `GET` | `/v1/guest/conversations/:id` | Retrieve conversation history |
| `WS` | `/v1/ws/chat` | Real-time chat via WebSocket |

### Escalations
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/escalations` | List all escalations |
| `GET` | `/v1/escalations/:id` | Get escalation details |
| `PUT` | `/v1/escalations/:id` | Resolve an escalation |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/analytics/overview` | Dashboard summary metrics |
| `GET` | `/v1/analytics/questions` | Most frequently asked questions |
| `GET` | `/v1/analytics/satisfaction` | Guest satisfaction scores |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/settings` | Get user settings |
| `PUT` | `/v1/settings` | Update user settings |

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **pnpm**
- **Python** 3.11+
- **Docker** and **Docker Compose**

### 1. Clone

```bash
git clone https://github.com/twentyseventhllc/Needs.git
cd Needs
```

### 2. Start databases

```bash
docker-compose up -d
```

This starts **PostgreSQL 16** (with pgvector) on port 5432 and **Redis 7** on port 6379.

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your API keys. At minimum you need:
- `DATABASE_URL` — pre-filled for Docker setup
- `REDIS_URL` — pre-filled for Docker setup
- `JWT_SECRET` — generate with `openssl rand -base64 32`
- `ENCRYPTION_KEY` — generate with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`
- `GEMINI_API_KEY` — get from [Google AI Studio](https://makersuite.google.com/app/apikey)

### 4. Backend

```bash
cd apps/server
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head            # Run database migrations
uvicorn main:app --reload --port 8000
```

API docs available at `http://localhost:8000/docs` (Swagger UI).

### 5. Host Dashboard

```bash
cd apps/host-web
pnpm install
pnpm dev                        # → http://localhost:5500
```

### 6. Guest Experience

```bash
cd apps/guest-web
pnpm install
pnpm dev                        # → http://localhost:3001
```

### 7. Marketing Site

```bash
cd apps/marketing
pnpm install
pnpm dev
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis connection string |
| `JWT_SECRET` | Yes | Secret for JWT signing |
| `ENCRYPTION_KEY` | Yes | Fernet key for encrypting sensitive data at rest |
| `GEMINI_API_KEY` | Yes | Google Gemini API key for AI responses |
| `HOSPITABLE_CLIENT_ID` | For PMS sync | Hospitable OAuth client ID |
| `HOSPITABLE_CLIENT_SECRET` | For PMS sync | Hospitable OAuth client secret |
| `HOSPITABLE_REDIRECT_URI` | For PMS sync | OAuth callback URL |
| `FOURSQUARE_API_KEY` | For recommendations | Foursquare Places API |
| `TRIPADVISOR_API_KEY` | For recommendations | TripAdvisor content API |
| `GEOAPIFY_API_KEY` | For maps | Geocoding and map tiles |
| `RESEND_API_KEY` | For email | Transactional email via Resend |
| `R2_ACCOUNT_ID` | For uploads | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | For uploads | R2 access key |
| `R2_SECRET_ACCESS_KEY` | For uploads | R2 secret key |
| `R2_BUCKET_NAME` | For uploads | R2 bucket name |

---

## Project Structure (Detailed)

<details>
<summary><strong>Backend — <code>apps/server/</code></strong></summary>

```
apps/server/
├── main.py                 FastAPI app entry point
├── config.py               Settings & env config
├── deps.py                 Dependency injection (auth, db session)
├── routes/
│   ├── auth.py             Registration, login, JWT, OAuth
│   ├── properties.py       Property CRUD
│   ├── knowledge.py        Knowledge base management
│   ├── chat.py             Guest chat & AI responses
│   ├── guest.py            Guest-facing public endpoints
│   ├── conversations.py    Conversation history
│   ├── escalations.py      Escalation handling
│   ├── analytics.py        Dashboard metrics
│   ├── settings.py         User preferences
│   ├── webhooks.py         Hospitable webhook receiver
│   ├── ws.py               WebSocket for real-time chat
│   └── health.py           Health check endpoint
├── services/
│   ├── auth.py             Auth business logic
│   ├── property.py         Property business logic
│   ├── knowledge.py        Knowledge CRUD + embeddings
│   ├── chat.py             AI chat orchestration
│   ├── escalation.py       Escalation logic
│   └── guest.py            Guest session management
├── models/                 SQLAlchemy ORM models
├── schemas/                Pydantic request/response schemas
├── integrations/
│   ├── gemini/             Google Gemini AI client
│   ├── hospitable/         Hospitable PMS (OAuth, properties, reservations)
│   ├── foursquare/         Places search & details
│   ├── tripadvisor/        Attractions & reviews
│   ├── geoapify/           Geocoding & routing
│   ├── r2/                 Cloudflare R2 file storage
│   └── resend/             Email notifications
├── core/
│   ├── database.py         SQLAlchemy engine & session
│   ├── security.py         JWT, password hashing, encryption
│   └── exceptions.py       Custom exception handlers
├── middleware/             CORS, rate limiting, request logging
├── jobs/                   Background tasks
└── alembic/               Database migrations
```

</details>

<details>
<summary><strong>Host Dashboard — <code>apps/host-web/</code></strong></summary>

```
apps/host-web/src/
├── api/                    API client (axios + interceptors)
├── components/
│   ├── ui/                 Button, Input, Modal, Card, Badge, etc.
│   ├── layout/             Header, Sidebar, PageLayout
│   ├── dashboard/          Stats cards, activity feed, quick actions
│   ├── property/           Property cards, detail views, forms
│   ├── chat/               Message bubbles, conversation list
│   └── escalations/        Escalation cards, resolution forms
├── pages/
│   ├── auth/               LoginPage, RegisterPage, OAuthCallbackPage
│   ├── dashboard/          DashboardPage (overview)
│   ├── properties/         PropertiesPage, PropertyDetailPage
│   ├── escalations/        EscalationsPage
│   ├── analytics/          AnalyticsPage
│   ├── guides/             Guide editor & preview
│   └── settings/           SettingsPage
├── hooks/                  useAuth, useProperties, useChat, etc.
├── stores/                 Zustand stores (auth, properties, UI)
└── types/                  TypeScript type definitions
```

</details>

<details>
<summary><strong>Guest Experience — <code>apps/guest-web/</code></strong></summary>

```
apps/guest-web/src/
├── api/                    API client
├── components/             Guest-specific UI components
└── pages/
    ├── assistant/          AI chat interface
    ├── chat/               Conversation view
    ├── guide/              Interactive property guide
    └── recommendations/    Local recommendations & map
```

</details>

<details>
<summary><strong>Shared Package — <code>packages/shared/</code></strong></summary>

```
packages/shared/src/
├── index.ts                Main exports
├── lib/utils.ts            cn(), formatDate(), formatCurrency()
├── components/ui/          All shared UI components (Button, Card, Dialog, etc.)
└── types/                  Shared TypeScript type definitions
```

Single source of truth for UI components and utilities. Both `host-web` and `guest-web` consume from here — no code duplication.

</details>

---

## Security — Deep Dive

### Authentication Flow

```
Host registers → bcrypt(password, rounds=12) → stored hash
Host logs in   → verify hash → JWT issued (HS256, 24h expiry)
                               + refresh token (7 days, stored in DB)
Every request  → Authorization: Bearer <jwt>
               → deps.get_current_host() extracts + validates
               → returns Host model, scoped to their data
```

### Encryption

```python
# OAuth tokens encrypted at rest using AES-256 via Fernet
from cryptography.fernet import Fernet

# Encrypt before storing
encrypted = fernet.encrypt(hospitable_access_token.encode())

# Decrypt when needed for API calls
decrypted = fernet.decrypt(encrypted).decode()
```

Fernet key is derived from `ENCRYPTION_KEY` env variable. If key is not a valid Fernet key, it's derived via SHA-256.

### Tenant Isolation

Every database query is scoped. This is enforced at the dependency injection level:

```python
# Every route gets the authenticated host via dependency injection
@router.get("/properties")
async def list_properties(
    host: Annotated[Host, Depends(get_current_host)],  # ← enforced
    db: AsyncSession = Depends(get_db)
):
    # Query is ALWAYS scoped by host_id
    return await db.execute(
        select(Property).where(Property.host_id == host.id)
    )
```

### AI Safety — Grounded Responses

```
Gemini system prompt:
├── "Only use information from the provided context"
├── "If you don't have enough information, say so"
├── "Never make up facts, URLs, phone numbers, or prices"
├── temperature = 0.3 (low creativity, high consistency)
└── Safety filters: BLOCK_MEDIUM_AND_ABOVE on all 4 harm categories
```

| Concern | Implementation |
|---------|---------------|
| **Tenant Isolation** | Every DB query scoped by `host_id` via dependency injection |
| **Authentication** | JWT HS256 (24h) + refresh tokens (7d) + bcrypt(12 rounds) |
| **Encryption at Rest** | AES-256 Fernet for OAuth tokens, API keys, sensitive fields |
| **Grounded AI** | Responses use ONLY retrieved knowledge. temperature=0.3, safety filters on. |
| **Input Validation** | Pydantic schemas on every endpoint. Strict TypeScript on frontend. |
| **CORS** | Strict origin whitelist per environment |
| **No Secrets in Prompts** | API keys, tokens, passwords never passed to LLMs |
| **Rate Limiting** | Redis-backed sliding window on all public endpoints |
| **Audit Trail** | Immutable `audit_logs` table — 2-year retention, never deleted |
| **Soft Deletes** | Records are never hard-deleted — `deleted_at` timestamp for recoverability |

---

## Codebase

| Component | Files | Lines |
|-----------|-------|-------|
| Backend (Python) | 108 | ~19,000 |
| Host Dashboard (TypeScript/React) | 132 | — |
| Guest Experience (TypeScript/React) | 82 | — |
| Database migrations | 10 | — |
| Shared package | 13 UI components | — |
| Documentation | 10 spec docs + PRD | — |

**18 database tables**, **12 API route modules**, **7 service classes**, **7 external integrations**, **10 Alembic migrations**.

---

## Data Flow — Guest Chat

```
┌──────────┐     POST /v1/guest/chat     ┌──────────────┐
│  Guest   │ ──────────────────────────→ │   FastAPI     │
│  Browser │                              │   Router      │
└──────────┘                              └──────┬───────┘
                                                 │
                                         validate access_code
                                         check session expiry
                                                 │
                                          ┌──────▼───────┐
                                          │ ChatService   │
                                          │               │
                                          │ 1. Save msg   │
                                          │ 2. Embed query│──→ Gemini embedding-001
                                          │ 3. TSVECTOR   │──→ PostgreSQL full-text
                                          │ 4. pgvector   │──→ PostgreSQL cosine sim
                                          │ 5. Merge top-K│
                                          │ 6. Build prompt│
                                          │ 7. Generate   │──→ Gemini 1.5 Flash
                                          │ 8. Validate   │
                                          │ 9. Save resp  │
                                          └──────┬───────┘
                                                 │
                                    confidence < threshold?
                                          ├── YES → create Escalation
                                          └── NO  → return response
                                                 │
┌──────────┐     JSON response            ┌──────▼───────┐
│  Guest   │ ←────────────────────────── │   Response    │
│  Browser │                              │   <3 seconds  │
└──────────┘                              └──────────────┘
```

## Data Flow — Hospitable Sync

```
┌─────────────┐   OAuth 2.0    ┌──────────────┐
│  Hospitable │ ←────────────→ │  Auth Route   │
│  API        │                │  /hospitable/ │
└──────┬──────┘                └──────┬───────┘
       │                              │
       │  access_token + refresh      │  Fernet-encrypt tokens
       │  (encrypted at rest)         │  Store in hospitable_tokens
       │                              │
       ▼                              ▼
┌─────────────┐                ┌──────────────┐
│  Properties │  sync →        │ PropertySvc  │
│  Listings   │ ─────────────→ │              │
│  Bookings   │                │ Upsert props │
│  Guests     │                │ Sync bookings│
└─────────────┘                │ Create guest │
                               │   sessions   │
                               │ Log to       │
                               │  sync_logs   │
                               └──────────────┘
```

---

## Business Model

### Pricing

**€19/property/month** — charged only when the property has been occupied during the billing period.

- Empty property? No charge.
- 10 properties but only 6 occupied? Pay for 6.
- Pricing scales with your actual revenue, not your portfolio size.

### Target Market

European vacation rental hosts, starting with **France**:

| City | Why |
|------|-----|
| Paris | Highest density of short-term rentals in Europe |
| Lyon | Growing tourism, underserved by automation tools |
| Nice | Year-round tourism, international guests |
| Bordeaux | Wine tourism, high-end properties |
| Chamonix | Seasonal peaks, complex property instructions |

**Ideal customer:** Hosts managing 1–50 properties using Hospitable, Guesty, or similar PMS tools.

---

## Roadmap

### Done
- [x] Host onboarding wizard with smart questions
- [x] Property knowledge base system
- [x] AI chat with RAG (retrieval-augmented generation)
- [x] Interactive digital guest guide
- [x] Property management dashboard
- [x] Escalation system with context forwarding
- [x] Analytics dashboard (questions, accuracy, engagement)
- [x] Airbnb listing import
- [x] Hospitable OAuth integration
- [x] Multi-property support
- [x] Shared component library (packages/shared)

### Next Up
- [ ] Stripe billing integration (€19/property/month)
- [ ] Real-time WebSocket chat
- [ ] Email notifications for escalations
- [ ] Deploy to production (Vercel + Railway/Fly.io)
- [ ] Custom domain

### Future
- [ ] Multi-language knowledge base
- [ ] Guesty PMS integration
- [ ] Lodgify PMS integration
- [ ] Mobile app (React Native)
- [ ] Voice assistant for guests
- [ ] Smart pricing recommendations
- [ ] Guest satisfaction surveys
- [ ] Automated review response drafts
- [ ] WhatsApp integration
- [ ] Booking.com / VRBO import

---

## Team

Built by **TwentySeventhLLC** — a 3-person team building the future of hospitality automation.

[@maxim_drd](https://x.com/maxim_drd)

---

## License

Proprietary. All rights reserved. &copy; 2026 TwentySeventhLLC.
