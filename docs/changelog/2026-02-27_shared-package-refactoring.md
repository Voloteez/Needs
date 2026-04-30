# 2026-02-27: Shared Package Refactoring

**Commit**: TBD (pre-commit documentation)
**Phase**: Completed Phase 1 & 2 of REFACTORING_PLAN.md

---

## Summary

Wired up the `packages/shared` package as the single source of truth for UI components and utilities. Both `host-web` and `guest-web` now consume shared code from one location.

---

## What Changed

### Phase 1: Quick Wins

1. **Created shared constants** - `apps/host-web/src/constants/knowledge.ts`
   - Centralized `KNOWLEDGE_CATEGORIES` with labels and colors
   - Single source for category styling across components

2. **Extracted property sync to service** - `apps/server/services/property.py`
   - Moved duplicate sync logic from `routes/properties.py`
   - New method: `sync_properties_from_hospitable()`

3. **Standardized auth dependency**
   - All routes now use `deps.get_current_host`
   - Removed duplicate auth function from `routes/auth.py`

### Phase 2: Wire Up packages/shared

1. **Updated `packages/shared/package.json`**
   - Added React, Radix UI, clsx, tailwind-merge dependencies
   - Added peerDependencies for React 18

2. **Updated tsconfig.json in both apps**
   ```json
   "paths": {
     "@needs/shared": ["../../packages/shared/src"],
     "@needs/shared/*": ["../../packages/shared/src/*"]
   }
   ```

3. **Updated vite.config.ts in both apps**
   ```typescript
   resolve: {
     alias: {
       '@needs/shared': path.resolve(__dirname, '../../packages/shared/src'),
     }
   }
   ```

4. **Moved UI components to shared**
   - 13 components moved to `packages/shared/src/components/ui/`
   - Components: avatar, badge, button, card, dialog, input, label, rich-text, select, separator, skeleton, switch, textarea

5. **Moved utilities to shared**
   - `lib/utils.ts` moved to `packages/shared/src/lib/utils.ts`
   - Contains `cn()`, `formatDate()`, `formatCurrency()`

6. **Re-export pattern implemented**
   - App UI components now re-export from shared:
   ```typescript
   // apps/host-web/src/components/ui/button.tsx
   export { Button } from '@needs/shared/components/ui/button'
   ```
   - Existing imports (`@/components/ui/*`) continue to work

### Phase 3 Started: Component Extraction

New dashboard components extracted:
- `apps/host-web/src/components/dashboard/EscalationBanner.tsx`
- `apps/host-web/src/components/dashboard/PropertySlideshow.tsx`
- `apps/host-web/src/components/dashboard/GuideListCard.tsx`
- `apps/host-web/src/components/dashboard/DashboardEmptyState.tsx`
- `apps/host-web/src/components/dashboard/SectionIcon.tsx`

---

## Files Changed

### packages/shared (New Structure)
```
packages/shared/src/
├── index.ts
├── lib/
│   └── utils.ts          # cn(), formatDate(), formatCurrency()
├── components/
│   └── ui/
│       ├── avatar.tsx
│       ├── badge.tsx
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── rich-text.tsx
│       ├── select.tsx
│       ├── separator.tsx
│       ├── skeleton.tsx
│       ├── switch.tsx
│       └── textarea.tsx
```

### Config Files Modified
- `apps/host-web/tsconfig.json` - Added @needs/shared paths
- `apps/guest-web/tsconfig.json` - Added @needs/shared paths
- `apps/host-web/vite.config.ts` - Added @needs/shared alias
- `apps/guest-web/vite.config.ts` - Added @needs/shared alias
- `packages/shared/package.json` - Added dependencies
- `packages/shared/tsconfig.json` - Updated for React components

### Backend Files Modified
- `apps/server/services/property.py` - New sync method
- `apps/server/routes/properties.py` - Uses service method
- `apps/server/routes/auth.py` - Standardized auth
- `apps/server/deps.py` - Auth dependency source of truth

### New Documentation
- `docs/REFACTORING_PLAN.md` - Full refactoring roadmap
- `docs/DATA_FLOW_GUIDE.md` - Data flow documentation
- `docs/FRONTEND_API_SCHEMA.md` - API contract documentation

---

## Breaking Changes

None. The re-export pattern ensures all existing imports continue to work.

---

## Architecture Impact

**Before:**
```
host-web/components/ui/button.tsx  ← full component code
guest-web/components/ui/button.tsx ← duplicate component code
```

**After:**
```
packages/shared/components/ui/button.tsx  ← source of truth
host-web/components/ui/button.tsx         ← re-export
guest-web/components/ui/button.tsx        ← re-export
```

Benefits:
- Fix bug once, applies everywhere
- No code drift between apps
- Consistent UI guaranteed

---

## Testing

- Both apps verified working with shared package
- No import errors
- UI renders correctly
