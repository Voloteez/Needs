# NEEDS Changelog

> Code-level documentation of all commits. See individual files for detailed breakdowns.

## Quick Navigation

- [Current State](#current-state)
- [Recent Changes](#recent-changes)
- [Evolution Timeline](#evolution-timeline)
- [Breaking Changes](#breaking-changes)

---

## Current State (as of 2026-02-27)

**Commit**: TBD - Shared package refactoring (Phase 1 & 2 complete)

### What's Working
- Host console with dashboard, properties, onboarding
- Guest experience with AI chat, digital guide, map
- Backend API with all core routes
- Airbnb import + AI guide generation
- Two-tier knowledge search (semantic + keyword)
- Google OAuth authentication
- Multi-step onboarding wizard with dark editor panel
- SVG icon system (replaces emojis)
- Interactive Info tab with Apple-style cards
- Draft persistence for onboarding
- Nearby places via Overpass API
- Optional Google Places enrichment
- Rich text formatting component
- **NEW**: Shared package architecture (`packages/shared`)
- **NEW**: 13 UI components in single source of truth
- **NEW**: Centralized constants (knowledge categories)
- **NEW**: Extracted dashboard components

### In Progress
- Phase 3: OnboardingPage extraction
- Phase 4: Remove Zustand (migrate to TanStack Query)
- Production deployment setup

### Known Issues
See `docs/development_roadmap.md` for current bugs and tech debt.

---

## Recent Changes

### 2026-02-27: Shared Package Refactoring
**Commit**: TBD
**Details**: [2026-02-27_shared-package-refactoring.md](./2026-02-27_shared-package-refactoring.md)

Major codebase refactoring addressing maintainability:

Phase 1 (Quick Wins):
- Created `constants/knowledge.ts` with centralized category labels/colors
- Extracted property sync to `PropertyService.sync_from_hospitable()`
- Standardized auth dependency (all routes use `deps.get_current_host`)

Phase 2 (Wire packages/shared):
- Wired up `packages/shared` as single source of truth
- Moved 13 UI components to `packages/shared/src/components/ui/`
- Moved `lib/utils.ts` to shared package
- Updated tsconfig.json and vite.config.ts in both apps
- Implemented re-export pattern for backwards compatibility

Phase 3 Started:
- Extracted dashboard components (EscalationBanner, PropertySlideshow, etc.)

**New architecture**: One bug fix = one place. No code drift between apps.

---

### 2026-02-22: Real API Clients & Backend Routes
**Commit**: `c6242dd`
**Details**: [2026-02-22_real-api-clients.md](./2026-02-22_real-api-clients.md)

Added complete real API client layer ready for backend integration:

Host-web API clients:
- `client.ts` - Centralized HTTP client with error handling
- `properties.ts`, `analytics.ts`, `conversations.ts`, `escalations.ts`
- `guides.ts`, `digitalGuides.ts`, `settings.ts`

Guest-web API clients:
- `client.ts`, `chat.ts`, `guide.ts`, `recommendations.ts`, `analytics.ts`

Backend routes:
- `routes/dashboard.py` - Dashboard aggregation
- `routes/guides.py` - Guide management

Database:
- Migration for password_hash column (email auth)

**Switch from mocks**: Set `VITE_USE_MOCKS=false`

---

### 2026-02-22: Multi-Step Wizard, Dark Editor, SVG Icons
**Commit**: `8a22ba8` (merge of `0c029ac`)
**Details**: [2026-02-22_wizard-editor-icons.md](./2026-02-22_wizard-editor-icons.md)

Major UI/UX overhaul:
- Multi-step onboarding wizard with dark editor panel
- SVG icon system replacing all emojis (20+ icons)
- Apple-style "Deep Squircle" card design
- Prose paragraphs instead of bullet lists
- Draft persistence (auto-save to localStorage)
- Nearby places via Overpass API
- Optional Google Places enrichment

Files changed: 44 (+3718/-2296 lines)

Key new files:
- `apps/host-web/src/utils/icons.tsx` - SVG icon system
- `apps/host-web/src/components/ui/rich-text.tsx` - Markdown-lite renderer
- `apps/host-web/src/api/nearbyPlaces.ts` - Overpass API client
- `apps/host-web/src/api/googlePlaces.ts` - Google Places enrichment

---

### 2026-02-20: Interactive Info Tab & Map
**Commit**: `5bef2d2`
**Details**: [2026-02-20_info-tab-map.md](./2026-02-20_info-tab-map.md)

Added:
- Interactive Info tab in guest-web
- Draft persistence for guide editing
- Module templates for property guides
- Map tab using Overpass API for OSM data

Files changed:
- `apps/guest-web/src/components/InfoTabs.tsx` - New tab component
- `apps/guest-web/src/pages/MapPage.tsx` - Map implementation
- `apps/guest-web/src/api/overpassApi.ts` - Overpass API client

---

### 2026-02-18: Backend-Frontend Contract Wiring
**Commit**: `0c834e3`
**Details**: [2026-02-18_contract-wiring.md](./2026-02-18_contract-wiring.md)

Key changes:
- Synchronized frontend API calls with backend schemas
- Implemented two-tier knowledge search
- Fixed N+1 query issues in property loading

Files changed:
- `apps/server/services/knowledge.py` - Two-tier search
- `apps/server/routes/properties.py` - Query optimization
- `apps/host-web/src/api/*` - Contract alignment

---

### 2026-02-17: AI Generation Pipeline
**Commit**: `0e37810`
**Details**: [2026-02-17_ai-pipeline.md](./2026-02-17_ai-pipeline.md)

Key changes:
- AI generation pipeline for guides
- Dashboard UI fixes
- Settings page improvements
- Unified color palette across apps

Files changed:
- `apps/server/services/guide_generator.py` - Guide generation
- `apps/host-web/src/pages/dashboard/*` - UI fixes
- `apps/host-web/src/pages/settings/*` - Settings UI

---

### 2026-02-15: Major UI Revamp
**Commit**: `b5f085a`
**Details**: [2026-02-15_ui-revamp.md](./2026-02-15_ui-revamp.md)

Key changes:
- Global sidebar navigation
- Clean login page redesign
- Streamlined onboarding flow
- Removed mock property data

Files changed:
- `apps/host-web/src/components/layout/Sidebar.tsx` - Global sidebar
- `apps/host-web/src/pages/auth/LoginPage.tsx` - Login redesign
- `apps/host-web/src/components/onboarding/*` - Simplified flow

---

### 2026-02-14: Airbnb Scraper & Property Import
**Commit**: `4387bc2`
**Details**: [2026-02-14_airbnb-import.md](./2026-02-14_airbnb-import.md)

Key changes:
- Airbnb scraper added to FastAPI
- Property import flow wired up
- Hospitable integration clarified

Files changed:
- `apps/server/integrations/airbnb_scraper.py` - New scraper
- `apps/server/routes/properties.py` - Import endpoint
- `docs/integrations/hospitable.md` - Documentation update

---

### 2026-02-11: AI Guide Generation System
**Commit**: `4ed5ad1`
**Details**: [2026-02-11_ai-guide-system.md](./2026-02-11_ai-guide-system.md)

Key changes:
- Complete AI guide generation system
- Onboarding wizard integration
- Property import → AI processing pipeline

Files changed:
- `apps/server/services/guide_generator.py` - Guide generation
- `apps/host-web/src/components/onboarding/AIWizard.tsx` - Wizard UI
- `apps/server/routes/guides.py` - Guide API

---

### 2026-02-08: Full Platform Build
**Commit**: `280e2ab`
**Details**: [2026-02-08_platform-build.md](./2026-02-08_platform-build.md)

Major milestone:
- All backend APIs implemented
- Template system for guides
- Guide editor component
- Guest experience foundation

Files changed:
- `apps/server/routes/*` - All API routes
- `apps/host-web/src/components/guide/*` - Guide editor
- `apps/guest-web/src/*` - Guest app foundation

---

## Evolution Timeline

```
Jan 31 ─── Initial commit, basic backend skeleton
    │
Feb 01 ─── Marketing website, all 18 models, auth setup
    │
Feb 07 ─── Onboarding wizard, module system
    │
Feb 08 ─── Full platform (APIs, templates, guide editor)
    │
Feb 11 ─── AI guide generation system
    │
Feb 14 ─── Airbnb scraper, property import
    │
Feb 15 ─── Major UI revamp, streamlined onboarding
    │
Feb 17 ─── AI pipeline, unified styling
    │
Feb 18 ─── Backend-frontend contract sync
    │
Feb 20 ─── Info tabs, map, Overpass API
    │
Feb 22 ─── Multi-step wizard, SVG icons, draft persistence
    │
Feb 22 ─── Real API clients, backend routes, password auth
    │
Feb 27 ─── Shared package refactoring (Phase 1 & 2) ← CURRENT
```

---

## Breaking Changes

### 2026-02-18: API Contract Updates
- Property list response shape changed
- Knowledge search now returns `semantic_results` and `keyword_results`
- See `apps/server/schemas/knowledge.py` for new shapes

### 2026-02-15: Onboarding Flow Simplified
- Reduced from 5 steps to 3 steps
- Removed separate "property setup" step (merged into AI wizard)
- Frontend route structure changed

### 2026-02-08: Backend Route Restructure
- Routes moved from `routes/` to `routes/v1/` (then back)
- Some endpoint paths changed
- Check `apps/server/main.py` for current routing

---

## How to Add New Entries

When documenting a new commit:

1. Create file: `docs/changelog/YYYY-MM-DD_short-name.md`
2. Include:
   - Commit hash
   - What changed (code-level, not business-level)
   - Files modified with line references
   - Data flow changes
   - Breaking changes if any
3. Update this CHANGELOG.md with summary
4. Update `docs/reference/INDEX.md` if new patterns/locations added
