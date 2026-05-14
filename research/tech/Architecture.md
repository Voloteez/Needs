# Architecture

> Three apps, one database, how they connect.

---

## System Diagram

```
┌─────────────────────────────────────────────────┐
│                   INTERNET                       │
└────────┬────────────────┬────────────────────────┘
         │                │
   ┌─────▼─────┐   ┌─────▼─────┐
   │ Host Web  │   │ Guest Web │
   │ :5173     │   │ :3001     │
   │ Vite+React│   │ Vite+React│
   └─────┬─────┘   └─────┬─────┘
         │                │
         │   API calls    │   API calls
         │                │
   ┌─────▼────────────────▼──────────────────────┐
   │              FastAPI Backend                  │
   │              localhost:8000                    │
   │                                               │
   │  ┌──────────┐  ┌──────────┐  ┌─────────────┐ │
   │  │ Auth API │  │Prop API  │  │ Chat API    │ │
   │  │JWT+Cookie│  │ CRUD+Sync│  │ Gemini      │ │
   │  └────┬─────┘  └────┬─────┘  └──────┬──────┘ │
   │                                               │
   │  ┌──────────────────────────────────────────┐ │
   │  │ AI Guide API  /v1/ai/                   │ │
   │  │ Claude claude-sonnet-4-5-20250929 (Anthropic) │ │
   │  └────────────────────────────────────────── ┘ │
   │       │              │               │        │
   │  ┌────▼──────────────▼───────────────▼──────┐ │
   │  │         SQLAlchemy ORM (async)           │ │
   │  └────────────────┬─────────────────────────┘ │
   │                   │                            │
   │  ┌────────────────▼─────────────────────────┐ │
   │  │         External Integrations              │ │
   │  │  Hospitable · Gemini · Foursquare          │ │
   │  │  Anthropic (Claude — guide generation)     │ │
   │  │  Nominatim (geocoding) · Overpass (POIs)  │ │
   │  │  Google Places (ratings & reviews)        │ │
   │  └──────────────────────────────────────────┘ │
   └───────────────────┬───────────────────────────┘
                       │
            ┌──────────▼──────────┐
            │   PostgreSQL 16     │    ┌───────────┐
            │   (via Docker)      │    │  Redis 7  │
            └─────────────────────┘    └───────────┘
```

---

## 1. Backend (FastAPI) — Port 8000

**Location:** `apps/server/`

- Python 3.11+ with FastAPI (async)
- SQLAlchemy 2.0 + asyncpg + Alembic migrations
- PostgreSQL 16 (Docker Compose) + Redis 7 cache
- JWT auth with httpOnly cookies (`needs_token`)
- Fernet encryption for OAuth tokens
- Anthropic Claude API for guide generation (`claude-sonnet-4-5-20250929`)
- Google Gemini API for guest AI chat (primary), Llama via Hugging Face (fallback)
- Hospitable OAuth 2.0 for property sync

```
apps/server/
├── main.py               # FastAPI entry point
├── config.py             # Settings from env (incl. ANTHROPIC_API_KEY)
├── deps.py               # Dependency injection (auth, db)
├── routes/               # API endpoints
│   └── ai.py             # POST /v1/ai/generate-guide, POST /v1/ai/regenerate
├── models/               # SQLAlchemy ORM models
├── schemas/              # Pydantic request/response
│   └── ai.py             # AIGenerationRequest, AIGenerationResponse
├── services/             # Business logic
│   ├── airbnb_scraper.py # Airbnb URL scraping
│   └── guide_generator.py# GuideGeneratorService — orchestrates AI calls
├── integrations/         # External API clients
│   ├── hospitable/       # OAuth + property sync
│   ├── gemini/           # Guest AI chat + classify + embed
│   ├── anthropic/        # Guide generation via Claude
│   │   ├── __init__.py   # Factory (mock in dev, real with API key)
│   │   ├── client.py     # Real Claude client (httpx)
│   │   ├── mock.py       # Mock client for development
│   │   └── prompts.py    # Prompt templates (5 sections + system)
│   └── foursquare/       # Place recommendations
├── core/                 # Database, security, exceptions
├── middleware/            # HTTP middleware
├── jobs/                 # Background jobs
├── alembic/              # Database migrations
└── requirements.txt      # includes anthropic>=0.40.0
```

## 2. Host Dashboard (Vite + React) — Port 5173

**Location:** `apps/host-web/`

- Vite 5 + React 18 + TypeScript + TailwindCSS
- React Router for navigation, Zustand for auth state
- Recharts for analytics, React Hook Form for forms
- Leaflet + react-leaflet for interactive maps (CartoDB Positron tiles) — used in guide preview (onboarding + property detail)
- Leaflet CSS imported in `apps/host-web/src/index.css`
- `HomePreview` in `GuideReviewStep.tsx`: scaled-down tile-grid matching guest-web `HomeTab` — 4 pastel category cards (Arrivals, Amenities, Local Guide, Support) in 2-column grid, time-based greeting header, `#F8FAFC` background
- `MissingSidebar` in `GuideReviewStep.tsx`: completeness checklist (7 items) with live preview updates via `onUpdateModuleData` → `buildPreviewGuide()` → phone preview re-render. Highlight system: sidebar click → Info tab auto-navigate → section auto-open → blue glow pulse CSS animation (`highlight-pulse` keyframe in `index.css`)
- Calls backend API at `localhost:8000`

```
apps/host-web/src/
├── api/              # API client + mock/real services
│   ├── index.ts      # Toggle: VITE_USE_REAL_AI=true → realAIService
│   ├── mock/         # Mock services (no backend needed)
│   └── real/
│       └── aiService.ts  # Real AI service — calls /v1/ai/generate-guide
├── pages/            # Route components (feature folders)
│   ├── auth/         # Login, OAuth callback
│   ├── dashboard/    # Main dashboard
│   ├── properties/   # Properties list + detail
│   ├── onboarding/   # New property wizard
│   ├── escalations/  # Escalations
│   └── analytics/    # Analytics
├── components/       # Reusable UI (buttons, inputs, layout)
├── hooks/            # Custom React hooks
├── stores/           # Zustand stores
├── types/            # TypeScript types
├── templates/        # Guide template registry
└── utils/
    └── icons.tsx     # SVG icon system (Heroicons-style, 24x24, stroke 1.5)
```

## 3. Guest Guide (Vite + React) — Port 3001

**Location:** `apps/guest-web/`

- Vite 5 + React 18 + TypeScript + TailwindCSS
- Template-based theming via dynamic CSS variables
- Access code authentication (no app download needed)
- Mobile-first responsive design
- `HomeTab` component: tile-grid layout with 4 pastel category cards (Arrivals purple, Amenities green, Local Guide yellow, Support blue) in a 2-column CSS grid (gap 20px, padding 24px), time-based greeting header + property name, `#F8FAFC` background, cards navigate to respective tabs (info, map, ai)
- Leaflet + react-leaflet for all maps (CartoDB Positron tiles) — Map tab, GettingThereSheet, PlaceDetailSheet
- Leaflet CSS imported in `apps/guest-web/src/index.css`
- Real recommendation data from Overpass API via `recommendationsService.ts`
- Google Places API enrichment for ratings, reviews, descriptions via `googlePlaces.ts`
- Info tab detail views: custom JSX box layouts per section (key info boxes with section colors, content boxes with `#F5F5F7`, WiFi credential-card, emergency red tint, strict rules amber tint) — replaced markdown prose generators and `RichText` component usage

```
apps/guest-web/src/
├── api/              # API client
├── pages/            # Guide pages (home, chat, explore)
├── components/       # Guest-specific components
├── hooks/            # useGuide, useChat
├── services/         # Real + mock services
├── templates/        # Template registry
└── utils/
    └── icons.tsx     # SVG icon system (Heroicons-style, 24x24, stroke 1.5)
```

---

## Key Design Decisions

**Why separate apps?** Host and guest are completely different UIs. Guest app is ultra-lightweight (no dashboard overhead). Each can evolve independently.

**Why Leaflet + CartoDB Positron?** All maps across the platform use `react-leaflet` with CartoDB Positron light tiles (`https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`). This replaced the old OpenStreetMap iframe embeds. Benefits: interactive zoom/pan, custom markers (pulsing dots, emoji circles), consistent clean aesthetic across guest-web (Map tab, GettingThereSheet, PlaceDetailSheet) and host-web (onboarding MapPreview, property detail GuideMapPreview). No API key required for CartoDB Positron tiles.

**Why PostgreSQL?** Production-grade with async driver (asyncpg), full-text search, JSON support, Alembic migrations.

**Digital guide storage:** Complete guide JSON in `properties.digital_guide` (JSONB column). Generated during onboarding, served to guests via `GET /v1/guest/guide/{access_code}`.

**Onboarding data flow (Guide Review — Step 4):** `MissingSidebar` input → `onUpdateModuleData(moduleId, field, value)` callback → `OnboardingPage` state update → `buildPreviewGuide(state)` re-maps modules to `DigitalGuide` → phone preview re-renders. Module-to-guide mappings: hostPhone from `useful-numbers`, parking from `arrival-info`, house rules from `practical-info`, digicode from `check-in instructions`. The highlight system uses `highlightedSection` state to coordinate sidebar clicks with Info tab detail view navigation and CSS pulse animations.

**SVG Icons:** Both host-web and guest-web use identical SVG icon utilities (`utils/icons.tsx`) with Heroicons-style paths (viewBox 0 0 24 24, stroke-based, strokeWidth 1.5). Exports: `SvgIcon` React component, `svgIconHtml` for raw SVG strings (Leaflet markers), `categoryIconName` record (category → icon), and `StarRating` helper. Replaced ~90 emojis across the platform for consistency and accessibility.

---

## Property Import: Two Paths

### 1. Airbnb URL Import (Primary)
- Paste an Airbnb URL → get property data in ~20 seconds
- Uses curl_cffi with Chrome 120 TLS fingerprinting
- Extracts from embedded JSON (`#data-deferred-state-0` → `niobeClientData`)
- Returns: name, description, photos (up to 20), amenities, GPS, house rules, check-in/out
- Endpoint: `POST /v1/properties/import-airbnb` (no auth — used during onboarding)
- Runs in thread pool (`asyncio.to_thread`) to avoid blocking

### 2. Hospitable Connect (Secondary)
- Uses Hospitable Connect — a bridge giving access to Airbnb's official API
- Host does NOT need a Hospitable account, just connects their Airbnb
- OAuth 2.0 Authorization Code flow
- **Redirect chain:** Hospitable → `localhost:3000/auth/hospitable/callback` (Next.js) → `localhost:5173/auth/hospitable/callback` (host-web) → OAuthCallbackPage processes code
- Frontend stores `hospitable_flow=property-import` in sessionStorage before redirect
- Backend exchanges code for tokens, stores encrypted, syncs properties
- Used for ongoing property sync, reservation tracking, guest messaging

---

## Mock vs Real Services

- Frontend uses mock services in development via `VITE_USE_MOCK=true`
- Mock services in `api/mock/` with simulated delays
- Service registry in `api/index.ts` exports the active implementation
- Hospitable login has a mock fallback when backend is unavailable

### AI Guide Generation toggle

| Mode | How | What happens |
|------|-----|-------------|
| Mock (default) | `VITE_USE_REAL_AI` not set or `false` | `mockAIService` runs in-browser, no backend needed |
| Real | `VITE_USE_REAL_AI=true` + `ANTHROPIC_API_KEY` in server env | `realAIService` calls `POST /v1/ai/generate-guide` → backend → Claude |

Backend Anthropic client also auto-selects: mock client if no API key, real client if key is present.
