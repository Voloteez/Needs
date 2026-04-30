# 2026-02-20: Interactive Info Tab & Map

**Commit**: `5bef2d2`
**Author**: Gaspard Moulinier
**Files Changed**: 29 (+4941/-787 lines)

---

## Summary

Major guest-web enhancement adding interactive Info tab with clickable detail views, onboarding draft persistence, rich module templates, and a functional Map tab using Overpass API for nearby places.

---

## Guest-Web Changes

### 1. Guest Guide Page Overhaul
**Location**: `apps/guest-web/src/pages/guide/GuestGuidePage.tsx` (+1745 lines)

Major rewrite of the guest guide experience:
- Info tab cards now clickable with detail views per section
- Sections: arrival, WiFi, rules, contacts, etc.
- Each section expands to show full content

### 2. Map Tab with Overpass API
**Location**: `apps/guest-web/src/services/nearbyPlaces.ts` (new file, 230 lines)

```typescript
// Fetches nearby places from OpenStreetMap via Overpass API
// Categories: restaurants, cafes, supermarkets, pharmacies, etc.
```

**Location**: `apps/guest-web/src/services/geocoding.ts` (new file, 31 lines)

```typescript
// Nominatim geocoding for address → coordinates
```

### 3. Recommendations Hook Update
**Location**: `apps/guest-web/src/hooks/useRecommendations.ts:15+`

Updated to work with new nearby places service.

### 4. Mock Services Update
**Location**: `apps/guest-web/src/services/mock/guideService.ts`
**Location**: `apps/guest-web/src/services/mock/recommendationsService.ts`

Enhanced mock data for development without backend.

---

## Host-Web Changes

### 1. Guide Review Step Expansion
**Location**: `apps/host-web/src/pages/onboarding/steps/GuideReviewStep.tsx` (+1226 lines)

- Clickable preview cards for each guide section
- Detail view modal for each section
- Real-time editing capability

### 2. Onboarding Draft Persistence
**Location**: `apps/host-web/src/pages/onboarding/OnboardingPage.tsx:78+`

```typescript
// Auto-save to localStorage on changes
// Resume banner on return
// Key: 'needs_onboarding_draft'
```

### 3. Rich Default Templates
**Location**: `apps/host-web/src/pages/onboarding/constants.ts` (+347 lines)

Added default content for all 11 guide modules:
- Arrival instructions
- WiFi details
- House rules
- Emergency contacts
- Check-out instructions
- Local recommendations
- Transportation
- Kitchen appliances
- Entertainment
- Outdoor areas
- Special features

### 4. Address Field in Property Step
**Location**: `apps/host-web/src/pages/onboarding/steps/AddPropertyStep.tsx:164+`

New address input field for geocoding.

### 5. Geocoding Service
**Location**: `apps/host-web/src/api/geocoding.ts` (new file, 48 lines)

```typescript
// Nominatim geocoding for property address
// Returns lat/lng for map centering
```

### 6. Airbnb Import Dialog Update
**Location**: `apps/host-web/src/components/property/AirbnbImportDialog.tsx`

Minor UI improvements.

### 7. Host Guide Page Enhancement
**Location**: `apps/host-web/src/pages/properties/guide/HostGuidePage.tsx` (+278 lines)

Enhanced guide editing capabilities.

---

## Marketing Changes

**Location**: `apps/marketing/src/app/page.tsx`

Minor landing page updates.

---

## Research/Documentation Updates

Updated research vault files:
- `research/design/Guide UX.md` (+334 lines) - UX documentation
- `research/product/Onboarding.md` - Updated flow
- `research/product/Roadmap.md` - Progress update
- `research/tech/AI Guide Pipeline.md` (+492 lines) - Technical docs
- `research/tech/AI Guide Visual Prompts.md` (new file, 263 lines)
- `research/tech/Architecture.md` - Architecture notes

---

## Data Flow Changes

### Map Feature Flow
```
User opens Map tab
    ↓
GuestGuidePage loads property address
    ↓
geocoding.ts: address → Nominatim API → lat/lng
    ↓
nearbyPlaces.ts: lat/lng → Overpass API → places[]
    ↓
Map renders with markers
```

### Draft Persistence Flow
```
User edits onboarding form
    ↓
OnboardingPage: onChange → localStorage.setItem('needs_onboarding_draft', JSON.stringify(data))
    ↓
User returns later
    ↓
OnboardingPage: useEffect → localStorage.getItem() → setState()
    ↓
Resume banner shown
```

---

## New Files Summary

| File | Purpose |
|------|---------|
| `apps/guest-web/src/services/nearbyPlaces.ts` | Overpass API client for nearby places |
| `apps/guest-web/src/services/geocoding.ts` | Nominatim geocoding for guest-web |
| `apps/host-web/src/api/geocoding.ts` | Nominatim geocoding for host-web |
| `research/tech/AI Guide Visual Prompts.md` | Visual prompt documentation |

---

## Testing Notes

```bash
# Test Map feature
cd apps/guest-web && pnpm dev
# Navigate to /guide/{property-id} → Map tab

# Test draft persistence
cd apps/host-web && pnpm dev
# Start onboarding, fill some fields, close browser
# Return → should see resume banner
```

---

## Related

- Previous commit: `0c834e3` (contract wiring)
- Spec: `research/design/Guide UX.md`
