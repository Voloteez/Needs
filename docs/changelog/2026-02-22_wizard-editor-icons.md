# 2026-02-22: Multi-Step Wizard, Dark Editor, SVG Icons

**Commit**: `8a22ba8` (merge of `0c029ac`)
**Branches Merged**: `feature/onboarding-wizard-editor-panel` (includes `feature/interactive-info-tab-and-templates`)
**Files Changed**: 44 (+3718/-2296 lines)

---

## Summary

Major UI/UX overhaul introducing:
1. Multi-step onboarding wizard with dark editor panel
2. Clean SVG icon system replacing all emojis
3. Apple-style "Deep Squircle" design for Info tab cards
4. Prose paragraphs instead of bullet lists
5. Draft persistence for onboarding
6. Google Places enrichment for nearby locations
7. Overpass API integration for real-time place data

---

## New Systems Introduced

### 1. SVG Icon System

**Files**:
- `apps/host-web/src/utils/icons.tsx` (162 lines)
- `apps/guest-web/src/utils/icons.tsx` (162 lines - identical)

**Purpose**: Replaces all emojis with clean Heroicons-style SVG line art.

**How it works**:
```typescript
// icons.tsx:7-83 - Path definitions for each icon
const PATHS: Record<string, { d: string[]; filled?: boolean }> = {
  restaurant: { d: ['M3 2v7c0 1.1...'] },
  cafe: { d: ['M17 8h1a4 4 0...'] },
  // ... 20+ icons
}

// icons.tsx:100-123 - React component
export function SvgIcon({ name, size = 20, color = 'currentColor' }) {
  const icon = PATHS[name]
  return <svg>{icon.d.map(path => <path d={path} />)}</svg>
}

// icons.tsx:128-135 - HTML string for Leaflet markers
export function svgIconHtml(name: string, size: number, color: string): string
```

**Available icons**:
- Map: `restaurant`, `cafe`, `grocery`, `attraction`, `transport`, `pharmacy`, `entertainment`, `studio`
- UI: `star`, `house`, `key`, `wifi`, `shield`, `phone`, `mapPin`, `clipboard`, `exit`
- Emergency: `hospital`, `medicalCross`, `shieldBadge`, `heartPulse`, `paw`

**Usage**:
```tsx
import { SvgIcon, StarRating, categoryIconName } from '@/utils/icons'

<SvgIcon name="wifi" size={24} color="#4F46E5" />
<StarRating rating={4.5} reviewCount={128} />
```

---

### 2. Rich Text Component

**Files**:
- `apps/host-web/src/components/ui/rich-text.tsx` (101 lines)
- `apps/guest-web/src/components/ui/rich-text.tsx` (identical)

**Purpose**: Renders text with basic markdown formatting (bold, italic, paragraphs).

**How it works**:
```typescript
// rich-text.tsx:8-61
export function RichText({ children, boxed }: { children: string; boxed?: boolean }) {
  // Split by double newlines for paragraphs
  const paragraphs = children.split(/\n\n+/)

  // Parse **bold** and *italic*
  // If boxed=true, wrap each paragraph in a soft card
}
```

**Usage**:
```tsx
<RichText boxed>
  Welcome to **your guide**! Here's what you need to know.

  The WiFi password is *on the fridge*.
</RichText>
```

---

### 3. Nearby Places Service (Overpass API)

**Files**:
- `apps/host-web/src/api/nearbyPlaces.ts` (142 lines)
- `apps/guest-web/src/services/nearbyPlaces.ts` (similar)

**Purpose**: Fetches real nearby places from OpenStreetMap via Overpass API. Free, no API key needed.

**Data flow**:
```
User opens Map tab
    ↓
fetchNearbyPlaces(lat, lng, radius)
    ↓
POST to https://overpass-api.de/api/interpreter
    ↓
Query: [out:json]; node["amenity"="restaurant"](around:1500,lat,lng); ...
    ↓
Parse response → categorize → calculate distance → sort
    ↓
Return NearbyPlace[] (max 8 per category)
```

**Categories supported** (nearbyPlaces.ts:37-46):
```typescript
const CATEGORY_TAGS = [
  { category: 'restaurant',    tags: ['amenity=restaurant', 'amenity=fast_food'] },
  { category: 'cafe',          tags: ['amenity=cafe', 'shop=bakery'] },
  { category: 'entertainment', tags: ['amenity=bar', 'amenity=pub'] },
  { category: 'grocery',       tags: ['shop=supermarket', 'shop=convenience'] },
  { category: 'attraction',    tags: ['tourism=museum', 'leisure=park'] },
  { category: 'transport',     tags: ['railway=station'] },
  { category: 'pharmacy',      tags: ['amenity=pharmacy'] },
  { category: 'studio',        tags: ['leisure=fitness_centre'] },
]
```

**Distance calculation** (nearbyPlaces.ts:58-64):
Uses Haversine formula for accurate earth-surface distance.

---

### 4. Google Places Enrichment (Optional)

**File**: `apps/host-web/src/api/googlePlaces.ts` (168 lines)

**Purpose**: Enriches Overpass places with Google ratings, reviews, and descriptions.

**How it works**:
```typescript
// Requires VITE_GOOGLE_PLACES_API_KEY in .env
// If not set, gracefully returns null (no-op)

// Cache with 7-day TTL in localStorage
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000

// Enriches a place with Google data
async function enrichPlace(name: string, lat: number, lng: number): Promise<GooglePlaceData | null>
```

**Returns**:
```typescript
interface GooglePlaceData {
  rating: number
  userRatingCount: number
  editorialSummary: string
  priceLevel: number | null
  googleMapsUri: string
}
```

---

### 5. Onboarding Draft Persistence

**File**: `apps/host-web/src/pages/onboarding/OnboardingPage.tsx:19-61`

**Purpose**: Auto-saves onboarding progress to localStorage, shows resume banner on return.

**How it works**:
```typescript
const DRAFT_KEY = 'needs-onboarding-draft'
const SESSION_KEY = 'needs-onboarding-session'

// OnboardingPage.tsx:23-34
function loadDraft(): OnboardingState | null {
  const raw = localStorage.getItem(DRAFT_KEY)
  if (!raw) return null
  const parsed = JSON.parse(raw)
  if (!parsed.property?.name) return null  // Must have property name
  return parsed
}

// OnboardingPage.tsx:36-40
function saveDraft(state: OnboardingState) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(state))
}

// OnboardingPage.tsx:48-53
function isReturningWithDraft(): boolean {
  const hasDraft = !!loadDraft()
  const isActiveSession = !!sessionStorage.getItem(SESSION_KEY)
  return hasDraft && !isActiveSession  // True only if returning from previous visit
}
```

**User flow**:
```
User fills form → auto-save every change
    ↓
User closes browser
    ↓
User returns → sees "Resume where you left off?" banner
    ↓
Click "Resume" → form restored
Click "Start fresh" → draft cleared
```

---

## Major Component Changes

### GuideReviewStep.tsx (+1155 lines)

**Location**: `apps/host-web/src/pages/onboarding/steps/GuideReviewStep.tsx`

Major rewrite with:
- Clickable preview cards for each guide section
- Detail view modal for editing
- Apple-style "Deep Squircle v2" card design
- Prose paragraph formatting

### GuestGuidePage.tsx (rewritten ~1159 lines)

**Location**: `apps/guest-web/src/pages/guide/GuestGuidePage.tsx`

- Interactive Info tab with expandable sections
- SVG icons instead of emojis
- Map tab with real nearby places
- Improved typography (bigger fonts, better spacing)

### AddPropertyWithAI.tsx (rewritten ~624 lines)

**Location**: `apps/host-web/src/pages/onboarding/steps/AddPropertyWithAI.tsx`

- Multi-step wizard flow
- Dark editor panel styling
- Better property import handling

---

## Design Changes

### Typography
- Bigger base fonts
- Better line spacing
- Bolder headings (font-weight: 700)

### Card Design ("Deep Squircle v2")
- Large border-radius (20-24px)
- Soft shadows
- Muted-dusty color palette
- Apple Widget-inspired look

### Content Format
- **Before**: Bullet lists
- **After**: Flowing prose paragraphs

### Icons
- **Before**: Emojis (🏠 🔑 📶)
- **After**: Clean SVG line-art icons

---

## File Inventory

### New Files (7)
| File | Lines | Purpose |
|------|-------|---------|
| `apps/host-web/src/utils/icons.tsx` | 162 | SVG icon system |
| `apps/guest-web/src/utils/icons.tsx` | 162 | SVG icon system (copy) |
| `apps/host-web/src/components/ui/rich-text.tsx` | 101 | Markdown-lite text |
| `apps/guest-web/src/components/ui/rich-text.tsx` | 101 | Markdown-lite text (copy) |
| `apps/host-web/src/api/googlePlaces.ts` | 168 | Google Places enrichment |
| `apps/host-web/src/api/nearbyPlaces.ts` | 142 | Overpass API client |
| `apps/guest-web/src/services/googlePlaces.ts` | 177 | Google Places (guest) |

### Heavily Modified Files
| File | Change | Notes |
|------|--------|-------|
| `GuideReviewStep.tsx` | +1155 lines | Full rewrite with card UI |
| `GuestGuidePage.tsx` | ~1159 lines changed | Interactive Info tab |
| `AddPropertyWithAI.tsx` | ~624 lines changed | Multi-step wizard |
| `OnboardingPage.tsx` | +133 lines | Draft persistence |
| `constants.ts` | ~300 lines changed | Rich default templates |

---

## Breaking Changes

1. **Icon imports**: Any code using emoji strings needs to use `<SvgIcon name="...">` instead
2. **Guide content format**: Now expects prose text, not bullet lists
3. **Component props**: Some components have new required props for icon handling

---

## Environment Variables

**Optional** (graceful degradation if not set):
```
VITE_GOOGLE_PLACES_API_KEY=your_key_here
```

If set, nearby places will be enriched with Google ratings. If not set, Overpass data is used alone.

---

## Testing Notes

```bash
# Test SVG icons
cd apps/host-web && pnpm dev
# Open any page with icons → should see clean SVG line art

# Test draft persistence
# Start onboarding → fill some fields → close browser
# Return → should see "Resume" banner

# Test nearby places
cd apps/guest-web && pnpm dev
# Open /guide/{id} → Map tab → should load real places from OSM
```

---

## Related Documentation

- Research: `research/design/Guide UX.md` (+243 lines)
- Research: `research/tech/Architecture.md` (+20 lines)
- Research: `research/product/Onboarding.md` (+89 lines)
