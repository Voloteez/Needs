# Onboarding Flow

> Full-screen AI wizard that takes a new host from zero to published guide.

---

## Entry Point

After login/registration, new hosts (0 properties) land at `/onboarding`. The entire onboarding is a full-screen wizard managed by `OnboardingPage.tsx`.

**Test with:** `new@needs.ai` / `Needs2026!` → host-002 (0 properties → triggers onboarding)

## Wizard Layout

- **Background:** Light gray `#f5f5f7`
- **Header bar:** Logo left, user email + "Dashboard" + "Sign out" right
- **Main content:** Full-width, step-driven layout with no left sidebar panel
- **Bottom navigation bar:** Shown on steps 2 and 3 only — "Back" + "Next"/"Finish Setup" buttons. Hidden on step 1 (wizard has its own nav) and step 4 (review has its own action buttons).

**Primary accent:** `#455CFF` (hover `#3548DB`)

## Flow Overview

```
Step 1: Add Property
    Sub-step 1: Import property (Airbnb URL / OAuth / manual)
    Sub-step 2: AI auto-generates guide with default preferences
        ↓ [generation complete]
Step 1 → Practical Questions page (single scrollable page)
    Asks for info AI couldn't extract: WiFi, access codes, check-in times, host phone
    User can "Skip" (keep defaults) or fill in and click "Complete My Guide" (patch answers into modules)
        ↓
Step 4: Guide Review  ← lands here after completing/skipping
    ↓ [Modify]            ↓ [Continue]
Step 2: Customize     Publish guide → /dashboard
    ↓
Step 3: Modules
    ↓
Publish guide → /dashboard
```

The step type in `types.ts` is `1 | 2 | 3 | 4`. The outer 4-step structure is unchanged. Within Step 1, the left sidebar wizard now shows **2 sub-steps** (Add Property → Complete Your Guide) instead of the old 5 sub-steps.

**Key difference from old flow:** Previously, sub-step 2 asked style/tone preference questions (guest profile, hosting style, detail level, tone of voice, local focus) and offered to regenerate the guide. Now, sub-step 2 asks **practical questions** — the operational details that AI couldn't extract from the Airbnb listing. Answers are patched directly into the guide's module data without a second AI generation. This is faster and more useful to hosts.

---

## Steps

### Step 1 — Add Property (AI Wizard)
**File:** `AddPropertyStep.tsx`

Full-screen AI wizard with **2 sub-steps** shown in the left sidebar:

#### Sub-step 1: Add Property

Three import methods:

1. **Import from Airbnb** (primary) — Paste listing URL, auto-extract in ~20s. Airbnb Belo logo, blue Import button. Trust badges: "30 seconds · Free forever · No credit card"
2. **Connect your Airbnb** (secondary) — OAuth via Hospitable Connect. For full integration: ongoing sync, reservations, guest data.
3. **Add manually** — Manual form for hosts without Airbnb listings.

After import, the property name/photo are confirmed. A **Property Address** section is shown prompting the host to provide the full street address (street, postal code, city, country). This address is critical for the Map tab's nearby recommendations.

When the host clicks "Save and continue", the address is **geocoded via the Nominatim API** (OpenStreetMap, free, no key) to obtain lat/lng coordinates. These coordinates are stored with the property and flow into the guide's `checkIn.address.coordinates`.

The AI then **immediately generates a guide using default preferences** (no questions asked yet). On completion, `onAIGenerated` stores the result in state and advances to sub-step 2.

#### Sub-step 2: Complete Your Guide (multi-step wizard)

A **multi-step wizard** asking **practical questions** — the operational details that AI couldn't extract from the Airbnb listing. The left sidebar displays **5 sub-steps** indented under "Step 2" with active/completed/pending states:

1. **WiFi Details** — Network name and password
2. **Property Access** — Method (lockbox code / door code / smart lock / in-person handover) + access codes or instructions
3. **Check-in & Check-out** — Check-in time, check-out time, any special instructions (e.g. "leave keys on table")
4. **Contact Info** — Phone number + availability preference (24/7 / daytime only / evenings only)
5. **Anything Else** — Parking instructions, house rules

Each sub-step shows **only its own fields** (focused mini-page), with navigation:
- **Back** button (hidden on first sub-step)
- **Next** button (on sub-steps 1–4)
- **"Complete My Guide"** button (on the last sub-step)

The host can:
- **Navigate back and forth** between sub-steps to review/modify answers
- **"Complete My Guide"** (on final step) — Answers are patched directly into the relevant module data (WiFi module, check-in module, rules module, etc.) without triggering a second AI generation. Then jump to step 4 (Guide Review).
- **"Skip"** (if still available) — Keep the default-generated guide as-is and jump to step 4

The old style/tone preferences (guest profile, hosting style, detail level, tone of voice, local focus) have been removed entirely. The guide generates with sensible defaults and the host fills in concrete info instead. This is faster, more practical, and directly improves the guest experience.

### Step 2 — Customize Design
**File:** `CustomizeStep.tsx`

Visual customization for the guide:
- Template selection (4 visual themes)
- Color overrides (primary, accent, background)
- Typography (title/subtitle font, weight, color)
- Booklet title and subtitle
- Profile picture / logo

This step is reached either by clicking "Next" from step 1 (if AI generation was skipped or manual flow used) or by clicking "Modify" from the Guide Review step (step 4).

### Step 3 — Modules
**File:** `ModulesStep.tsx`

Toggle and reorder guide sections (modules). Each module can be enabled/disabled and reordered. Contains a "Finish Setup" button that triggers `handleFinish`.

### Step 4 — Guide Review
**File:** `GuideReviewStep.tsx`

A preview page reached after the AI completes guide generation. This is where hosts first see their generated guide before publishing.

**Layout:**
- **Flex row:** Phone preview + action buttons (left) + Missing Items Sidebar (right)
- **Header:** Emerald "Guide Generated" success badge + checkmark icon
- **Title:** "Your guide is ready" + subtitle explaining the user can modify or continue
- **Phone preview:** Guide previewed inside an iPhone frame (`/iphone-frame.png`), 580px tall. Screen content is absolutely positioned: `top: 12%, left/right: 20.5%, bottom: 7%`, `borderRadius: 38`
- **Interactive tabs:** Home, WiFi, Manual, Rules — each showing a simplified preview of the relevant guide section
- **Action buttons:**
  - **Modify** (outlined) — navigates to step 2 (Customize). Has pencil/edit icon.
  - **Continue** (blue `#455CFF`) — calls `handleFinish`, publishes guide + property, navigates to `/dashboard`. Shows "Publishing..." spinner while submitting.

#### Missing Items Sidebar (right side)

**Component:** `MissingSidebar` in `GuideReviewStep.tsx`

A completeness checklist shown to the RIGHT of the phone preview. Helps hosts fill in critical operational details before publishing.

**7 tracked items:**
1. WiFi Network
2. WiFi Password
3. Access Code (digicode)
4. Check-in Instructions
5. Host Phone
6. Parking Info
7. House Rules

**Visual design:**
- **Missing items:** Orange/amber left border, numbered list, expandable with inline input fields
- **Filled items:** Green left border, checkmark icon, value preview (truncated)
- **Progress bar:** Top of sidebar, shows "X of 7 items filled"
- **Complete state:** "Guide Complete" banner when all 7 items are filled

**Highlight system (sidebar ↔ phone preview):**
- Clicking a sidebar item auto-navigates the phone preview to the Info tab
- Auto-opens the relevant detail section (WiFi, Arrival, Contacts, Rules)
- Highlighted info card gets a blue glow/pulse animation (`box-shadow: 0 0 0 3px #455CFF`)
- CSS keyframe `highlight-pulse` defined in `index.css`

**Live preview updates:**
- Sidebar inputs update module data in real-time via `onUpdateModuleData` prop
- Phone preview re-renders live as host types
- Data flows through `buildPreviewGuide()` which reads from modules: hostPhone (useful-numbers), parking (arrival-info), house rules (practical-info), digicode (check-in instructions)

**Tab content:**
| Tab | Shows |
|-----|-------|
| Home | Welcome card, check-in time badge, address card, check-in steps list |
| Map | "Around" view — interactive Leaflet map (CartoDB Positron tiles), category filter chips, "Nearby" header, clickable place cards with mini detail view (address, map, directions) |
| WiFi | WiFi network/password card (indigo gradient), check-out time + tasks |
| Manual | House manual placeholder with appliance count |
| Rules | Policies grid (Smoking/Pets/Parties/Extra guests), house rules list, quiet hours |

The phone frame is the same overlay pattern as used in the guide editor: `PhonePreview` pattern with `top: 12%`, `left/right: 20.5%`, `bottom: 7%`.

---

## State Management

**File:** `OnboardingPage.tsx`

- State type: `OnboardingState` (from `types.ts`), step field is `1 | 2 | 3 | 4`
- Uses `useState` + `useRef` for race condition safety during async AI generation callbacks (`stateRef.current` always reflects latest state)
- `buildPreviewGuide(state)` — exported helper that maps `OnboardingState` → `DigitalGuide` for live preview in the review step
- `handleFinish` — creates property via `propertyService.createProperty`, then calls `createGuide`, invalidates React Query cache, navigates to `/dashboard`

### Draft Persistence

The onboarding state is automatically saved to `localStorage` (key: `needs-onboarding-draft`) as the host progresses. This allows them to close the browser and resume later.

- **Auto-save:** Debounced (500ms) on every state change, only saves when `property.name` is non-empty
- **Auto-restore:** On mount, `loadDraft()` checks localStorage for a saved draft and initializes state from it
- **Resume banner:** When a draft is restored, a blue info bar shows at the top: "Continuing from your saved draft — **Property Name**" with a "Start over" link to discard
- **Clear on finish:** Draft is removed from localStorage when `handleFinish` succeeds (property + guide created)

**Key state transitions:**
```
step 1 (sub-step 1: import) → AI generates with defaults → step 1 (sub-step 2: practical questions)
step 1 (sub-step 2) → "Skip" or "Complete My Guide" → step 4: onAutoFinish
step 4 → step 2: onModify ("Modify" button)
step 4 → dashboard: onContinue ("Continue" button → handleFinish)
step 2 → step 3: goNext
step 3 → dashboard: handleFinish ("Finish Setup")
```

---

## Files

| File | Purpose |
|------|---------|
| `OnboardingPage.tsx` | Main orchestrator, state, navigation, `buildPreviewGuide` |
| `types.ts` | `OnboardingState`, step type `1 \| 2 \| 3 \| 4` |
| `constants.ts` | `DEFAULT_MODULES` array with rich template content per module |
| `steps/AddPropertyStep.tsx` | Step 1 — property import + auto-generate + practical questions |
| `steps/GuideReviewStep.tsx` | Step 4 — guide preview, Modify/Continue actions |
| `steps/CustomizeStep.tsx` | Step 2 — visual design customization |
| `steps/ModulesStep.tsx` | Step 3 — module toggle and reorder |

Currently set to `VITE_USE_MOCK=false` — calls real backend APIs.
