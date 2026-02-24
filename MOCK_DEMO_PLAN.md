# NEEDS Full Mock Demo Implementation Plan

> **Goal**: Build a complete working demo with mock data where Host and Guest flows work end-to-end, connected through the real backend with Gemini AI integration.

---

## Current State Assessment

### What Exists
| Component | Status | Notes |
|-----------|--------|-------|
| Host-web frontend | ✅ Built | Uses mock services (not connected to backend) |
| Guest-web frontend | ✅ Built | Chat uses real backend, rest uses mocks |
| Backend API | ✅ Built | Routes exist but need verification |
| Database models | ✅ Built | PostgreSQL with all models |
| Migrations | ✅ Built | 9 migration files ready |
| Webhook handlers | ✅ Built | Ready for Hospitable |
| Mock data | ✅ Exists | In host-web/src/api/mock/mockData.ts |
| Gemini client | ✅ Exists | In integrations/gemini/ |

### What's Broken/Missing
| Issue | Location | Fix Required |
|-------|----------|--------------|
| TypeScript errors | host-web, guest-web | React 18/19 type mismatch |
| Missing MOCK_USERS export | host-web/api/mock | Add export |
| Missing types | @/types/template | Create file |
| Frontend not calling backend | api/index.ts | Switch to real services |
| No database seed script | apps/server | Create seed script |
| Gemini not wired to chat | services/chat.py | Connect Gemini client |

---

## Phase 0: Environment Setup
**Time estimate: 15 min**

### 0.1 Start Docker Services
```bash
cd C:\Users\47486\Documents\Needs
docker-compose up -d
```

### 0.2 Verify Services
- PostgreSQL on port 5432
- Redis on port 6379

### 0.3 Install Backend Dependencies
```bash
cd apps/server
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 0.4 Run Migrations
```bash
cd apps/server
alembic upgrade head
```

### 0.5 Install Frontend Dependencies
```bash
cd apps/host-web && pnpm install
cd ../guest-web && pnpm install
```

---

## Phase 1: Fix TypeScript Errors
**Time estimate: 30 min**

### 1.1 Fix React Version Mismatch

**Root cause**: Root package.json uses React 19, apps use React 18, causing @types/react conflicts.

**Solution A** (Recommended): Add overrides to both apps' package.json:
```json
{
  "overrides": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0"
  }
}
```

**Solution B**: Upgrade apps to React 19 (more work, may break things)

### 1.2 Fix Missing MOCK_USERS Export
**File**: `apps/host-web/src/api/mock/mockData.ts`
```typescript
export const MOCK_USERS = [mockHost]
```

### 1.3 Fix Missing Template Types
**Create file**: `apps/host-web/src/types/template.ts`
```typescript
export interface TemplateCategory {
  id: string
  name: string
  description: string
}

export interface Template {
  id: string
  categoryId: string
  name: string
  description: string
  content: Record<string, unknown>
}
```

**Create file**: `apps/guest-web/src/types/template.ts` (same content)

### 1.4 Fix Type Mismatches in Services
- `apps/host-web/src/api/real/dashboardService.ts`: Remove PropertyWithGuide, GuideSectionStatus imports
- `apps/host-web/src/api/dashboard.ts`: Fix PropertyWithBooking type
- `apps/host-web/src/api/real/authService.ts`: Remove airbnbUserId from Host type
- `apps/host-web/src/api/real/propertyService.ts`: Remove airbnbListingId

### 1.5 Verify Fixes
```bash
cd apps/host-web && pnpm typecheck
cd ../guest-web && pnpm typecheck
```

---

## Phase 2: Database Seeding
**Time estimate: 20 min**

### 2.1 Create Seed Script
**Create file**: `apps/server/scripts/seed_mock_data.py`

```python
"""
Seed database with mock data for demo.

IMPORTANT: Run from apps/server directory with PYTHONPATH=.
  cd apps/server
  set PYTHONPATH=.
  python scripts/seed_mock_data.py
"""
import asyncio
from datetime import datetime, time, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select
from core.database import AsyncSessionLocal
from models import Host, Property, Booking, GuestSession, KnowledgeItem

async def seed():
    async with AsyncSessionLocal() as db:
        # Check if already seeded
        existing = await db.execute(select(Host).limit(1))
        if existing.scalar_one_or_none():
            print("Database already seeded")
            return

        # Create mock host
        host = Host(
            id=uuid4(),
            hospitable_user_id="mock-hosp-user-001",
            email="marie.dupont@example.com",
            name="Marie Dupont",
            avatar_url="https://api.dicebear.com/7.x/avataaars/svg?seed=Marie",
            language="fr",
            timezone="Europe/Paris",
        )
        db.add(host)
        await db.flush()

        # Create mock property
        # NOTE: check_in_time and check_out_time are Time objects, not strings
        prop = Property(
            id=uuid4(),
            host_id=host.id,
            hospitable_property_id="mock-hosp-prop-001",
            name="Cozy Parisian Studio",
            display_name="Le Petit Nid",
            description="A charming studio in the heart of Le Marais",
            property_type="apartment",
            address_street="15 Rue des Rosiers",
            address_city="Paris",
            address_state="Île-de-France",
            address_country="France",
            address_postal_code="75004",
            latitude=48.8566,
            longitude=2.3522,
            bedrooms=1,
            bathrooms=1,
            max_guests=2,
            check_in_time=time(15, 0),   # 15:00 as time object
            check_out_time=time(11, 0),  # 11:00 as time object
            check_in_instructions="Use the code 1234 at the main entrance. The apartment is on the 3rd floor.",
            check_out_instructions="Leave keys on the table. Please strip the beds.",
            photo_url="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400",
            guest_link_code="PARIS001",
            is_selected=True,
            status="activated",
            digital_guide={
                "propertyName": "Le Petit Nid",
                "propertyPhotoUrl": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
                "checkIn": {
                    "time": "15:00",
                    "instructions": "Use the code 1234 at the main entrance. The apartment is on the 3rd floor.",
                    "address": {
                        "street": "15 Rue des Rosiers",
                        "city": "Paris",
                        "country": "France"
                    }
                },
                "checkOut": {
                    "time": "11:00",
                    "instructions": "Leave keys on the table. Please strip the beds."
                },
                "wifi": {
                    "networkName": "LePetitNid_Guest",
                    "password": "Welcome2024"
                },
                "houseRules": ["No smoking", "No parties", "Quiet hours 10pm-8am"],
                "amenities": ["WiFi", "Kitchen", "Heating", "Washer", "Iron", "Hair dryer"]
            }
        )
        db.add(prop)
        await db.flush()

        # Create knowledge items
        # NOTE: KnowledgeItem uses 'category' field, no 'is_approved' field
        knowledge_items = [
            KnowledgeItem(
                property_id=prop.id,
                category="critical",  # Critical category for essential info
                question="What is the WiFi password?",
                answer="The WiFi network is 'LePetitNid_Guest' and the password is 'Welcome2024'",
            ),
            KnowledgeItem(
                property_id=prop.id,
                category="critical",
                question="How do I check in?",
                answer="Use the code 1234 at the main entrance. Take the elevator to the 3rd floor. The apartment is on the left.",
            ),
            KnowledgeItem(
                property_id=prop.id,
                category="critical",
                question="What is the door code?",
                answer="The door code is 1234. Enter it on the keypad to the right of the main entrance.",
            ),
            KnowledgeItem(
                property_id=prop.id,
                category="amenity",
                question="Is there a washer?",
                answer="Yes, there is a washer in the bathroom. Detergent is under the sink. Use program 3 for regular wash.",
            ),
            KnowledgeItem(
                property_id=prop.id,
                category="amenity",
                question="How does the heating work?",
                answer="The heating is controlled by the thermostat in the living room. Set your desired temperature and it will adjust automatically.",
            ),
            KnowledgeItem(
                property_id=prop.id,
                category="local",
                question="Where is the nearest grocery store?",
                answer="The nearest grocery store is Carrefour City at 23 Rue des Francs Bourgeois, about 2 minutes walk. Open 8am-10pm daily.",
            ),
        ]
        for item in knowledge_items:
            db.add(item)

        # Create mock booking (current guest)
        today = datetime.now(timezone.utc).date()
        booking = Booking(
            id=uuid4(),
            property_id=prop.id,
            hospitable_booking_id="mock-hosp-book-001",
            guest_name="John Smith",
            guest_email="john.smith@example.com",
            guest_count=2,
            source_platform="airbnb",
            check_in_date=today,
            check_out_date=today + timedelta(days=3),
            status="confirmed",
        )
        db.add(booking)
        await db.flush()

        # Create guest session
        guest_session = GuestSession(
            id=uuid4(),
            property_id=prop.id,
            booking_id=booking.id,
            access_code="PARIS001",
            status="active",
            expires_at=datetime.combine(
                today + timedelta(days=4),
                datetime.max.time(),
                tzinfo=timezone.utc
            ),
        )
        db.add(guest_session)

        await db.commit()
        print("=" * 50)
        print("Mock data seeded successfully!")
        print("=" * 50)
        print(f"  Host: {host.email}")
        print(f"  Property: {prop.name}")
        print(f"  Guest Link Code: {prop.guest_link_code}")
        print(f"  Guest Access Code: {guest_session.access_code}")
        print(f"  Knowledge Items: {len(knowledge_items)}")
        print("=" * 50)
        print("Guest can access: http://localhost:3001/PARIS001")
        print("=" * 50)

if __name__ == "__main__":
    asyncio.run(seed())
```

### 2.2 Run Seed Script
```bash
cd apps/server
python scripts/seed_mock_data.py
```

---

## Phase 3: Backend Verification
**Time estimate: 20 min**

### 3.1 Start Backend Server
```bash
cd apps/server
uvicorn main:app --reload --port 8000
```

### 3.2 Test Key Endpoints
```bash
# Health check
curl http://localhost:8000/v1/health

# Get guide (public)
curl http://localhost:8000/v1/guest/guide/PARIS001

# Get property (public)
curl http://localhost:8000/v1/guest/property/PARIS001
```

### 3.3 Verify Gemini Integration
**File**: `apps/server/services/chat.py`

Ensure chat service uses Gemini client:
- Check import: `from integrations.gemini import gemini_client`
- Verify `send_message` calls Gemini for AI response
- Fallback to mock response if no API key

---

## Phase 4: Wire Host-Web to Backend
**Time estimate: 45 min**

### 4.1 Update API Configuration
**File**: `apps/host-web/vite.config.ts`

Add proxy to backend (rewrites /api/* to /v1/*):
```typescript
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, '/v1')
    }
  }
}
```

### 4.2 Create Real Dashboard Service
**File**: `apps/host-web/src/api/real/dashboardService.ts`

Wire to:
- `GET /api/properties` - List properties
- `GET /api/analytics/dashboard` - Dashboard stats
- `GET /api/escalations` - Pending escalations

### 4.3 Create Real Property Service
**File**: `apps/host-web/src/api/real/propertyService.ts`

Wire to:
- `GET /api/properties/{id}` - Property details
- `GET /api/properties/{id}/knowledge` - Knowledge items
- `PUT /api/properties/{id}` - Update property

### 4.4 Update Service Exports
**File**: `apps/host-web/src/api/index.ts`

Option A: Keep mock for now (faster demo):
```typescript
// For demo: use mock services
export * from './mock/authService'
// ...
```

Option B: Wire to real backend:
```typescript
import { realAuthService } from './real/authService'
import { realDashboardService } from './real/dashboardService'
// ...
export const authService = realAuthService
```

### 4.5 Mock Authentication for Demo
Since we're not using Hospitable OAuth for demo, create simple mock auth:
- Store host ID in localStorage
- Bypass OAuth flow
- Return mock host data

---

## Phase 5: Wire Guest-Web to Backend
**Time estimate: 30 min**

### 5.1 Update Vite Config
**File**: `apps/guest-web/vite.config.ts`

Add proxy (rewrites /api/* to /v1/*):
```typescript
server: {
  port: 3001,
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, '/v1')
    }
  }
}
```

### 5.2 Update Chat Service
**File**: `apps/guest-web/src/services/real/chatService.ts`

Already calls real backend - verify endpoints match:
- `GET /api/guest/guide/{code}` ✓
- `POST /api/guest/chat/{code}` → Should be `POST /api/guest/chat` with session

### 5.3 Create Guest Flow
The guest flow should be:
1. Guest visits `localhost:3001/{accessCode}`
2. Frontend calls `GET /api/guest/property/{code}`
3. Guest sees property info, enters access code
4. Frontend calls `POST /api/guest/login`
5. Guest authenticated, can chat

### 5.4 Update Guest App Routes
**File**: `apps/guest-web/src/App.tsx`

Ensure routes match the flow:
```typescript
<Route path="/:code" element={<GuestEntryPage />} />
<Route path="/:code/guide" element={<GuestGuidePage />} />
<Route path="/:code/chat" element={<GuestChatPage />} />
```

---

## Phase 6: Gemini AI Integration
**Time estimate: 30 min**

### 6.1 Verify Gemini Client
**File**: `apps/server/integrations/gemini/client.py`

Check implementation:
- Uses `GEMINI_API_KEY` from settings
- Has `generate_response(prompt, context)` method
- Returns AI response text

### 6.2 Update Chat Service
**File**: `apps/server/services/chat.py`

Ensure AI responses use property knowledge:
```python
async def send_message(self, session: GuestSession, message: str) -> ChatResponse:
    # 1. Get property knowledge items
    knowledge = await self._get_relevant_knowledge(session.property_id, message)

    # 2. Build prompt with context
    prompt = self._build_prompt(message, knowledge, session)

    # 3. Call Gemini
    response = await gemini_client.generate(prompt)

    # 4. Store message and return
    ...
```

### 6.3 Test AI Chat
```bash
curl -X POST http://localhost:8000/v1/guest/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is the WiFi password?"}'
```

---

## Phase 7: End-to-End Testing
**Time estimate: 30 min**

### 7.1 Start All Services
```bash
# Terminal 1: Database
docker-compose up -d

# Terminal 2: Backend
cd apps/server && uvicorn main:app --reload --port 8000

# Terminal 3: Host Web
cd apps/host-web && pnpm dev

# Terminal 4: Guest Web
cd apps/guest-web && pnpm dev
```

### 7.2 Test Host Flow
1. Open http://localhost:3000
2. Login (mock auth)
3. See dashboard with properties
4. Click property → see details
5. See guest access code

### 7.3 Test Guest Flow
1. Open http://localhost:3001/PARIS001
2. See property info
3. Enter access code
4. View guide
5. Chat with AI
6. Ask "What is the WiFi password?"
7. Verify AI responds with correct info

### 7.4 Verify Data Flow
- [ ] Host sees property in dashboard
- [ ] Guest link code works
- [ ] Guest can authenticate
- [ ] AI chat returns knowledge-based answers
- [ ] Messages are stored in database

---

## Success Criteria

**Demo is complete when:**

1. **Host can login** and see dashboard with mock property
2. **Host can view property details** and guest access code
3. **Guest can access via link** (localhost:3001/PARIS001)
4. **Guest can authenticate** with access code
5. **Guest can view digital guide** with property info
6. **Guest can chat with AI** and get knowledge-based responses
7. **AI uses Gemini** (or mock if no API key)
8. **No TypeScript errors** in either frontend
9. **Backend runs without errors**

---

## Files to Create/Modify Summary

### Create:
- `apps/server/scripts/seed_mock_data.py`
- `apps/host-web/src/types/template.ts`
- `apps/guest-web/src/types/template.ts`

### Modify:
- `apps/host-web/package.json` (add overrides)
- `apps/guest-web/package.json` (add overrides)
- `apps/host-web/vite.config.ts` (add proxy)
- `apps/guest-web/vite.config.ts` (add proxy)
- `apps/host-web/src/api/mock/mockData.ts` (add MOCK_USERS)
- `apps/host-web/src/api/index.ts` (service selection)
- `apps/guest-web/src/api/index.ts` (service selection)
- Various type fixes in real services

---

## Estimated Total Time: 3-4 hours

This plan is designed for execution with Ralph Loop, which will:
1. Execute each phase sequentially
2. Verify success before moving on
3. Fix issues as they arise
4. Run tests after each phase
5. Report completion status
