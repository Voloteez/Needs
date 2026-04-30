# Frontend API Schema

> **Purpose**: This document is the single source of truth for frontend development. Follow this schema when building or modifying frontend features to ensure proper API integration.

**Last Updated**: 2026-02-25

---

## Quick Reference: Service Wiring Status

| Service | Status | Import From |
|---------|--------|-------------|
| `authService` | **REAL** | `@/api` |
| `propertyService` | **REAL** | `@/api` |
| `dashboardService` | **REAL** | `@/api` |
| `guideService` | **REAL** | `@/api/guides` |
| `conversationService` | **REAL** | `@/api/conversations` |
| `escalationService` | **REAL** | `@/api/escalations` |
| `analyticsService` | **REAL** | `@/api/analytics` |
| `settingsService` | **PARTIAL** | `@/api/settings` |
| `chatService` | MOCK | `@/api` (needs wiring) |
| `aiService` | **REAL** | `@/api` |

---

## Environment Configuration

```bash
# apps/host-web/.env
VITE_API_URL=http://localhost:8000/v1   # Backend API base URL
VITE_USE_MOCKS=false                     # Set to 'true' to use mock services
VITE_USE_REAL_AI=true                    # Set to 'true' for real AI generation
```

---

## 1. Authentication

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/auth/login` | Get Hospitable OAuth URL |
| POST | `/auth/callback?code={code}` | Exchange OAuth code for session |
| GET | `/auth/me` | Get current authenticated host |
| POST | `/auth/logout` | Logout and clear session |
| POST | `/auth/login/email` | Dev-only email/password login |

### Usage

```typescript
import { authService } from '@/api'

// Get OAuth URL for Hospitable login
const { url } = await authService.getOAuthUrl()
window.location.href = url

// Handle OAuth callback (in OAuthCallbackPage)
const result = await authService.handleCallback(code)
if (result.success) {
  navigate('/dashboard')
}

// Get current session
const host = await authService.getSession()

// Logout
await authService.logout()

// Dev-only email login (bypasses OAuth)
const result = await authService.emailLogin('host@example.com', 'password')
```

### Response Types

```typescript
interface Host {
  id: string
  hospitableUserId: string
  email: string
  name: string
  avatarUrl?: string
  language: string
  timezone: string
  createdAt: string
  updatedAt: string
}

interface LoginResult {
  success: boolean
  host?: Host
  error?: string
}
```

---

## 2. Properties

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/properties` | List all host's properties |
| POST | `/properties` | Create new property |
| GET | `/properties/{id}` | Get property details |
| PATCH | `/properties/{id}` | Update property settings |
| GET | `/properties/{id}/stats` | Get knowledge statistics |
| POST | `/properties/{id}/activate` | Activate property for guests |
| POST | `/properties/{id}/toggle-selection` | Toggle NEEDS selection |
| POST | `/properties/{id}/toggle-enabled` | Enable/disable property |
| POST | `/properties/sync` | Sync from Hospitable |
| POST | `/properties/import-airbnb` | Import from Airbnb URL |

### Usage

```typescript
import { propertyService } from '@/api'

// List properties
const properties = await propertyService.list()

// Get single property
const property = await propertyService.get(propertyId)

// Create property (used in onboarding)
const newProperty = await propertyService.createProperty({
  name: 'My Property',
  displayName: 'Cozy Studio',
  propertyType: 'apartment',
  addressCity: 'Paris',
  addressCountry: 'France',
  bedrooms: 1,
  bathrooms: 1,
  maxGuests: 2,
  checkInTime: '15:00',
  checkOutTime: '11:00',
})

// Update property
await propertyService.update(propertyId, {
  displayName: 'Updated Name',
  aiTone: 'professional',
  confidenceThreshold: 80,
})

// Get knowledge statistics
const stats = await propertyService.getStats(propertyId)

// Activate for guests (generates guest link code)
const { guestLinkCode, qrCodeUrl } = await propertyService.activate(propertyId)

// Import from Airbnb
const scraped = await propertyService.importFromAirbnb('https://airbnb.com/rooms/123')
```

### Request/Response Shapes

```typescript
// POST /properties - Create Property
interface PropertyCreateRequest {
  name: string
  displayName?: string
  propertyType?: string        // 'apartment' | 'house' | 'villa' | etc.
  addressCity?: string
  addressCountry?: string
  bedrooms?: number
  bathrooms?: number
  maxGuests?: number
  photoUrl?: string
  photos?: string[]
  amenities?: string[]
  description?: string
  houseRules?: string
  checkInTime?: string         // "HH:mm" format
  checkOutTime?: string        // "HH:mm" format
  checkInInstructions?: string
}

// PATCH /properties/{id} - Update Property
interface PropertyUpdateRequest {
  displayName?: string
  isSelected?: boolean
  isEnabled?: boolean
  aiTone?: 'friendly' | 'professional' | 'casual'
  confidenceThreshold?: number  // 50-100
  alwaysEscalateTopics?: string[]
  checkInInstructions?: string
  checkOutInstructions?: string
}

// Response shape
interface Property {
  id: string
  hostId: string
  hospitablePropertyId: string
  name: string
  displayName?: string
  description?: string
  propertyType?: string
  addressStreet?: string
  addressCity?: string
  addressCountry: string
  latitude?: number
  longitude?: number
  bedrooms?: number
  bathrooms?: number
  maxGuests?: number
  amenities: string[]
  houseRules?: string
  photoUrl?: string
  photos: string[]
  checkInTime?: string
  checkOutTime?: string
  guestLinkCode?: string
  qrCodeUrl?: string
  isSelected: boolean
  status: 'not_activated' | 'activated'
  isEnabled: boolean
  aiTone: 'friendly' | 'professional' | 'casual'
  confidenceThreshold: number
  alwaysEscalateTopics: string[]
  knowledgeCompleteness: number
  aiConfidenceAvg: number
  totalQuestions: number
  createdAt: string
  updatedAt: string
}

// GET /properties/{id}/stats
interface PropertyStats {
  totalKnowledgeItems: number
  answeredItems: number
  requiredItems: number
  requiredAnswered: number
  completenessPercent: number
  canActivate: boolean
  openGaps: number
}
```

---

## 3. Knowledge Items (Guides)

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/properties/{id}/knowledge` | List knowledge items |
| POST | `/properties/{id}/knowledge` | Create knowledge item |
| GET | `/properties/{id}/knowledge/{itemId}` | Get single item |
| PATCH | `/properties/{id}/knowledge/{itemId}` | Update item |
| DELETE | `/properties/{id}/knowledge/{itemId}` | Delete item |
| GET | `/properties/{id}/knowledge/summary` | Get summary stats |
| POST | `/properties/{id}/knowledge/generate` | AI generate questions |
| GET | `/properties/{id}/knowledge/gaps` | List unanswered questions |
| POST | `/properties/{id}/knowledge/gaps/{gapId}/resolve` | Answer a gap |

### Usage

```typescript
import { guideService } from '@/api/guides'

// List knowledge items with filters
const items = await guideService.listItems(propertyId, {
  category: 'critical',  // optional filter
  answered: true,        // optional filter
})

// Create new knowledge item
const item = await guideService.createItem(propertyId, {
  question: 'What is the WiFi password?',
  answer: 'Network: Guest_WiFi, Password: welcome123',
  category: 'critical',
})

// Update answer
await guideService.updateItem(propertyId, itemId, {
  answer: 'Updated answer here',
})

// Delete item
await guideService.deleteItem(propertyId, itemId)

// Get summary for progress display
const summary = await guideService.getSummary(propertyId)
// { totalItems, answeredItems, requiredTotal, requiredAnswered, canActivate, openGaps }

// AI generate starter questions
const { generated_count } = await guideService.generate(propertyId)

// Get knowledge gaps (questions guests asked that couldn't be answered)
const gaps = await guideService.listGaps(propertyId)

// Resolve a gap by providing an answer
await guideService.resolveGap(propertyId, gapId, 'The answer is...')
```

### Types

```typescript
interface KnowledgeItem {
  id: string
  propertyId: string
  question: string
  answer?: string
  category: 'critical' | 'amenity' | 'local' | 'house_rules' | 'other'
  isRequired: boolean
  source: 'ai_generated' | 'host_added' | 'escalation'
  timesUsed: number
  lastUsedAt?: string
  createdAt: string
  updatedAt: string
}

interface KnowledgeGap {
  id: string
  propertyId: string
  guestSessionId?: string
  question: string
  attempts: number
  resolved: boolean
  resolvedAt?: string
  createdAt: string
}

interface KnowledgeSummary {
  totalItems: number
  answeredItems: number
  unansweredItems: number
  byCategory: Record<string, number>
  requiredTotal: number
  requiredAnswered: number
  canActivate: boolean
  openGaps: number
  mostAskedGaps: KnowledgeGap[]
}
```

---

## 4. Digital Guides

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/guides` | Create/update digital guide |
| GET | `/guides?property_id={id}` | Get digital guide |

### Usage

```typescript
import { createDigitalGuide, getDigitalGuide } from '@/api/guides'

// Create or update a digital guide (used after onboarding)
const guide = await createDigitalGuide(propertyId, {
  propertyName: 'My Property',
  welcome: { ... },
  checkIn: { ... },
  essentials: { ... },
  // ... other sections
})

// Get existing guide
const guide = await getDigitalGuide(propertyId)
```

### Guide Content Structure

```typescript
interface DigitalGuideContent {
  // Metadata
  propertyId: string
  propertyName: string
  propertyPhotoUrl?: string

  // Sections
  welcome?: {
    title?: string
    message?: string
    hostName?: string
    hostPhoto?: string
  }

  checkIn?: {
    time?: string           // "15:00"
    instructions?: string
    address?: {
      street?: string
      city?: string
      country?: string
      coordinates?: { lat: number; lng: number }
    }
    doorCode?: string
    keyLocation?: string
  }

  checkOut?: {
    time?: string           // "11:00"
    instructions?: string
    checklist?: string[]
  }

  essentials?: {
    wifi?: { networkName?: string; password?: string }
    parking?: string
    heating?: string
    airConditioning?: string
  }

  houseManual?: {
    appliances?: Array<{ name: string; instructions: string }>
    tips?: string[]
  }

  houseRules?: {
    rules?: string[]
    quietHours?: string
    smokingPolicy?: string
    petPolicy?: string
  }

  emergency?: {
    hostPhone?: string
    emergencyNumber?: string
    nearestHospital?: string
    nearestPharmacy?: string
  }

  local?: {
    restaurants?: Array<{ name: string; description: string; distance?: string }>
    attractions?: Array<{ name: string; description: string }>
    transport?: string
  }
}
```

---

## 5. Dashboard

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/analytics/overview` | Dashboard stats |
| GET | `/properties` | Properties with guide info |
| GET | `/escalations?status=pending` | Pending escalations |

### Usage

```typescript
import { dashboardService } from '@/api'

// Get dashboard data (combines multiple endpoints)
const stats = await dashboardService.getStats()
const properties = await dashboardService.getProperties()
const escalations = await dashboardService.getPendingEscalations()

// Toggle property enabled state
await dashboardService.toggleProperty(propertyId, false)
```

### Types

```typescript
interface DashboardStats {
  totalProperties: number
  activeProperties: number
  pendingEscalations: number
  totalQuestionsThisMonth: number
  aiResolutionRate: number
  averageConfidence: number
}

interface PropertyWithGuide extends Property {
  guideStatus: 'published' | 'draft' | 'empty'
  guideCompleteness: number
  guideSections: GuideSectionStatus[]
  guideViewsThisMonth: number
  aiQuestionsThisMonth: number
  currentBooking?: Booking
  upcomingBooking?: Booking
  hasActiveGuest: boolean
}

interface GuideSectionStatus {
  sectionId: string
  label: string
  icon: string
  hasContent: boolean
}
```

---

## 6. Escalations

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/escalations` | List escalations |
| GET | `/escalations/{id}` | Get escalation detail |
| GET | `/escalations/stats` | Escalation statistics |
| POST | `/escalations/{id}/resolve` | Resolve escalation |

### Usage

```typescript
import { escalationService } from '@/api/escalations'

// List escalations with filters
const escalations = await escalationService.list({
  status: 'pending',     // 'pending' | 'resolved' | 'expired'
  propertyId: '...',     // optional filter
})

// Get single escalation
const escalation = await escalationService.get(escalationId)

// Get stats
const stats = await escalationService.getStats()

// Resolve escalation
await escalationService.resolve(escalationId, {
  message: 'Response to guest...',
  createKnowledgeItem: true,  // Also add to knowledge base
})

// Dismiss without responding
await escalationService.dismiss(escalationId)
```

### Types

```typescript
type EscalationReason =
  | 'low_confidence'      // AI wasn't confident enough
  | 'guest_requested'     // Guest asked to speak to host
  | 'complaint'           // Detected complaint
  | 'emergency'           // Emergency keywords detected
  | 'unknown_question'    // No relevant knowledge found

type EscalationStatus = 'pending' | 'resolved' | 'expired'

interface Escalation {
  id: string
  propertyId: string
  guestSessionId: string
  guestName: string
  triggerMessageContent: string
  reason: EscalationReason
  status: EscalationStatus
  aiResponse?: string
  confidence?: number
  resolutionNotes?: string
  resolvedBy?: string
  resolvedAt?: string
  knowledgeItemCreated: boolean
  createdAt: string
  updatedAt: string
}

interface EscalationStats {
  total: number
  pending: number
  resolved: number
  expired: number
  avgResolutionTime: number  // minutes
  byReason: Record<EscalationReason, number>
}
```

---

## 7. Conversations (Host Inbox)

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/conversations` | List conversations |
| GET | `/conversations/{id}` | Get conversation with messages |
| POST | `/conversations/{id}/messages` | Send reply to guest |
| POST | `/conversations/{id}/read` | Mark as read |

### Usage

```typescript
import { conversationService } from '@/api/conversations'

// List conversations
const conversations = await conversationService.list({
  status: 'active',      // 'active' | 'escalated' | 'closed'
  propertyId: '...',     // optional filter
})

// Get conversation with full message history
const { conversation, messages } = await conversationService.get(conversationId)

// Send reply
await conversationService.sendMessage(conversationId, {
  content: 'Hello! Here is the information...',
})

// Mark as read
await conversationService.markAsRead(conversationId)
```

### Types

```typescript
interface Conversation {
  id: string
  propertyId: string
  propertyName: string
  guestName: string
  guestEmail?: string
  lastMessage: string
  lastMessageAt: string
  unreadCount: number
  hasEscalation: boolean
  status: 'active' | 'escalated' | 'closed'
  createdAt: string
}

interface Message {
  id: string
  role: 'guest' | 'ai' | 'host' | 'system'
  content: string
  confidence: number | null
  createdAt: string
}
```

---

## 8. Analytics

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/analytics/overview` | Overall stats |
| GET | `/analytics/conversations` | Conversation trends |
| GET | `/analytics/escalations` | Escalation analysis |
| GET | `/analytics/knowledge` | Knowledge base stats |

### Usage

```typescript
import { analyticsService } from '@/api/analytics'

// Get all analytics data
const analytics = await analyticsService.getAnalytics({
  propertyId: '...',     // optional, filter by property
  period: '30d',         // '7d' | '30d' | '90d'
})

// Or individual endpoints
const overview = await analyticsService.getOverview({ period: '30d' })
const conversations = await analyticsService.getConversations({ period: '30d' })
const escalations = await analyticsService.getEscalations({ period: '30d' })
const knowledge = await analyticsService.getKnowledge({ propertyId: '...' })
```

### Types

```typescript
interface AnalyticsOverview {
  totalConversations: number
  aiHandledPercent: number
  escalationRate: number
  avgConfidence: number
  topQuestions: Array<{ question: string; count: number }>
  knowledgeGaps: Array<{ question: string; count: number }>
}

interface ConversationAnalytics {
  total: number
  byStatus: Record<string, number>
  byProperty: Array<{ propertyId: string; propertyName: string; count: number }>
  trend: Array<{ date: string; count: number }>
}

interface EscalationAnalytics {
  total: number
  byReason: Record<string, number>
  avgResolutionTime: number
  trend: Array<{ date: string; count: number }>
}

interface KnowledgeAnalytics {
  totalItems: number
  byCategory: Record<string, number>
  mostUsed: Array<{ question: string; timesUsed: number }>
  leastUsed: Array<{ question: string; timesUsed: number }>
}
```

---

## 9. Settings

### Endpoints

| Method | Endpoint | Purpose | Status |
|--------|----------|---------|--------|
| GET | `/settings` | Get all settings | **Working** |
| PATCH | `/settings` | Update settings | **Working** |
| GET | `/settings/account` | Get account info | **Working** |
| GET | `/settings/billing` | Get billing info | **Partial** |
| PATCH | `/settings/profile` | Update profile | **TODO** |
| PATCH | `/settings/ai` | Update AI settings | **TODO** |
| PATCH | `/settings/notifications` | Update notifications | **TODO** |

### Usage

```typescript
import { settingsService } from '@/api/settings'

// Get settings
const settings = await settingsService.get()

// Update settings (use the main endpoint for now)
await settingsService.update({
  language: 'fr',
  timezone: 'Europe/Paris',
  notificationEmailEmergency: true,
})

// Get account info
const account = await settingsService.getAccount()
```

### Types

```typescript
interface UserSettings {
  language: string
  timezone: string
  notificationEmailEmergency: boolean
  defaultConfidenceThreshold: number
  defaultAiTone: 'friendly' | 'professional' | 'casual'
}

interface AccountInfo {
  id: string
  email: string
  name: string
  avatarUrl?: string
  createdAt: string
  totalProperties: number
  activeProperties: number
}
```

---

## 10. AI Generation

### Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/ai/generate-guide` | Generate full digital guide |
| POST | `/ai/regenerate` | Regenerate specific section |

### Usage

```typescript
import { aiService } from '@/api'

// Generate complete guide from property data
const guide = await aiService.generateGuide({
  propertyName: 'My Property',
  propertyType: 'apartment',
  address: { city: 'Paris', country: 'France' },
  amenities: ['WiFi', 'Kitchen', 'Washer'],
  // ... more property details
})

// Regenerate a specific section
const section = await aiService.regenerateSection({
  propertyId: '...',
  section: 'welcome',
  context: { hostName: 'Marie' },
})
```

---

## Common Patterns

### API Client Base

All API calls go through `@/api/client.ts`:

```typescript
import { get, post, patch, del } from '@/api/client'

// These handle:
// - Adding /v1 prefix
// - Adding auth token header
// - Error handling
// - Response unwrapping

const data = await get<ResponseType>('/endpoint')
const result = await post<ResponseType>('/endpoint', body)
const updated = await patch<ResponseType>('/endpoint', body)
await del('/endpoint')
```

### Response Wrapper

Backend responses are wrapped:

```typescript
// Backend returns:
{
  "success": true,
  "data": { ... },      // The actual data
  "meta": { ... }       // Optional pagination info
}

// Client unwraps automatically, you get just the data
```

### Error Handling

```typescript
try {
  const data = await propertyService.get(id)
} catch (error) {
  if (error.code === 'NOT_FOUND') {
    // Handle 404
  } else if (error.code === 'UNAUTHORIZED') {
    // Redirect to login
  } else {
    // Show generic error
  }
}
```

### Snake Case to Camel Case

Backend uses `snake_case`, frontend uses `camelCase`. The API services handle mapping:

```typescript
// Backend response
{ property_id: "123", check_in_time: "15:00", is_selected: true }

// Frontend receives
{ propertyId: "123", checkInTime: "15:00", isSelected: true }
```

---

## What's NOT Yet Implemented

### Backend Endpoints Needed

1. **Settings Sub-routes**
   - `PATCH /settings/profile` - Update host profile (name, avatar)
   - `PATCH /settings/ai` - Update default AI settings
   - `PATCH /settings/notifications` - Update notification preferences
   - `PATCH /settings/password` - Change password

### Frontend Services Needed

1. **Real Chat Service** - Currently using mock
   - Backend endpoint exists at `/v1/guest/chat`
   - Need to wire up in `@/api/chat.ts`

---

## File Locations

### Backend Routes
```
apps/server/routes/
├── auth.py           # Authentication
├── properties.py     # Property CRUD
├── knowledge.py      # Knowledge items
├── guest.py          # Guest-facing endpoints
├── conversations.py  # Host inbox
├── escalations.py    # Escalation management
├── analytics.py      # Analytics data
├── dashboard.py      # Dashboard aggregation
├── settings.py       # User settings
├── ai.py             # AI generation
├── guides.py         # Digital guides
├── webhooks.py       # Hospitable webhooks
└── health.py         # Health checks
```

### Frontend Services
```
apps/host-web/src/api/
├── client.ts         # Base HTTP client
├── index.ts          # Service exports
├── auth.ts           # Auth service
├── properties.ts     # Properties + knowledge
├── guides.ts         # Guides service
├── conversations.ts  # Conversations service
├── escalations.ts    # Escalations service
├── analytics.ts      # Analytics service
├── dashboard.ts      # Dashboard service
├── settings.ts       # Settings service
└── mock/             # Mock services (legacy)
```

### Frontend Types
```
apps/host-web/src/types/
├── index.ts          # Re-exports all types
├── auth.ts           # Host, LoginResult
├── property.ts       # Property, Booking
├── knowledge.ts      # KnowledgeItem, KnowledgeGap
├── guide.ts          # DigitalGuide, sections
├── escalation.ts     # Escalation types
├── dashboard.ts      # Dashboard types
├── analytics.ts      # Analytics types
├── chat.ts           # Message, Conversation
└── settings.ts       # Settings types
```
