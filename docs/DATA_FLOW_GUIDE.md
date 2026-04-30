# Data Flow Guide

> **Purpose**: Understand where data comes from, where it's stored, how it flows through the API, and where it's displayed in the frontend.

---

## Overview Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              DATA SOURCES                                    │
├─────────────────┬─────────────────┬─────────────────┬───────────────────────┤
│   Hospitable    │    Airbnb       │   Host Input    │    Guest Input        │
│   (OAuth Sync)  │   (Scraper)     │   (Forms)       │    (Chat/Forms)       │
└────────┬────────┴────────┬────────┴────────┬────────┴───────────┬───────────┘
         │                 │                 │                    │
         ▼                 ▼                 ▼                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           BACKEND (FastAPI)                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                         Routes Layer                                  │   │
│  │   auth.py | properties.py | knowledge.py | guest.py | escalations.py │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                        Services Layer                                 │   │
│  │        Business logic, AI integration, data transformation           │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                         Models Layer                                  │   │
│  │   Host | Property | KnowledgeItem | Booking | GuestSession | Message │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          PostgreSQL DATABASE                                 │
│   hosts | properties | knowledge_items | bookings | guest_sessions |        │
│   messages | escalations | conversations | billable_records                 │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React)                                   │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                          API Layer                                    │   │
│  │     @/api/properties.ts | @/api/guides.ts | @/api/dashboard.ts       │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                         Hooks Layer                                   │   │
│  │      useProperties() | useDashboard() | useKnowledge() | useAuth()   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                    │                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                        Components/Pages                               │   │
│  │   DashboardPage | PropertiesPage | GuidesPage | EscalationsPage      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 1. PROPERTIES Data Flow

### Where Does Property Data Come From?

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA SOURCES                                  │
├────────────────────┬────────────────────┬───────────────────────────┤
│  1. HOSPITABLE     │  2. AIRBNB         │  3. MANUAL INPUT          │
│     OAuth Sync     │     URL Scraper    │     Onboarding Form       │
└─────────┬──────────┴─────────┬──────────┴─────────────┬─────────────┘
          │                    │                        │
          ▼                    ▼                        ▼
   POST /properties/    POST /properties/        POST /properties
   connect-hospitable   import-airbnb            (direct create)
```

#### Source 1: Hospitable OAuth Sync

```
User clicks "Connect Hospitable"
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: LoginPage or SettingsPage                                  │
│ Action: authService.getOAuthUrl()                                    │
│ File: apps/host-web/src/pages/auth/LoginPage.tsx                    │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ GET /auth/login
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/auth.py → get_login_url()                           │
│ Returns: Hospitable OAuth URL with redirect                         │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ User authorizes on Hospitable
┌─────────────────────────────────────────────────────────────────────┐
│ Hospitable redirects back with ?code=...                            │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /auth/callback?code=...
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/auth.py → oauth_callback()                          │
│ Actions:                                                             │
│   1. Exchange code for Hospitable access token                      │
│   2. Fetch user profile from Hospitable                             │
│   3. Create/update Host in database                                 │
│   4. Call POST /properties/connect-hospitable internally            │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /properties/connect-hospitable
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/properties.py → connect_hospitable()                │
│ Actions:                                                             │
│   1. Call Hospitable API: GET /properties                           │
│   2. For each property returned:                                    │
│      - Create Property model with mapped fields                     │
│      - Generate guest_link_code (random 8 chars)                    │
│   3. Save all to database                                           │
│                                                                      │
│ Data Mapping (Hospitable → Our DB):                                 │
│   hospitable.id        → hospitable_property_id                     │
│   hospitable.name      → name                                       │
│   hospitable.address   → address_street, address_city, etc.        │
│   hospitable.bedrooms  → bedrooms                                   │
│   hospitable.images[0] → photo_url                                  │
│   hospitable.images    → photos (array)                             │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: properties table                                           │
│                                                                      │
│ Columns populated:                                                   │
│   id (UUID, generated)                                              │
│   host_id (FK to hosts)                                             │
│   hospitable_property_id (from Hospitable)                          │
│   name, display_name, description                                   │
│   property_type                                                      │
│   address_street, address_city, address_state,                      │
│   address_country, address_postal_code                              │
│   latitude, longitude                                                │
│   bedrooms, bathrooms, max_guests                                   │
│   amenities (JSONB array)                                           │
│   photo_url, photos (JSONB array)                                   │
│   check_in_time, check_out_time (TIME)                              │
│   guest_link_code (generated)                                       │
│   status = 'not_activated'                                          │
│   is_selected = false                                               │
│   is_enabled = true                                                 │
│   created_at, updated_at                                            │
└─────────────────────────────────────────────────────────────────────┘
```

#### Source 2: Airbnb URL Import

```
User pastes Airbnb URL in onboarding
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: OnboardingPage → AddPropertyWithAI step                   │
│ Action: propertyService.importFromAirbnb(url)                       │
│ File: apps/host-web/src/pages/onboarding/steps/AddPropertyWithAI.tsx│
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /properties/import-airbnb { url: "..." }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/properties.py → import_from_airbnb()                │
│ Calls: services/airbnb_scraper.py → scrape_listing()                │
│                                                                      │
│ Scraper extracts from Airbnb HTML:                                  │
│   - Title → name                                                    │
│   - Property type                                                   │
│   - Location (city, country)                                        │
│   - Bedrooms, bathrooms, guests                                     │
│   - Amenities list                                                  │
│   - Photos array                                                    │
│   - Description                                                      │
│   - House rules                                                     │
│                                                                      │
│ Returns: ScrapedProperty (NOT saved to DB yet)                      │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ Returns to frontend
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: Populates onboarding form with scraped data               │
│ User can review/edit before continuing                              │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ User clicks "Continue" to finish onboarding
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: handleFinish() in OnboardingPage.tsx                      │
│ Actions:                                                             │
│   1. propertyService.createProperty(formData)                       │
│   2. createDigitalGuide(propertyId, guideContent)                   │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /properties { ...formData }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/properties.py → create_property()                   │
│ Creates Property in database with all form data                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### Source 3: Manual Input (No import)

```
User fills out property form manually in onboarding
         │
         ▼ POST /properties { ...formData }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/properties.py → create_property()                   │
│ Same as above, just with manually entered data                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Where Is Property Data Used?

```
┌─────────────────────────────────────────────────────────────────────┐
│                    FRONTEND PAGES USING PROPERTY DATA                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. DASHBOARD PAGE                                                   │
│     File: apps/host-web/src/pages/dashboard/DashboardPage.tsx       │
│     Hook: useDashboard() → dashboardService.getProperties()         │
│     Displays: Property cards with guide status, completeness        │
│                                                                      │
│  2. PROPERTIES LIST PAGE                                             │
│     File: apps/host-web/src/pages/properties/PropertiesPage.tsx     │
│     Hook: useProperties() → propertyService.list()                  │
│     Displays: All properties with status, enable/disable toggle    │
│                                                                      │
│  3. PROPERTY DETAIL PAGE                                             │
│     File: apps/host-web/src/pages/properties/PropertyDetailPage.tsx │
│     Hook: useProperty(id) → propertyService.get(id)                 │
│     Displays: Full property details, knowledge items, settings      │
│                                                                      │
│  4. GUIDES PAGE                                                      │
│     File: apps/host-web/src/pages/guides/GuidesPage.tsx             │
│     Uses: Property data for guide editing context                   │
│                                                                      │
│  5. ANALYTICS PAGE                                                   │
│     File: apps/host-web/src/pages/analytics/AnalyticsPage.tsx       │
│     Uses: Property names in dropdowns, property-specific stats      │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Property Data: Complete Field Mapping

```
┌────────────────────────────────────────────────────────────────────────────┐
│ DATABASE COLUMN          │ BACKEND SCHEMA         │ FRONTEND TYPE          │
├────────────────────────────────────────────────────────────────────────────┤
│ id (UUID)                │ id: UUID               │ id: string             │
│ host_id (UUID FK)        │ host_id: UUID          │ hostId: string         │
│ hospitable_property_id   │ hospitable_property_id │ hospitablePropertyId   │
│ name (VARCHAR)           │ name: str              │ name: string           │
│ display_name (VARCHAR)   │ display_name: str|None │ displayName?: string   │
│ description (TEXT)       │ description: str|None  │ description?: string   │
│ property_type (VARCHAR)  │ property_type: str     │ propertyType?: string  │
│ address_street           │ address_street         │ addressStreet          │
│ address_city             │ address_city           │ addressCity            │
│ address_country          │ address_country        │ addressCountry         │
│ latitude (DECIMAL)       │ latitude: Decimal      │ latitude?: number      │
│ longitude (DECIMAL)      │ longitude: Decimal     │ longitude?: number     │
│ bedrooms (INT)           │ bedrooms: int          │ bedrooms?: number      │
│ bathrooms (DECIMAL)      │ bathrooms: Decimal     │ bathrooms?: number     │
│ max_guests (INT)         │ max_guests: int        │ maxGuests?: number     │
│ amenities (JSONB)        │ amenities: list[str]   │ amenities: string[]    │
│ photo_url (VARCHAR)      │ photo_url: str         │ photoUrl?: string      │
│ photos (JSONB)           │ photos: list[str]      │ photos: string[]       │
│ check_in_time (TIME)     │ check_in_time: time    │ checkInTime?: string   │
│ check_out_time (TIME)    │ check_out_time: time   │ checkOutTime?: string  │
│ guest_link_code          │ guest_link_code        │ guestLinkCode?: string │
│ digital_guide (JSONB)    │ digital_guide: dict    │ (embedded in guide)    │
│ is_selected (BOOL)       │ is_selected: bool      │ isSelected: boolean    │
│ status (VARCHAR)         │ status: str            │ status: PropertyStatus │
│ is_enabled (BOOL)        │ is_enabled: bool       │ isEnabled: boolean     │
│ ai_tone (VARCHAR)        │ ai_tone: str           │ aiTone: AITone         │
│ confidence_threshold     │ confidence_threshold   │ confidenceThreshold    │
│ knowledge_completeness   │ knowledge_completeness │ knowledgeCompleteness  │
│ created_at (TIMESTAMP)   │ created_at: datetime   │ createdAt: string      │
│ updated_at (TIMESTAMP)   │ updated_at: datetime   │ updatedAt: string      │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. KNOWLEDGE ITEMS Data Flow

### Where Does Knowledge Data Come From?

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA SOURCES                                  │
├──────────────────┬──────────────────┬───────────────────────────────┤
│  1. AI GENERATED │  2. HOST ADDED   │  3. FROM ESCALATION           │
│     (Gemini)     │     (Manual)     │     (Guest question)          │
└────────┬─────────┴────────┬─────────┴─────────────┬─────────────────┘
         │                  │                       │
         ▼                  ▼                       ▼
  POST /properties/   POST /properties/      POST /escalations/
  {id}/knowledge/     {id}/knowledge         {id}/resolve
  generate                                   (createKnowledgeItem=true)
```

#### Source 1: AI Generated Questions

```
Host clicks "Generate Questions" button
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: PropertyDetailPage or GuidesPage                          │
│ Action: guideService.generate(propertyId)                           │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /properties/{id}/knowledge/generate
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/knowledge.py → generate_knowledge()                 │
│                                                                      │
│ Actions:                                                             │
│   1. Get property details (name, type, amenities, etc.)            │
│   2. Call Gemini API with prompt:                                   │
│      "Generate common guest questions for this property..."        │
│   3. Parse Gemini response into question list                       │
│   4. Create KnowledgeItem for each question:                        │
│      - question: from Gemini                                        │
│      - answer: null (host needs to fill)                           │
│      - category: inferred from question content                     │
│      - is_required: true for critical questions                    │
│      - source: 'ai_generated'                                       │
│   5. Save all to database                                           │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: knowledge_items table                                      │
│                                                                      │
│ New rows created:                                                    │
│   id (UUID)                                                         │
│   property_id (FK)                                                  │
│   question (VARCHAR) - "What is the WiFi password?"                │
│   answer (TEXT) - NULL                                              │
│   category - 'critical' | 'amenity' | 'local' | etc.               │
│   is_required (BOOL)                                                │
│   source = 'ai_generated'                                           │
│   times_used = 0                                                    │
│   created_at, updated_at                                            │
└─────────────────────────────────────────────────────────────────────┘
```

#### Source 2: Host Manually Adds Question

```
Host fills out "Add Question" form
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: PropertyDetailPage → KnowledgeSection                     │
│ Action: guideService.createItem(propertyId, { question, answer })   │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /properties/{id}/knowledge
         │ Body: { question: "...", answer: "...", category: "..." }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/knowledge.py → create_knowledge_item()              │
│                                                                      │
│ Creates KnowledgeItem:                                              │
│   - question: from request                                          │
│   - answer: from request                                            │
│   - category: from request                                          │
│   - source: 'host_added'                                            │
│   - is_required: false (unless specified)                          │
└─────────────────────────────────────────────────────────────────────┘
```

#### Source 3: From Resolved Escalation

```
Host resolves escalation with "Add to Knowledge Base" checked
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: EscalationsPage → ResolveModal                            │
│ Action: escalationService.resolve(id, {                             │
│   message: "...",                                                   │
│   createKnowledgeItem: true                                         │
│ })                                                                  │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /escalations/{id}/resolve
         │ Body: { message: "...", create_knowledge_item: true }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/escalations.py → resolve_escalation()               │
│                                                                      │
│ Actions:                                                             │
│   1. Update escalation status = 'resolved'                          │
│   2. Store resolution_notes = message                               │
│   3. If create_knowledge_item:                                      │
│      - Create KnowledgeItem with:                                   │
│        question: escalation.trigger_message_text                    │
│        answer: message                                              │
│        source: 'escalation'                                         │
│   4. Mark escalation.knowledge_item_created = true                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Where Is Knowledge Data Used?

```
┌─────────────────────────────────────────────────────────────────────┐
│                 PLACES WHERE KNOWLEDGE DATA IS USED                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. PROPERTY DETAIL PAGE - Knowledge Items Tab                       │
│     Shows: List of Q&A items, completion progress                   │
│     Host can: Edit answers, add new questions, delete               │
│                                                                      │
│  2. DASHBOARD - Property Cards                                       │
│     Shows: knowledgeCompleteness percentage                         │
│     Computed: (answered_items / required_items) * 100              │
│                                                                      │
│  3. GUEST AI CHAT - Backend RAG                                      │
│     When guest asks question:                                        │
│       → Backend searches knowledge_items by semantic similarity     │
│       → Matching answers fed to Gemini as context                   │
│       → AI generates response using knowledge                       │
│                                                                      │
│  4. ANALYTICS - Knowledge Stats                                      │
│     Shows: Most used questions, least used, gaps                    │
│                                                                      │
│  5. KNOWLEDGE GAPS PAGE                                              │
│     Shows: Questions guests asked that had no answer                │
│     Host can: Fill gaps, mark as irrelevant                        │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Knowledge Item: Complete Field Mapping

```
┌────────────────────────────────────────────────────────────────────────────┐
│ DATABASE COLUMN          │ BACKEND SCHEMA         │ FRONTEND TYPE          │
├────────────────────────────────────────────────────────────────────────────┤
│ id (UUID)                │ id: UUID               │ id: string             │
│ property_id (UUID FK)    │ property_id: UUID      │ propertyId: string     │
│ question (VARCHAR)       │ question: str          │ question: string       │
│ answer (TEXT)            │ answer: str | None     │ answer?: string        │
│ category (VARCHAR)       │ category: str          │ category: KnowledgeCat │
│ is_required (BOOL)       │ is_required: bool      │ isRequired: boolean    │
│ source (VARCHAR)         │ source: str            │ source: KnowledgeSource│
│ times_used (INT)         │ times_used: int        │ timesUsed: number      │
│ last_used_at (TIMESTAMP) │ last_used_at: datetime │ lastUsedAt?: string    │
│ created_at (TIMESTAMP)   │ created_at: datetime   │ createdAt: string      │
│ updated_at (TIMESTAMP)   │ updated_at: datetime   │ updatedAt: string      │
└────────────────────────────────────────────────────────────────────────────┘

Categories: 'critical' | 'amenity' | 'local' | 'house_rules' | 'other'
Sources: 'ai_generated' | 'host_added' | 'escalation'
```

---

## 3. DIGITAL GUIDE Data Flow

### Where Does Guide Data Come From?

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA SOURCES                                  │
├──────────────────────────────────────────────────────────────────────┤
│  ONBOARDING WIZARD                                                   │
│  User fills out property info → AI generates guide → User reviews   │
└────────────────────────────────────────────────────────────────────┬─┘
                                                                     │
         ┌───────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: OnboardingPage.tsx                                         │
│                                                                      │
│ Step 1: AddPropertyWithAI                                            │
│   - User enters property name or Airbnb URL                         │
│   - Scrapes/enters basic property data                              │
│                                                                      │
│ Step 2: CustomizeStep                                                │
│   - User fills in: check-in code, WiFi, house rules, etc.          │
│   - AI generates suggestions based on input                         │
│                                                                      │
│ Step 3: ModulesStep                                                  │
│   - User enables/disables guide sections                            │
│   - Configures each module's content                                │
│                                                                      │
│ Step 4: GuideReviewStep                                              │
│   - User previews the guide on phone mockup                         │
│   - Clicks "Continue" to finish                                     │
└────────────────────────────────────────────────────────────────────┬─┘
         │
         ▼ handleFinish() is called
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: OnboardingPage.tsx → handleFinish()                       │
│                                                                      │
│ const property = await propertyService.createProperty({             │
│   name, displayName, propertyType, ...                              │
│ })                                                                  │
│                                                                      │
│ const guide = buildPreviewGuide(state)  // Builds guide object     │
│ guide.propertyId = property.id                                      │
│                                                                      │
│ await createDigitalGuide(property.id, guide)                        │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /guides
         │ Body: { property_id, content: {...guide}, template_id }
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/guides.py → create_guide()                          │
│                                                                      │
│ Actions:                                                             │
│   1. Validate property belongs to host                              │
│   2. Generate guest_link_code if not exists                         │
│   3. Store guide content in property.digital_guide (JSONB)          │
│   4. Update property.knowledge_completeness                         │
│   5. Return guide with access_code                                  │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: properties table → digital_guide column (JSONB)            │
│                                                                      │
│ {                                                                    │
│   "propertyName": "Cozy Studio",                                    │
│   "propertyPhotoUrl": "https://...",                                │
│   "welcome": {                                                       │
│     "title": "Welcome!",                                            │
│     "message": "We're excited to host you...",                      │
│     "hostName": "Marie",                                            │
│     "hostPhoto": "https://..."                                      │
│   },                                                                 │
│   "checkIn": {                                                       │
│     "time": "15:00",                                                │
│     "instructions": "Use code 1234...",                             │
│     "address": { "street": "...", "city": "Paris" }                │
│   },                                                                 │
│   "essentials": {                                                    │
│     "wifi": { "networkName": "Guest_WiFi", "password": "abc123" }  │
│   },                                                                 │
│   "houseRules": {                                                    │
│     "rules": ["No smoking", "No parties"]                          │
│   },                                                                 │
│   ...other sections                                                  │
│ }                                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

### Where Is Guide Data Used?

```
┌─────────────────────────────────────────────────────────────────────┐
│                  PLACES WHERE GUIDE DATA IS USED                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. DASHBOARD - Property Cards                                       │
│     Shows: guideStatus ('published'|'draft'|'empty')                │
│            guideCompleteness (% of sections filled)                 │
│            guideSections (which sections have content)              │
│                                                                      │
│  2. GUIDES PAGE (Host)                                               │
│     Shows: Full guide editor                                        │
│     Host can: Edit any section, preview                             │
│                                                                      │
│  3. GUEST WEB APP                                                    │
│     Endpoint: GET /guest/guide/{code}                               │
│     Shows: Interactive digital guide for guests                     │
│     Pages: Welcome, Check-in, WiFi, House Rules, Local Guide        │
│                                                                      │
│  4. QR CODE                                                          │
│     Generated from: guest_link_code                                 │
│     Links to: https://guest.needs.app/{code}                        │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. ESCALATIONS Data Flow

### Where Does Escalation Data Come From?

```
Guest asks a question in chat
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Guest Web: ChatPage                                                  │
│ Action: POST /guest/chat { message: "..." }                         │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/guest.py → send_chat_message()                      │
│                                                                      │
│ AI Processing:                                                       │
│   1. Search knowledge_items for relevant answers                    │
│   2. Build prompt with context                                      │
│   3. Call Gemini to generate response                               │
│   4. Calculate confidence score (0-100)                             │
│                                                                      │
│ Escalation Triggers (any of these):                                 │
│   - confidence < property.confidence_threshold (default 70)         │
│   - Guest message contains "speak to host" / "talk to someone"     │
│   - Guest message contains complaint keywords                       │
│   - Guest message contains emergency keywords                       │
│   - No relevant knowledge items found                               │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ If escalation triggered:
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: services/escalation.py → create_escalation()               │
│                                                                      │
│ Creates Escalation:                                                  │
│   property_id: from guest session                                   │
│   guest_session_id: current session                                 │
│   trigger_message_id: the message that triggered                    │
│   trigger_message_text: guest's question                            │
│   reason: 'low_confidence' | 'guest_requested' | 'complaint' | etc │
│   ai_response: what AI would have said                              │
│   confidence: the score                                             │
│   status: 'pending'                                                 │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: escalations table                                          │
│                                                                      │
│   id (UUID)                                                         │
│   property_id (FK)                                                  │
│   guest_session_id (FK)                                             │
│   trigger_message_id (FK)                                           │
│   trigger_message_text (TEXT)                                       │
│   reason (VARCHAR)                                                  │
│   status = 'pending'                                                │
│   ai_response (TEXT) - what AI suggested                           │
│   confidence (INT)                                                  │
│   resolution_notes (TEXT) - null until resolved                    │
│   resolved_by (UUID FK) - null until resolved                      │
│   resolved_at (TIMESTAMP) - null until resolved                    │
│   knowledge_item_created (BOOL) = false                            │
│   created_at, updated_at                                            │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ Host gets notified (future: push notification, email)
```

### Where Is Escalation Data Used?

```
┌─────────────────────────────────────────────────────────────────────┐
│                 PLACES WHERE ESCALATION DATA IS USED                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. DASHBOARD - Pending Escalations Count                            │
│     Shows: Red badge with number                                    │
│     Source: GET /escalations?status=pending → count                 │
│                                                                      │
│  2. DASHBOARD - Recent Escalations List                              │
│     Shows: Latest 5 pending escalations                             │
│     Click: Opens escalation detail                                  │
│                                                                      │
│  3. ESCALATIONS PAGE                                                 │
│     Shows: Full list, filterable by status/property                 │
│     Actions: Resolve, dismiss, view conversation                    │
│                                                                      │
│  4. CONVERSATIONS PAGE                                               │
│     Shows: Badge if conversation has escalation                     │
│     Link: "View Escalation" button                                  │
│                                                                      │
│  5. ANALYTICS - Escalation Stats                                     │
│     Shows: Escalation rate, by reason, resolution time              │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 5. GUEST SESSION Data Flow

### Complete Guest Journey

```
Guest receives QR code or link from host
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Guest visits: https://guest.needs.app/PARIS001                      │
│                                                                      │
│ Frontend: guest-web/src/pages/GuestEntryPage.tsx                    │
│ Extracts: code = "PARIS001" from URL                                │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ GET /guest/property/PARIS001
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/guest.py → get_property_by_code()                   │
│                                                                      │
│ Query: SELECT * FROM properties WHERE guest_link_code = 'PARIS001' │
│ Returns: Property name, photo, city (public info only)              │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ Guest sees property info, enters phone number
┌─────────────────────────────────────────────────────────────────────┐
│ Frontend: Guest enters phone number for verification                │
│ Action: POST /guest/verify-otp { phone, code }                      │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ POST /guest/login
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/guest.py → guest_login()                            │
│                                                                      │
│ Actions:                                                             │
│   1. Find or create GuestSession                                    │
│   2. Link to current Booking (by date overlap)                      │
│   3. Set session status = 'active'                                  │
│   4. Set expires_at = checkout_date + 1 day                         │
│   5. Return JWT token for guest                                     │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: guest_sessions table                                       │
│                                                                      │
│   id (UUID)                                                         │
│   property_id (FK)                                                  │
│   booking_id (FK, nullable)                                         │
│   access_code (VARCHAR) - same as property.guest_link_code         │
│   status = 'active'                                                 │
│   expires_at (TIMESTAMP)                                            │
│   preferences (JSONB) - guest preferences                          │
│   created_at, updated_at                                            │
│   ended_at (TIMESTAMP, nullable)                                    │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼ Guest now authenticated, can access:
┌─────────────────────────────────────────────────────────────────────┐
│ AUTHENTICATED GUEST ENDPOINTS                                        │
│                                                                      │
│ GET /guest/guide/{code}    → Digital guide content                  │
│ GET /guest/home            → Essentials (WiFi, check-in)           │
│ GET /guest/property-info   → Full property details                  │
│ GET /guest/explore         → Nearby recommendations                 │
│ POST /guest/chat           → Send message to AI                     │
│ GET /guest/messages        → Get chat history                       │
│ POST /guest/contact-host   → Direct message to host                 │
│ POST /guest/checkout       → End session                            │
│ POST /guest/review         → Submit review                          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. AI CHAT Data Flow

### Guest Sends Message → AI Responds

```
Guest types message in chat
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Guest Web: ChatPage                                                  │
│ Action: POST /guest/chat { message: "What's the WiFi password?" }   │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Backend: routes/guest.py → send_chat_message()                      │
│                                                                      │
│ Step 1: Store guest message                                         │
│   INSERT INTO messages (session_id, role='guest', content=...)     │
│                                                                      │
│ Step 2: Search knowledge base                                        │
│   - Semantic search on knowledge_items.question                     │
│   - Find top 3-5 most relevant items                                │
│   - Filter to items with answers                                    │
│                                                                      │
│ Step 3: Build AI prompt                                             │
│   System: "You are a helpful assistant for {property_name}..."      │
│   Context: "Available information:\n" + matched knowledge items     │
│   User: Guest's message                                             │
│                                                                      │
│ Step 4: Call Gemini API                                             │
│   File: integrations/gemini/client.py                               │
│   Returns: AI response text + confidence score                      │
│                                                                      │
│ Step 5: Check for escalation triggers                               │
│   - confidence < threshold?                                         │
│   - complaint keywords?                                             │
│   - emergency keywords?                                             │
│   → If yes: Create escalation, notify host                         │
│                                                                      │
│ Step 6: Store AI response                                           │
│   INSERT INTO messages (session_id, role='ai', content=...,        │
│                         confidence=...)                             │
│                                                                      │
│ Step 7: Update knowledge item usage stats                           │
│   UPDATE knowledge_items SET times_used = times_used + 1            │
│                                                                      │
│ Returns: { message, confidence, escalated }                         │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│ DATABASE: messages table                                             │
│                                                                      │
│   id (UUID)                                                         │
│   guest_session_id (FK)                                             │
│   role = 'guest' | 'ai' | 'host' | 'system'                        │
│   content (TEXT)                                                    │
│   confidence (INT, nullable) - only for AI messages                │
│   created_at                                                        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Summary: Data Source to Display

| Data | Source | Storage | API Endpoint | Frontend Page |
|------|--------|---------|--------------|---------------|
| Property | Hospitable/Airbnb/Manual | `properties` table | GET `/properties` | Dashboard, Properties |
| Knowledge | AI/Host/Escalation | `knowledge_items` table | GET `/properties/{id}/knowledge` | Property Detail |
| Guide | Onboarding wizard | `properties.digital_guide` JSONB | GET `/guides` | Guest Guide, Dashboard |
| Escalation | AI chat trigger | `escalations` table | GET `/escalations` | Escalations Page |
| Conversation | Guest chat | `messages` table | GET `/conversations/{id}` | Conversations Page |
| Guest Session | Guest login | `guest_sessions` table | (internal) | (Host sees in conversation) |
| Analytics | Aggregated queries | Multiple tables | GET `/analytics/*` | Analytics Page |

---

## File Quick Reference

### Backend (where data is processed)
```
apps/server/
├── routes/
│   ├── properties.py    # Property CRUD, sync, import
│   ├── knowledge.py     # Knowledge items, gaps, generate
│   ├── guides.py        # Digital guide create/get
│   ├── guest.py         # Guest auth, chat, guide access
│   ├── escalations.py   # Escalation list, resolve
│   ├── conversations.py # Host inbox, messages
│   └── analytics.py     # Stats aggregation
├── models/
│   ├── property.py      # Property SQLAlchemy model
│   ├── knowledge.py     # KnowledgeItem model
│   ├── booking.py       # Booking model
│   ├── guest_session.py # GuestSession model
│   ├── message.py       # Message model
│   └── escalation.py    # Escalation model
└── services/
    ├── chat.py          # AI chat logic
    ├── knowledge.py     # Knowledge search
    └── airbnb_scraper.py# Airbnb import
```

### Frontend (where data is displayed)
```
apps/host-web/src/
├── api/
│   ├── properties.ts    # Property service
│   ├── guides.ts        # Knowledge & guides service
│   ├── escalations.ts   # Escalations service
│   ├── conversations.ts # Conversations service
│   └── dashboard.ts     # Dashboard aggregation
├── hooks/
│   ├── useProperties.ts # Property data hook
│   ├── useDashboard.ts  # Dashboard data hook
│   └── useAuth.ts       # Auth state hook
└── pages/
    ├── dashboard/       # Dashboard display
    ├── properties/      # Property list & detail
    ├── guides/          # Guide editor
    ├── escalations/     # Escalations list
    └── onboarding/      # Property creation wizard
```
