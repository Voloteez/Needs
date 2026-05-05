# NEEDS Reference Index

> Quick lookup for Claude to find code without re-parsing. Each category links to specific files/functions.

## How This Works

1. **Claude reads this first** - Saves tokens by knowing where things are
2. **Categories are specific** - Not just "frontend/backend" but actual functional areas
3. **File:line references** - Direct pointers to implementations
4. **Updated on commits** - Keeps this current with the codebase

---

## Categories

### AUTH - Authentication & Authorization
| What | Location | Notes |
|------|----------|-------|
| Google OAuth callback | `apps/server/routes/auth.py` | Handles OAuth redirect from Google |
| JWT token creation | `apps/server/core/security.py` | Token generation/validation |
| Auth dependencies | `apps/server/deps.py` | `get_current_user()` dependency |
| **Password hash migration** | `apps/server/alembic/versions/20260215_add_password_hash_to_hosts.py` | Email/password auth |
| Frontend auth store | `apps/host-web/src/stores/authStore.ts` | Zustand store for auth state |
| Protected routes | `apps/host-web/src/App.tsx` | Route guards |

### DATABASE - Schema & Data Storage
| What | Location | Notes |
|------|----------|-------|
| All ORM models | `apps/server/models/` | SQLAlchemy models |
| Database session | `apps/server/core/database.py` | Session factory, engine |
| Migrations | `apps/server/alembic/versions/` | Alembic migration files |
| Schema definitions | `docs/prompt-engine/03-domain-model (1).md` | Canonical schema spec |

### DATA-FLOW - How Data Moves Through System
| What | Location | Notes |
|------|----------|-------|
| API client (host-web) | `apps/host-web/src/api/` | Frontend → Backend calls |
| API client (guest-web) | `apps/guest-web/src/api/` | Guest app → Backend calls |
| Property import flow | `apps/server/routes/properties.py` | Airbnb URL → scrape → DB |
| Knowledge ingestion | `apps/server/services/knowledge.py` | Host answers → embeddings → search |
| Draft persistence | `apps/host-web/src/pages/onboarding/OnboardingPage.tsx:19-61` | localStorage auto-save |

### API-CLIENTS - Real Backend Integration (Host-Web)
| What | Location | Notes |
|------|----------|-------|
| **HTTP client** | `apps/host-web/src/api/client.ts` | Centralized fetch with error handling |
| **Properties API** | `apps/host-web/src/api/properties.ts` | CRUD, activate, sync |
| **Analytics API** | `apps/host-web/src/api/analytics.ts` | Overview, charts, per-property |
| **Conversations API** | `apps/host-web/src/api/conversations.ts` | List, messages, send, resolve |
| **Escalations API** | `apps/host-web/src/api/escalations.ts` | List, resolve, dismiss |
| **Guides API** | `apps/host-web/src/api/guides.ts` | Get, update, generate, publish |
| **Digital Guides API** | `apps/host-web/src/api/digitalGuides.ts` | Digital guide CRUD |
| **Settings API** | `apps/host-web/src/api/settings.ts` | Get, update, password change |
| Service index | `apps/host-web/src/api/index.ts` | Mock/real toggle via `VITE_USE_MOCKS` |

### API-CLIENTS - Real Backend Integration (Guest-Web)
| What | Location | Notes |
|------|----------|-------|
| **HTTP client** | `apps/guest-web/src/api/client.ts` | Guest API client |
| **Chat API** | `apps/guest-web/src/api/chat.ts` | Send message, get history |
| **Guide API** | `apps/guest-web/src/api/guide.ts` | Get guide, property info |
| **Recommendations API** | `apps/guest-web/src/api/recommendations.ts` | Nearby places |
| **Analytics API** | `apps/guest-web/src/api/analytics.ts` | Event tracking |

### AI-PIPELINE - AI Generation & Search
| What | Location | Notes |
|------|----------|-------|
| Gemini client | `apps/server/integrations/gemini/` | Google Gemini API wrapper |
| Knowledge search | `apps/server/services/knowledge.py` | Two-tier search (semantic + keyword) |
| Guide generation | `apps/server/services/guide_generator.py` | AI-powered guide creation |
| Prompt templates | `docs/prompt-engine/09-prompt-templates.md` | All AI prompts |
| Chat endpoint | `apps/server/routes/chat.py` | Guest chat with AI |

### SHARED-PACKAGE - Single Source of Truth
| What | Location | Notes |
|------|----------|-------|
| **Package root** | `packages/shared/src/` | All shared code |
| **UI components** | `packages/shared/src/components/ui/` | 13 components (button, card, etc.) |
| **Utilities** | `packages/shared/src/lib/utils.ts` | cn(), formatDate(), formatCurrency() |
| **TypeScript config** | `packages/shared/tsconfig.json` | Shared tsconfig |
| **Path mapping (host)** | `apps/host-web/tsconfig.json` | @needs/shared paths |
| **Path mapping (guest)** | `apps/guest-web/tsconfig.json` | @needs/shared paths |
| **Vite alias (host)** | `apps/host-web/vite.config.ts` | @needs/shared alias |
| **Vite alias (guest)** | `apps/guest-web/vite.config.ts` | @needs/shared alias |

**Import pattern**: Apps re-export from shared. Existing `@/components/ui/*` imports work unchanged.

### API-CONTRACTS - Request/Response Shapes
| What | Location | Notes |
|------|----------|-------|
| All Pydantic schemas | `apps/server/schemas/` | Request/response types |
| Contract spec | `docs/prompt-engine/04-architecture (2).md` | Canonical API contracts |
| Shared TS types | `packages/shared/src/` | Types shared across frontends |
| Guide types (host) | `apps/host-web/src/types/guide.ts` | DigitalGuide, GuideModule |
| Guide types (guest) | `apps/guest-web/src/types/guide.ts` | Guest-side guide types |

### INTEGRATIONS - External Services
| What | Location | Notes |
|------|----------|-------|
| Hospitable OAuth | `apps/server/integrations/hospitable/` | PMS integration |
| Airbnb scraper | `apps/server/integrations/airbnb_scraper.py` | Property import |
| Foursquare places | `apps/server/integrations/foursquare/` | Local recommendations |
| **Overpass API (host)** | `apps/host-web/src/api/nearbyPlaces.ts` | OSM nearby places |
| **Overpass API (guest)** | `apps/guest-web/src/services/nearbyPlaces.ts` | OSM nearby places |
| **Google Places (host)** | `apps/host-web/src/api/googlePlaces.ts` | Rating enrichment (optional) |
| **Google Places (guest)** | `apps/guest-web/src/services/googlePlaces.ts` | Rating enrichment (optional) |
| Geocoding (host) | `apps/host-web/src/api/geocoding.ts` | Nominatim address→coords |
| Geocoding (guest) | `apps/guest-web/src/services/geocoding.ts` | Nominatim address→coords |

### HOST-CONSOLE - Host-Facing Features
| What | Location | Notes |
|------|----------|-------|
| Dashboard page | `apps/host-web/src/pages/dashboard/DashboardPage.tsx` | Main dashboard |
| Properties page | `apps/host-web/src/pages/properties/` | Property management |
| **Onboarding wizard** | `apps/host-web/src/pages/onboarding/OnboardingPage.tsx` | Multi-step setup flow |
| **Add property step** | `apps/host-web/src/pages/onboarding/steps/AddPropertyWithAI.tsx` | Property input + AI |
| **Guide review step** | `apps/host-web/src/pages/onboarding/steps/GuideReviewStep.tsx` | Preview/edit guide |
| **Module templates** | `apps/host-web/src/pages/onboarding/constants.ts` | Default content for 11 modules |
| Settings page | `apps/host-web/src/pages/settings/SettingsPage.tsx` | Account settings |
| Guide editor | `apps/host-web/src/pages/properties/guide/HostGuidePage.tsx` | Digital guide builder |

### GUEST-EXPERIENCE - Guest-Facing Features
| What | Location | Notes |
|------|----------|-------|
| Chat assistant | `apps/guest-web/src/pages/chat/GuestChatPage.tsx` | AI chat interface |
| **Digital guide** | `apps/guest-web/src/pages/guide/GuestGuidePage.tsx` | Interactive guide with tabs |
| Map/explore | `apps/guest-web/src/pages/recommendations/GuestRecommendationsPage.tsx` | Local area map |
| Recommendations hook | `apps/guest-web/src/hooks/useRecommendations.ts` | Nearby places data |

### UI-COMPONENTS - Reusable Components
| What | Location | Notes |
|------|----------|-------|
| **Shared UI (source)** | `packages/shared/src/components/ui/` | Single source of truth |
| **Shared utils** | `packages/shared/src/lib/utils.ts` | cn(), formatDate(), formatCurrency() |
| Base UI (re-exports) | `apps/host-web/src/components/ui/` | Re-exports from shared |
| Base UI (re-exports) | `apps/guest-web/src/components/ui/` | Re-exports from shared |
| Layout components | `apps/host-web/src/components/layout/` | Sidebar, Header, etc. |
| Dashboard widgets | `apps/host-web/src/components/dashboard/` | Stats cards, charts |
| AI components | `apps/host-web/src/components/ai/` | GeneratedSectionItem, SectionBadge |
| **Dashboard extracted** | `apps/host-web/src/components/dashboard/` | EscalationBanner, PropertySlideshow, etc. |
| **Knowledge constants** | `apps/host-web/src/constants/knowledge.ts` | Category labels/colors |

### ICONS - SVG Icon System
| What | Location | Notes |
|------|----------|-------|
| **Icon definitions (host)** | `apps/host-web/src/utils/icons.tsx:7-83` | SVG path data for 20+ icons |
| **Icon component** | `apps/host-web/src/utils/icons.tsx:100-123` | `<SvgIcon name="wifi" />` |
| **Icon HTML (Leaflet)** | `apps/host-web/src/utils/icons.tsx:128-135` | `svgIconHtml()` for markers |
| **Star rating** | `apps/host-web/src/utils/icons.tsx:147-162` | `<StarRating rating={4.5} />` |
| **Icons (guest copy)** | `apps/guest-web/src/utils/icons.tsx` | Identical file |

**Available icon names**:
- Map: `restaurant`, `cafe`, `grocery`, `attraction`, `transport`, `pharmacy`, `entertainment`, `studio`
- UI: `star`, `house`, `key`, `wifi`, `shield`, `phone`, `mapPin`, `clipboard`, `exit`
- Emergency: `hospital`, `medicalCross`, `shieldBadge`, `heartPulse`, `paw`

### BACKEND-ROUTES - FastAPI Endpoints
| What | Location | Notes |
|------|----------|-------|
| Auth routes | `apps/server/routes/auth.py` | Login, OAuth, register |
| Property routes | `apps/server/routes/properties.py` | Property CRUD |
| Knowledge routes | `apps/server/routes/knowledge.py` | Knowledge management |
| Chat routes | `apps/server/routes/chat.py` | Guest chat |
| **Dashboard route** | `apps/server/routes/dashboard.py` | Aggregated dashboard data |
| **Guides route** | `apps/server/routes/guides.py` | Guide management |
| Guest routes | `apps/server/routes/guest.py` | Guest-facing endpoints |
| Escalation routes | `apps/server/routes/escalations.py` | Escalation handling |
| Conversations | `apps/server/routes/conversations.py` | Conversation management |

### BACKGROUND-JOBS - Async Processing
| What | Location | Notes |
|------|----------|-------|
| Job definitions | `apps/server/jobs/` | Background task handlers |
| WebSocket events | `apps/server/jobs/websocket.py` | Real-time updates |

### LOCAL-STORAGE - Client-Side Persistence
| What | Key | Location |
|------|-----|----------|
| Onboarding draft | `needs-onboarding-draft` | `OnboardingPage.tsx:20` |
| Session marker | `needs-onboarding-session` | `OnboardingPage.tsx:21` |
| Google Places cache | `needs-google-places-cache` | `googlePlaces.ts:12` |

---

## Quick Answers

### "Where does X connect to the database?"
All database access goes through `apps/server/core/database.py` → SQLAlchemy session → models in `apps/server/models/`

### "Where is data stored after import?"
`apps/server/routes/properties.py` → `apps/server/services/property_service.py` → `apps/server/models/property.py` → PostgreSQL

### "How does the AI get context for answers?"
1. Guest asks question → `apps/server/routes/chat.py`
2. Knowledge search → `apps/server/services/knowledge.py` (semantic + keyword)
3. Context + question → `apps/server/integrations/gemini/` → response

### "Where do host answers go?"
1. Host fills questionnaire → `apps/host-web/src/pages/onboarding/`
2. POST to → `apps/server/routes/knowledge.py`
3. Stored in → `knowledge_items` table via `apps/server/models/knowledge.py`
4. Embedded → `apps/server/services/knowledge.py` (vector embeddings)

### "How do nearby places work?"
1. Get property coordinates → `apps/host-web/src/api/geocoding.ts` (Nominatim)
2. Query OSM → `apps/host-web/src/api/nearbyPlaces.ts:94-142` (Overpass API)
3. Optional enrichment → `apps/host-web/src/api/googlePlaces.ts` (ratings)
4. Display → `GuestGuidePage.tsx` Map tab

### "How does onboarding draft persistence work?"
1. User fills form → `OnboardingPage.tsx:36-40` auto-saves to localStorage
2. User leaves → draft persists in `needs-onboarding-draft`
3. User returns → `OnboardingPage.tsx:48-53` detects draft, shows resume banner
4. User clicks resume → state restored from draft

### "Where are the SVG icons defined?"
`apps/host-web/src/utils/icons.tsx:7-83` contains all icon path data. Usage:
```tsx
import { SvgIcon } from '@/utils/icons'
<SvgIcon name="wifi" size={24} color="#4F46E5" />
```

### "How does rich text formatting work?"
`apps/host-web/src/components/ui/rich-text.tsx` parses `**bold**` and `*italic*` in text:
```tsx
import { RichText } from '@/components/ui/rich-text'
<RichText>Welcome to **your guide**!</RichText>
```

### "How do I switch from mocks to real API?"
1. Set `VITE_USE_MOCKS=false` in `.env`
2. Real API clients are ready in `apps/host-web/src/api/*.ts`
3. Update `apps/host-web/src/api/index.ts` to import real services instead of mocks
4. Ensure backend is running on port 8000

### "Where are the real API client files?"
**Host-web**: `apps/host-web/src/api/` - client.ts, properties.ts, analytics.ts, conversations.ts, escalations.ts, guides.ts, digitalGuides.ts, settings.ts

**Guest-web**: `apps/guest-web/src/api/` - client.ts, chat.ts, guide.ts, recommendations.ts, analytics.ts

---

## Last Updated
- **Date**: 2026-02-27
- **Last Commit**: TBD - Shared package refactoring (Phase 1 & 2)
- **Detailed changelog**: `docs/changelog/2026-02-27_shared-package-refactoring.md`
