# NEEDS Development Roadmap

> This document outlines all remaining work for the NEEDS platform, organized by priority and dependencies.

**Last Updated:** January 31, 2026

---

## Status Overview

| Component | Status | Priority |
|-----------|--------|----------|
| Auth (Hospitable OAuth) | ✅ Complete | - |
| Host Dashboard | ✅ Complete | - |
| Properties Management | ✅ Complete | - |
| Knowledge Base | ✅ Complete | - |
| Guest Chat Interface | ✅ Complete | - |
| Escalations System | ✅ Complete | - |
| Bookings & Guest Sessions | ✅ Complete | - |
| Database Models & Migrations | ✅ Complete | - |
| UI Design System | ✅ Complete | - |
| Hospitable Sync | 🟡 Backend Ready | **High** |
| AI Integration (Gemini) | ✅ Complete (needs API key) | - |
| Analytics Dashboard | ✅ Complete | - |
| Settings Page | 🟡 Partial (backend complete) | Low |
| Recommendations (Local Places) | 🟡 Backend Ready | Low |
| Billing System | 🔴 Not Started | Low |
| Email Notifications | 🔴 Not Started | Low |

---

## What's Been Built

### Backend (Python + FastAPI)

**Database Models (All Complete):**
- `Host` - Host user accounts
- `HospitableToken` - OAuth tokens
- `Property` - Vacation rental properties
- `Booking` - Guest bookings
- `GuestSession` - Chat sessions for guests
- `Message` - Chat messages
- `KnowledgeItem` - Q&A knowledge base
- `KnowledgeGap` - Unanswered questions
- `Escalation` - Issues requiring host attention
- `Session` - Host authentication sessions

**API Routes (All Complete):**
- `/api/auth/*` - OAuth, login, logout, sessions
- `/api/properties/*` - CRUD, toggle, stats
- `/api/knowledge/*` - Items and gaps management
- `/api/escalations/*` - List, detail, resolve
- `/api/chat/*` - Messages, context

**Services (All Complete):**
- `AuthService` - Authentication logic
- `PropertyService` - Property management
- `KnowledgeService` - Knowledge base operations
- `EscalationService` - Escalation handling
- `ChatService` - Message processing (mock AI)

**Integrations:**
- `HospitableClient` - OAuth + API client (ready, needs credentials)

**Migrations:**
- 4 Alembic migrations for all tables

### Frontend (React + TypeScript)

**Pages (All Complete):**
- `LoginPage` - Hospitable OAuth login
- `OAuthCallbackPage` - OAuth redirect handler
- `DashboardPage` - Overview with stats & properties
- `PropertiesPage` - All properties grid
- `PropertyDetailPage` - Knowledge base management
- `EscalationsPage` - Pending issues list
- `GuestChatPage` - Public guest chat interface

**Components (All Complete):**
- Layout: `Sidebar`, `AppLayout`
- Dashboard: `StatCard`, `PropertyCard`, `EscalationAlert`
- Property: `KnowledgeItemCard`, `KnowledgeGapCard`, `KnowledgeEditDialog`
- Escalations: `EscalationCard`, `EscalationDetailPanel`, `ResolveDialog`
- Chat: `MessageBubble`, `ChatInput`, `TypingIndicator`
- UI: `Button`, `Card`, `Badge`, `Dialog`, `Switch`, `Select`, `Avatar`, `Skeleton`

**State & Data:**
- Zustand auth store
- React Query hooks for all data fetching
- Mock services with demo data
- Full TypeScript types

**Design System:**
- Clean, professional SaaS aesthetic
- Inter font
- Neutral grays + green accent
- Subtle borders, minimal shadows

---

## Phase 1: Connect to Real Data (High Priority)

### 1.1 Hospitable Property Sync 🟡 BACKEND READY

**Status:** Backend client exists, needs API credentials from Hospitable.

**What's done:**
- `HospitableClient` with OAuth flow
- Property sync methods
- Token refresh logic

**What's needed:**
- Hospitable API credentials (waiting on approval)
- Test with real API
- Add background sync job

**Tasks remaining:**
| Task | Description |
|------|-------------|
| Get credentials | Apply for Hospitable API access |
| Test sync | Verify property fetch works |
| Background job | Scheduled sync every 6 hours |
| Webhook handler | Real-time updates (optional) |

---

### 1.2 AI Integration (Gemini) ✅ COMPLETE

**Status:** Fully implemented. Requires `GEMINI_API_KEY` environment variable.

**Implemented:**
- ✅ Gemini client (`integrations/gemini/client.py`)
- ✅ Response generation with confidence scoring
- ✅ Message classification (property_question, emergency, host_request, etc.)
- ✅ Question generation for knowledge bootstrap
- ✅ Embedding generation (768-dim vectors)
- ✅ Integration in `GuestService.send_message()`
- ✅ Auto-escalation on low confidence (<50) or emergency detection

**Files:**
- `apps/server/integrations/gemini/client.py` - Full Gemini API wrapper
- `apps/server/integrations/gemini/prompts.py` - Prompt templates
- `apps/server/integrations/gemini/mock.py` - Mock for testing
- `apps/server/services/guest.py` - Uses Gemini in `send_message()`

**Environment Variables:**
```
GEMINI_API_KEY=your_api_key
```

**To Enable:**
1. Get Gemini API key from Google AI Studio
2. Add `GEMINI_API_KEY=xxx` to `apps/server/.env`
3. Restart server - AI will automatically activate

---

## Phase 2: Host Experience (Medium Priority)

### 2.1 Analytics Dashboard ✅ COMPLETE (Backend)

**Status:** Backend API fully implemented. Frontend page needs UI work.

**Implemented Endpoints:**
- `GET /v1/analytics/overview` - Dashboard stats (total_conversations, ai_handled_percent, escalation_rate, avg_confidence, top_questions, knowledge_gaps)
- `GET /v1/analytics/conversations` - Conversation stats by day and property
- `GET /v1/analytics/escalations` - Escalation stats by reason, avg resolution time
- `GET /v1/analytics/knowledge` - Knowledge base stats (total, answered, by_category, most_used)

**Files:**
- `apps/server/routes/analytics.py` - All analytics endpoints implemented

**Remaining:**
- Frontend charts and visualization components

---

### 2.2 Settings Page ⚙️ MEDIUM

**Status:** Not started. Page exists as placeholder.

**Settings to include:**
| Setting | Description |
|---------|-------------|
| Profile | Name, email, avatar |
| Language | UI language preference |
| Timezone | For date/time display |
| Notifications | Email preferences |
| AI tone | Default response style |

**Tasks:**
| Task | Description | Files to Create |
|------|-------------|-----------------|
| Settings page | Main settings view | `pages/SettingsPage.tsx` |
| Profile form | Edit profile info | `components/settings/ProfileForm.tsx` |
| Preferences | Toggle settings | `components/settings/Preferences.tsx` |

---

## Phase 3: Enhanced Features (Low Priority)

### 3.1 Recommendations System 🗺️ LOW

Local restaurant/attraction suggestions for guests.

### 3.2 Billing System 💳 LOW

Stripe integration for $19/property/month billing.

### 3.3 Email Notifications 📧 LOW

Email alerts for escalations, emergencies, summaries.

---

## Phase 4: Polish & Scale (Future)

- WebSocket for real-time chat
- Push notifications
- Multi-language support (French, German, Spanish, Italian)
- Mobile apps (React Native)
- Llama AI fallback
- Learning from escalation resolutions

---

## Recommended Next Steps

```
1. Get Hospitable API credentials
   └── Apply/wait for approval

2. Implement Gemini AI integration
   └── Replace mock responder with real AI

3. Test end-to-end flow
   └── Login → Create knowledge → Guest chat → Escalation

4. Build Analytics page
   └── Show hosts the value

5. Build Settings page
   └── Account management
```

---

## Quick Start Commands

```bash
# Backend
cd /Users/gmoulinier/NEEDS/backend
source venv/bin/activate
uvicorn app.main:app --reload

# Frontend
cd /Users/gmoulinier/NEEDS/frontend
npm run dev

# Database migrations
cd /Users/gmoulinier/NEEDS/backend
alembic upgrade head
```

---

## Repository

**GitHub:** https://github.com/twentyseventhllc/Needs

**Recent commits:**
- `0f1139a` - Add complete backend and frontend implementation
- `b04976a` - Redesign dashboard with clean, professional SaaS aesthetic
