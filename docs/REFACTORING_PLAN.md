# NEEDS Codebase Refactoring Plan

> Created: 2026-02-27
> Purpose: Address maintainability issues identified in code review

---

## Executive Summary

The codebase has **solid foundations** but suffers from:
1. **~1,500 lines of duplicated code** between frontend apps
2. **Inconsistent patterns** (state management, API exports, type annotations)
3. **Bloated components** (730-line OnboardingPage, 534-line DashboardPage)
4. **Backend coupling** (routes import ORM models, duplicate auth logic)

This document provides a prioritized plan to address these issues.

---

## Understanding the Issues (Plain English)

### Issue 1: Two Frontend Apps, Same Code Copied Twice

**What's happening**: `host-web` (for property owners) and `guest-web` (for guests) share buttons, cards, icons, and utilities - but each app has its own copy.

**Why it's bad**:
- Fix a bug in Button? Do it twice.
- Add a new icon? Add it twice.
- They WILL drift apart over time.

**The fix**: Move shared code to `packages/shared` (which exists but isn't used).

---

### Issue 2: packages/shared Exists But Isn't Wired Up

**What's happening**: Someone created `packages/shared` with type definitions, but:
- Neither app imports from it
- Both apps have their own `types/` folders
- The shared types are orphaned

**Why this happened**: Probably ran out of time or forgot to finish the setup.

---

### Issue 3: Mixed State Management

**What's happening**: The frontend uses TWO different libraries for state:
- **Zustand** - Only used for auth (`authStore.ts`)
- **TanStack Query** - Used for everything else

**Why it's bad**: New developers won't know which to use. Redundant code.

**The fix**: Remove Zustand, use TanStack Query for everything.

---

### Issue 4: 730-Line OnboardingPage

**What's happening**: One file handles:
- Property input form
- AI content generation
- Guide preview
- Draft saving to localStorage
- Step navigation
- 14 different update functions

**Why it's bad**:
- Can't test pieces in isolation
- Hard to understand
- One bug can break everything
- Two developers can't work on it at once

---

### Issue 5: Backend Routes Know Too Much

**What's happening**: API route files import database models directly:

```python
# routes/properties.py
from models.property import Property  # Routes shouldn't know about DB models
```

**Why it's bad**: Routes should only know about HTTP request/response (Pydantic schemas). The service layer should handle database stuff.

---

### Issue 6: Duplicate Property Sync Logic

**What's happening**: In `routes/properties.py`, two functions have **65 identical lines**:
- `sync_properties_from_hospitable()`
- `connect_hospitable()`

Both do the same property sync loop, copy-pasted.

---

### Issue 7: Confusing Auth Dependencies

**What's happening**: There are TWO `get_current_host` functions:
- `deps.py:30-89` - Returns `Host` model
- `routes/auth.py:52-86` - Returns `HostResponse` schema

Routes import from `deps.py` but annotate with `HostResponse` type. This works but is confusing.

---

## Refactoring Priority Matrix

| Priority | Effort | Impact | Item |
|----------|--------|--------|------|
| P0 | Low | High | Create shared constants (categories, colors) |
| P0 | Medium | High | Extract property sync to service method |
| P1 | Medium | High | Wire up packages/shared |
| P1 | Medium | High | Move UI components to shared |
| P1 | Low | Medium | Standardize auth dependency |
| P2 | High | High | Split OnboardingPage |
| P2 | Medium | Medium | Split DashboardPage |
| P2 | Medium | Medium | Remove Zustand |
| P3 | High | Medium | Routes return schemas only |
| P3 | Low | Low | Standardize API export pattern |

---

## Phase 1: Quick Wins (Day 1) ✅ COMPLETED

**Completed: 2026-02-27**

### What Was Done:
- ✅ Task 1.1: Created `constants/knowledge.ts` with centralized category labels/colors
- ✅ Task 1.2: Extracted property sync logic to `PropertyService.sync_from_hospitable()`
- ✅ Task 1.3: Standardized auth dependency (all routes use `deps.get_current_host`)

---

### Task 1.1: Create Shared Constants File

**Location**: `apps/host-web/src/constants/knowledge.ts`

```typescript
// Centralized category labels and colors
export const KNOWLEDGE_CATEGORIES = {
  labels: {
    critical: 'Critical',
    amenity: 'Amenity',
    local: 'Local',
    house_rules: 'House Rules',  // Note: was inconsistent ("Rules" in one place)
    other: 'Other',
  },
  colors: {
    critical: 'bg-red-100 text-red-800 border-red-200',
    amenity: 'bg-blue-100 text-blue-800 border-blue-200',
    local: 'bg-green-100 text-green-800 border-green-200',
    house_rules: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    other: 'bg-gray-100 text-gray-800 border-gray-200',
  },
} as const

export type KnowledgeCategory = keyof typeof KNOWLEDGE_CATEGORIES.labels
```

**Then update**:
- `components/property/KnowledgeItemCard.tsx`
- `pages/properties/PropertyDetailPage.tsx`

---

### Task 1.2: Extract Property Sync to Service

**Current problem**: `routes/properties.py` has duplicate sync logic.

**Create**: `services/property.py` → `sync_properties_from_hospitable()` method

```python
# services/property.py
async def sync_properties_from_hospitable(
    self,
    host_id: UUID,
    hospitable_properties: list[HospitableProperty]
) -> tuple[list[Property], int, int]:
    """
    Sync properties from Hospitable API response.
    Returns: (properties, created_count, updated_count)
    """
    synced = []
    created_count = 0
    updated_count = 0

    for hp in hospitable_properties:
        # ... existing sync logic from routes/properties.py:228-292
        pass

    return synced, created_count, updated_count
```

**Then update both route handlers to use this method.**

---

### Task 1.3: Standardize Auth Dependency

**Problem**: Two `get_current_host` with different return types.

**Solution**:
1. Keep `deps.py` version (returns `Host` model)
2. Rename `routes/auth.py` version to `get_current_host_response` (returns `HostResponse`)
3. Update type annotations in routes to use correct type

---

## Phase 2: Wire Up packages/shared (Day 2-3) ✅ COMPLETED

**Completed: 2026-02-27**

### What Was Done:
- ✅ Updated `packages/shared/package.json` with React + Radix UI dependencies
- ✅ Updated `tsconfig.json` in both apps with `@needs/shared` path mapping
- ✅ Updated `vite.config.ts` in both apps with `@needs/shared` alias
- ✅ Moved all 13 UI components to `packages/shared/src/components/ui/`
- ✅ Moved `lib/utils.ts` to `packages/shared/src/lib/utils.ts`
- ✅ Updated app UI components to re-export from shared package
- ✅ Updated CLAUDE.md with mandatory architecture guidelines
- ✅ Both apps verified working with shared package

### Migration Approach Used:
Instead of updating 50+ import statements, we used **re-exports**:
- App files like `host-web/src/components/ui/button.tsx` now contain:
  ```typescript
  export { Button } from '@needs/shared/components/ui/button'
  ```
- This means existing imports (`@/components/ui/button`) continue to work
- New code can import directly from `@needs/shared` if preferred

---

### Task 2.1: Update packages/shared package.json

Add React and utility dependencies:

```json
{
  "name": "@needs/shared",
  "dependencies": {
    "clsx": "^2.1.0",
    "tailwind-merge": "^3.4.0",
    "class-variance-authority": "^0.7.1",
    "@radix-ui/react-slot": "^1.2.4"
  },
  "peerDependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0"
  }
}
```

### Task 2.2: Update tsconfig in both apps

Add path mapping to both `apps/host-web/tsconfig.json` and `apps/guest-web/tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["src/*"],
      "@needs/shared": ["../../packages/shared/src"],
      "@needs/shared/*": ["../../packages/shared/src/*"]
    }
  }
}
```

### Task 2.3: Update vite.config.ts in both apps

```typescript
resolve: {
  alias: {
    '@': path.resolve(__dirname, './src'),
    '@needs/shared': path.resolve(__dirname, '../../packages/shared/src'),
  },
}
```

### Task 2.4: Create shared directory structure

```
packages/shared/src/
├── index.ts           # Re-export everything
├── lib/
│   └── utils.ts       # cn(), formatDate(), formatCurrency()
├── utils/
│   └── icons.tsx      # SvgIcon, svgIconHtml, StarRating
├── constants/
│   └── categories.ts  # KNOWLEDGE_CATEGORIES
├── components/
│   └── ui/
│       ├── button.tsx
│       ├── card.tsx
│       ├── input.tsx
│       └── ... (13 components)
└── types/             # Already exists
    ├── auth.ts
    ├── property.ts
    └── ...
```

### Task 2.5: Move files and update imports

1. Copy `lib/utils.ts` to `packages/shared/src/lib/utils.ts`
2. Copy `utils/icons.tsx` to `packages/shared/src/utils/icons.tsx`
3. Copy all `components/ui/*` to `packages/shared/src/components/ui/`
4. Update imports in both apps:
   - `import { cn } from '@/lib/utils'` → `import { cn } from '@needs/shared/lib/utils'`
   - `import { Button } from '@/components/ui/button'` → `import { Button } from '@needs/shared/components/ui/button'`

---

## Phase 3: Component Extraction (Day 4-5)

### Task 3.1: Extract DashboardPage Components

**Current**: 534 lines with 4 embedded components.

**Extract to**:
- `components/dashboard/EscalationBanner.tsx`
- `components/dashboard/PropertySlideshow.tsx`
- `components/dashboard/GuideListCard.tsx`
- `components/dashboard/DashboardEmptyState.tsx`

**After**: DashboardPage becomes ~100 lines of composition.

### Task 3.2: Extract OnboardingPage State

**Current**: 730 lines with complex state logic.

**Extract to**:
- `pages/onboarding/hooks/useOnboardingState.ts` - All state logic
- `pages/onboarding/hooks/useDraftPersistence.ts` - LocalStorage logic
- `pages/onboarding/utils/guideBuilder.ts` - Preview building logic

**After**: OnboardingPage becomes ~200 lines of UI composition.

---

## Phase 4: Remove Zustand (Day 6) ✅ COMPLETED

**Completed: 2026-03-01**

### What Was Done:
- ✅ Task 4.1: Migrated auth state to TanStack Query
- ✅ Task 4.2: Deleted authStore.ts from both apps
- ✅ Removed zustand dependency from package.json
- ✅ Updated OAuthCallbackPage and RegisterPage to use queryClient directly

### Migration Approach Used:
The `useAuth` hook now uses TanStack Query as the single source of truth:
- Session data comes from `useQuery({ queryKey: ['session'] })`
- `isAuthenticated` is derived from `!!host`
- `isLoading` is derived from query's `isFetched` state
- Login/logout functions update the cache via `queryClient.setQueryData`

### Task 4.1: Migrate auth state to TanStack Query

**Current**: `stores/authStore.ts` uses Zustand.

**New approach**: Use TanStack Query's cache as state.

```typescript
// hooks/useAuth.ts
export function useAuth() {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: ['session'],
    queryFn: () => authApi.getSession(),
    staleTime: Infinity,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (host) => {
      queryClient.setQueryData(['session'], host)
    },
  })
}
```

### Task 4.2: Delete authStore.ts

After migrating all usages, delete:
- `apps/host-web/src/stores/authStore.ts`
- `apps/guest-web/src/stores/authStore.ts`

---

## Phase 5: Backend Cleanup (Week 2) ✅ COMPLETED

**Completed: 2026-03-01**

### What Was Done:
- ✅ Task 5.1: Routes use services for all DB operations
- ✅ Task 5.2: Routes use custom NexusError exceptions (middleware handles them)
- ✅ Moved `create_property` logic from route to `PropertyService`
- ✅ Added `KnowledgeGapNotFoundError` to core exceptions
- ✅ Updated `properties.py` and `knowledge.py` routes to use custom exceptions

### Key Changes:

**Before** (routes catching and re-raising):
```python
try:
    property = await service.get_property(id, host_id)
except PropertyNotFoundError as e:
    raise HTTPException(status_code=404, detail=str(e))
```

**After** (routes raise custom exceptions directly):
```python
try:
    property = await service.get_property(id, host_id)
except PropertyNotFoundError:
    raise CorePropertyNotFoundError(f"Property {id} not found")
```

The middleware (`exception_handler_middleware`) automatically converts
`NexusError` subclasses to proper JSON responses.

### Task 5.1: Routes use schemas only

**Current**:
```python
from models.property import Property  # Direct ORM import
```

**Target**:
```python
# Routes only import schemas
from schemas.property import PropertyResponse, PropertyCreate
```

Services return dicts or Pydantic models, not ORM objects.

### Task 5.2: Consistent error handling

Create exception handler middleware:

```python
# middleware/exceptions.py
@app.exception_handler(PropertyNotFoundError)
async def property_not_found_handler(request, exc):
    return JSONResponse(status_code=404, content={"error": str(exc)})
```

This eliminates repetitive try/except blocks in routes.

---

## What NOT to Do (Over-Engineering)

These are NOT recommended for your project size:

1. **Repository pattern** - Services querying DB directly is fine
2. **Microservices** - Monolith is appropriate for your scale
3. **GraphQL** - REST is working fine
4. **State machines for onboarding** - Current approach is readable

---

## Testing the Refactoring

After each phase:

1. **Run type checks**: `pnpm typecheck` in each app
2. **Run builds**: `pnpm build` in each app
3. **Visual test**: Load the app, click through main flows
4. **Regression test**: If you have tests, run them

---

## Estimated Timeline

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| Phase 1: Quick Wins | 1 day | None |
| Phase 2: Wire packages/shared | 2 days | None |
| Phase 3: Component Extraction | 2 days | Phase 2 |
| Phase 4: Remove Zustand | 1 day | Phase 2 |
| Phase 5: Backend Cleanup | 3-5 days | None |

**Total**: ~2 weeks for everything, but can be done incrementally.

---

## How to Start

1. Read this document
2. Start with **Phase 1, Task 1.1** (create constants file) - takes 15 minutes
3. Commit after each task
4. Move to Phase 2 when ready

Each task is designed to be:
- Self-contained
- Low risk of breaking things
- Testable immediately

---

## Questions?

If any task is unclear, ask before starting. It's better to clarify than to redo work.
