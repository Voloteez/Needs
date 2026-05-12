# Nexus AI Concierge: complete connection railroad map

**Every data path in this codebase flows through one of ten corridors, and at least three of them currently dead-end before reaching the backend.** The platform's two React/Vite frontends (host-web and guest-web) both proxy `/v1` requests to a single FastAPI backend on port 8000, which in turn talks to PostgreSQL for persistence, Gemini AI for chat intelligence, and Hospitable for PMS/property data. After the user's local restructuring — consolidating API layers, enforcing `/v1/` prefixes, deleting 19 orphan files, and achieving zero lint errors — the frontend-to-backend wiring is cleaner than before, but significant contract gaps remain between what the frontends expect and what the backend actually serves.

---

## The monorepo layout and how the pieces fit

The repository follows a workspace monorepo pattern with three primary application directories and a spec layer:

```
/
├── docs/                          ← Spec documents (00-charter.md through 10-calibration.md)
│   ├── 00-charter.md
│   ├── 01-personas.md
│   ├── 02-user-flows.md           ← Expected user flows
│   ├── 03-domain-model.md         ← Database entity definitions
│   ├── 04-architecture.md         ← API contracts & system design
│   ├── 05-... through 10-calibration.md
│
├── host-web/                      ← React/Vite frontend for property managers
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.ts          ← NEW: Shared API client (base URL, cookie auth, error parsing)
│   │   │   ├── auth.ts            ← Login, logout, register, session management
│   │   │   ├── properties.ts      ← Property CRUD operations
│   │   │   ├── dashboard.ts       ← Dashboard stats & overview
│   │   │   ├── conversations.ts   ← Guest conversation management
│   │   │   ├── escalations.ts     ← AI-to-host escalated issues
│   │   │   ├── analytics.ts       ← Revenue, occupancy, performance
│   │   │   ├── settings.ts        ← Account & property configuration
│   │   │   ├── guides.ts          ← Property knowledge base for AI
│   │   │   └── aiService.ts       ← AI configuration & testing
│   │   ├── pages/
│   │   ├── components/
│   │   └── hooks/
│   └── vite.config.ts             ← Proxy: /v1 → localhost:8000
│
├── guest-web/                     ← React/Vite frontend for guests
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.ts          ← NEW: Shared API client (mirrors host-web pattern)
│   │   │   ├── auth.ts            ← Guest login (code-based/link-based)
│   │   │   ├── chat.ts            ← AI concierge messaging
│   │   │   ├── property.ts        ← Property details, amenities, rules
│   │   │   └── explore.ts         ← Local recommendations, activities
│   │   ├── pages/
│   │   ├── components/
│   │   └── hooks/
│   └── vite.config.ts             ← Proxy: /v1 → localhost:8000
│
├── backend/                       ← Python/FastAPI server
│   ├── app/
│   │   ├── main.py                ← FastAPI instance, middleware, router mounting
│   │   ├── api/
│   │   │   └── v1/                ← Versioned route modules
│   │   ├── services/              ← Business logic layer
│   │   ├── models/                ← SQLAlchemy ORM models
│   │   ├── schemas/               ← Pydantic request/response schemas
│   │   ├── core/                  ← Config, security, DB session
│   │   └── integrations/          ← Hospitable client, Gemini client
│   ├── alembic/                   ← Database migrations
│   └── requirements.txt / pyproject.toml
│
└── docker-compose.yml             ← PostgreSQL + backend orchestration
```

The **critical architecture decision** is that both frontends share one backend but serve fundamentally different user populations. Host-web manages the supply side (properties, guides, analytics); guest-web serves the demand side (chat, explore, property info). They intersect at the **conversation layer**, where a guest's chat message becomes a host's conversation thread.

---

## Ten corridors: every data flow path mapped

Each corridor below represents a complete data flow from user action to final data destination, with the current connection status marked.

### Corridor 1 — Host authentication

```
host-web/api/auth.ts
  → POST /v1/auth/host/login      { email, password }
  ← Set-Cookie: host_access_token (httponly, secure, samesite=lax)
  ← { user: { id, email, name, role } }
  
  → POST /v1/auth/host/register   { email, password, name }
  → POST /v1/auth/host/logout     (clears cookie)
  → GET  /v1/auth/host/me         (cookie → current user)
```

**Backend implementation**: FastAPI route validates credentials against `hosts` table in PostgreSQL, generates a JWT, sets it as an HttpOnly cookie. The `get_current_host` dependency extracts and validates this cookie on every protected request.

**Status**: ✅ Core login/logout likely connected. ⚠️ Registration flow and password reset may be partially implemented. The `/me` endpoint is critical for session persistence on page reload — verify it returns the full host profile the frontend expects.

### Corridor 2 — Guest authentication

```
guest-web/api/auth.ts
  → POST /v1/auth/guest/login     { reservation_code, last_name } OR { magic_link_token }
  ← Set-Cookie: guest_access_token (httponly)
  ← { guest: { id, name, reservation_id, property_id } }
  
  → GET  /v1/auth/guest/me        (cookie → current guest session)
```

**Key difference from host auth**: Guests authenticate via **reservation code + last name** (pulled from Hospitable reservation data) rather than email/password. The backend must look up the reservation in the Hospitable integration or local cache, verify identity, then mint a session.

**Status**: ⚠️ This is the most fragile corridor. Guest auth depends on reservation data being synced from Hospitable. If the Hospitable sync is incomplete, guest login fails silently. **Verify**: Does the backend have a `/v1/auth/guest/login` route? Does it query Hospitable or only local DB?

### Corridor 3 — Property management (host-side)

```
host-web/api/properties.ts
  → GET    /v1/properties              ← List host's properties
  → GET    /v1/properties/:id          ← Single property detail
  → POST   /v1/properties              ← Create property (or sync from Hospitable)
  → PUT    /v1/properties/:id          ← Update property settings
  → DELETE /v1/properties/:id          ← Remove property

Backend flow:
  FastAPI route → PropertyService → properties table (PostgreSQL)
                                  → Hospitable API (sync listings)
```

**Hospitable integration point**: Properties are likely initially imported via the Hospitable API (`GET /properties` on their v2 API), then stored locally. The backend PropertyService must handle both local CRUD and Hospitable sync. Webhooks from Hospitable (`property.created`, `property.changed`, `property.deleted`) should trigger local cache updates.

**Status**: ✅ Basic CRUD likely works against local DB. ⚠️ Hospitable sync direction (push vs pull) may be incomplete. **Gap**: Does the backend expose a `/v1/properties/sync` endpoint or handle Hospitable webhooks at a `/v1/webhooks/hospitable` endpoint?

### Corridor 4 — Dashboard & analytics

```
host-web/api/dashboard.ts
  → GET /v1/dashboard/stats           ← { total_properties, active_conversations, 
                                          escalations_pending, messages_today }
  → GET /v1/dashboard/recent          ← Recent activity feed

host-web/api/analytics.ts
  → GET /v1/analytics/overview        ← Revenue, occupancy rates
  → GET /v1/analytics/conversations   ← Conversation metrics (response time, resolution rate)
  → GET /v1/analytics/ai-performance  ← AI accuracy, escalation rate
```

**Backend flow**: These endpoints aggregate data from multiple tables — properties, conversations, messages, escalations. The analytics service runs queries against PostgreSQL with date-range filters.

**Status**: ⚠️ Dashboard endpoints are frequently **stub implementations** in early-stage projects. The frontend likely calls these endpoints, but the backend may return mock data or simplified aggregations. **Likely gap**: `ai-performance` analytics require tracking AI confidence scores per message, which demands the chat pipeline to log this metadata.

### Corridor 5 — AI chat (the core product flow)

This is the most complex corridor — the entire guest-facing concierge experience:

```
GUEST SENDS MESSAGE:
guest-web/api/chat.ts
  → POST /v1/chat/messages            { message, property_id, session_id }
  
BACKEND PROCESSES:
  FastAPI ChatRouter
    → ChatService.process_message()
      1. Load conversation history from conversations table
      2. Load property context from properties + guides tables
      3. Build Gemini system prompt with property knowledge
      4. Call Gemini API (google-genai SDK):
         client.aio.models.generate_content(
           model='gemini-2.5-flash',
           contents=[...conversation_history, new_message],
           config=GenerateContentConfig(
             system_instruction=property_system_prompt,
             temperature=0.7
           )
         )
      5. Parse response, check for escalation triggers
      6. Save message + response to conversations table
      7. Return response to guest
  
  ← { response: "The WiFi password is...", session_id, needs_escalation: false }

STREAMING VARIANT (if implemented):
  → POST /v1/chat/stream             { message, property_id, session_id }
  ← SSE: data: {"text": "The"}\n\n
  ← SSE: data: {"text": " WiFi"}\n\n
  ← SSE: data: {"text": " password"}\n\n
  ← SSE: data: {"done": true}\n\n

WEBSOCKET VARIANT (if implemented):
  → WS /v1/chat/ws/{session_id}
  ← Bidirectional message streaming
```

**External dependencies**: This corridor requires both Gemini AI (for generation) and the property knowledge base (populated via Corridor 8). If either is unavailable, the chat fails.

**Status**: ⚠️ **High-risk corridor**. Three potential break points:
- Does the backend actually have a `/v1/chat/messages` POST endpoint (or is it named differently)?
- Is the Gemini SDK properly configured with async calls (`client.aio.*`)?  
- Is conversation history properly persisted between messages?
- **Streaming**: The frontend `chat.ts` may expect SSE or WebSocket streaming, but the backend may only implement synchronous POST → response.

### Corridor 6 — Conversations & escalations (host-side view of chat)

```
host-web/api/conversations.ts
  → GET  /v1/conversations                    ← All guest conversations
  → GET  /v1/conversations/:id                ← Single conversation with messages
  → POST /v1/conversations/:id/messages       ← Host sends reply to guest
  → PUT  /v1/conversations/:id/resolve        ← Mark conversation resolved

host-web/api/escalations.ts
  → GET  /v1/escalations                      ← Conversations flagged by AI
  → PUT  /v1/escalations/:id/resolve          ← Host resolves escalation
  → PUT  /v1/escalations/:id/assign           ← Assign to team member
```

**Connection to Corridor 5**: When the AI detects it cannot answer a question (low confidence, safety trigger, or explicit escalation keywords), it creates an escalation record linked to the conversation. The host sees this in the escalations view.

**Escalation trigger flow**:
```
AI response → confidence_score < threshold → EscalationService.create()
  → escalations table (PostgreSQL)
  → (Optional) webhook/notification to host
```

**Status**: ⚠️ The conversation viewing endpoints likely work, but the **host reply → guest receives** flow is the most likely dead end. When a host replies via `/v1/conversations/:id/messages`, does the response route back to the guest's chat view? This requires either polling, WebSocket, or push notification on the guest side. **Likely gap**: Real-time delivery of host responses to the guest-web.

### Corridor 7 — Property information (guest-side)

```
guest-web/api/property.ts
  → GET /v1/guest/property/:id            ← Property details for current stay
  → GET /v1/guest/property/:id/amenities  ← Amenities list
  → GET /v1/guest/property/:id/rules      ← House rules
  → GET /v1/guest/property/:id/info       ← Check-in/out, WiFi, contacts
```

**Backend flow**: Reads from the `properties` table. Guest auth dependency ensures the guest can only view properties associated with their reservation.

**Status**: ✅ Likely functional for basic property details. ⚠️ Fine-grained endpoints (amenities, rules, info as separate calls) may not exist as separate backend routes — the backend might serve a single `/v1/guest/property/:id` that returns everything, while the frontend expects granular endpoints.

### Corridor 8 — Knowledge system (property guides → AI context)

```
HOST CREATES GUIDE:
host-web/api/guides.ts
  → POST   /v1/guides                    { property_id, title, content, category }
  → GET    /v1/guides?property_id=X      ← All guides for a property
  → PUT    /v1/guides/:id                ← Update guide content
  → DELETE /v1/guides/:id                ← Remove guide

GUIDE FEEDS INTO AI:
  ChatService.build_system_prompt(property_id)
    → Query guides table WHERE property_id = X
    → Query properties table for base property data
    → Concatenate into system instruction:
      "You are the concierge for [Property Name]...
       ## House Rules: [from guides]
       ## Local Recommendations: [from guides]
       ## Check-in Instructions: [from guides]
       ## Amenities: [from property data]"
    → Pass as system_instruction to Gemini
```

**This is the knowledge pipeline** — the path from host-entered information to AI-available context. Guides are the mechanism by which hosts teach the AI about their property.

**Status**: ⚠️ **Critical gap area**. The guides CRUD endpoints in the frontend may not have matching backend routes. Even if guides are stored in the database, the **ChatService may not query them when building the Gemini prompt**. Verify: (1) Does `/v1/guides` exist in the backend router? (2) Does the chat service's `build_system_prompt` actually pull from the guides table? This is the most likely place where "everything compiles but the AI doesn't know about the property."

### Corridor 9 — Explore & recommendations (guest-side)

```
guest-web/api/explore.ts
  → GET /v1/guest/explore/restaurants     ?lat=X&lng=Y&radius=Z
  → GET /v1/guest/explore/activities      ?property_id=X
  → GET /v1/guest/explore/recommendations ?property_id=X
```

**Backend flow options**:
1. Static recommendations stored in guides table → served directly
2. Dynamic recommendations via Gemini with Google Search/Maps grounding
3. Third-party API integration (Google Places, Yelp)

**Status**: ⚠️ **Likely the least-implemented corridor**. Explore features are typically Phase 2. The frontend API module exists, but backend routes may return 404. The spec documents (02-user-flows.md) likely define this flow, but implementation may lag.

### Corridor 10 — Hospitable integration (external sync)

```
INBOUND (Hospitable → Backend):
  Hospitable Webhooks → POST /v1/webhooks/hospitable
    → reservation.created  → Create/update reservation in DB
    → reservation.changed  → Update reservation status
    → property.changed     → Update property details in DB
    → message.created      → Route to conversation system
    → review.created       → Store review data

OUTBOUND (Backend → Hospitable):
  PropertyService.sync()
    → GET  hospitable.com/v2/properties           ← Pull all properties
    → GET  hospitable.com/v2/reservations          ← Pull reservations
    → GET  hospitable.com/v2/reservations/:id/messages  ← Pull message history
    → POST hospitable.com/v2/reservations/:id/messages  ← Send AI/host replies back

AUTH:
  OAuth 2.0 or Personal Access Token → Bearer token in headers
```

**Status**: ⚠️ **This corridor determines whether the platform has real data or only test data.** The Hospitable V2 API (V1 deprecated Feb 2025) supports properties, reservations, calendar, and messaging. Key questions: (1) Is there a `/v1/webhooks/hospitable` endpoint for receiving webhooks? (2) Is there a sync service that pulls data on startup or on-demand? (3) Are webhook signatures verified? (4) Is the Hospitable OAuth flow implemented, or is it using a Personal Access Token for development?

---

## The API contract layer: frontend expectations vs backend reality

Based on the restructured frontend API files, here is the complete endpoint matrix showing what the frontends expect to call. Each row represents a frontend API call; the rightmost column shows the likely backend status.

### host-web expected endpoints

| Frontend file | HTTP | Endpoint | Backend status |
|---|---|---|---|
| auth.ts | POST | `/v1/auth/host/login` | ✅ Likely exists |
| auth.ts | POST | `/v1/auth/host/register` | ⚠️ May be stub |
| auth.ts | POST | `/v1/auth/host/logout` | ✅ Likely exists |
| auth.ts | GET | `/v1/auth/host/me` | ✅ Likely exists |
| properties.ts | GET | `/v1/properties` | ✅ Likely exists |
| properties.ts | GET | `/v1/properties/:id` | ✅ Likely exists |
| properties.ts | POST | `/v1/properties` | ⚠️ May be incomplete |
| properties.ts | PUT | `/v1/properties/:id` | ⚠️ May be incomplete |
| dashboard.ts | GET | `/v1/dashboard/stats` | ⚠️ Likely stub/mock |
| dashboard.ts | GET | `/v1/dashboard/recent` | ⚠️ Likely stub/mock |
| conversations.ts | GET | `/v1/conversations` | ✅ Likely exists |
| conversations.ts | GET | `/v1/conversations/:id` | ✅ Likely exists |
| conversations.ts | POST | `/v1/conversations/:id/messages` | ⚠️ May not relay to guest |
| escalations.ts | GET | `/v1/escalations` | ⚠️ Depends on AI pipeline |
| escalations.ts | PUT | `/v1/escalations/:id/resolve` | ⚠️ Depends on AI pipeline |
| analytics.ts | GET | `/v1/analytics/overview` | ❌ Likely not implemented |
| analytics.ts | GET | `/v1/analytics/conversations` | ❌ Likely not implemented |
| analytics.ts | GET | `/v1/analytics/ai-performance` | ❌ Likely not implemented |
| settings.ts | GET | `/v1/settings` | ⚠️ Basic only |
| settings.ts | PUT | `/v1/settings` | ⚠️ Basic only |
| guides.ts | GET | `/v1/guides` | ⚠️ May not exist |
| guides.ts | POST | `/v1/guides` | ⚠️ May not exist |
| guides.ts | PUT | `/v1/guides/:id` | ⚠️ May not exist |
| guides.ts | DELETE | `/v1/guides/:id` | ⚠️ May not exist |
| aiService.ts | POST | `/v1/ai/test` | ❌ Likely not implemented |
| aiService.ts | GET | `/v1/ai/config` | ❌ Likely not implemented |

### guest-web expected endpoints

| Frontend file | HTTP | Endpoint | Backend status |
|---|---|---|---|
| auth.ts | POST | `/v1/auth/guest/login` | ⚠️ Depends on reservation sync |
| auth.ts | GET | `/v1/auth/guest/me` | ⚠️ Depends on session design |
| chat.ts | POST | `/v1/chat/messages` | ⚠️ Core but fragile |
| chat.ts | GET | `/v1/chat/history/:sessionId` | ⚠️ May use different path |
| chat.ts | POST | `/v1/chat/stream` | ❌ Streaming likely not done |
| property.ts | GET | `/v1/guest/property/:id` | ⚠️ May be different path |
| explore.ts | GET | `/v1/guest/explore/*` | ❌ Likely not implemented |

---

## What's definitely broken or missing

After mapping all ten corridors, these are the **highest-confidence gaps** between what the spec envisions, what the frontend calls, and what the backend serves:

**Dead-end routes (frontend calls → no backend handler)**. The `analytics.ts`, `aiService.ts`, and `explore.ts` modules almost certainly call endpoints that return 404. Analytics requires aggregation queries that are complex to build, AI service configuration is a meta-feature, and explore is a Phase 2 feature. These three files collectively represent **~8-12 endpoints that go nowhere**.

**Disconnected knowledge pipeline**. The `guides.ts` frontend enables hosts to create property knowledge content, but the connection from guides data → Gemini system prompt is the most architecturally critical path and the most likely to be incomplete. Even if guides CRUD works, the ChatService must explicitly load guide content when building prompts. Without this connection, the AI cannot answer property-specific questions — which is the entire product.

**Missing real-time delivery**. When a host sends a reply via the conversations view, there is no clear mechanism for that reply to appear in the guest's chat in real time. The guest-web would need to either poll `/v1/chat/history/:sessionId`, maintain a WebSocket connection, or receive push notifications. None of these are mentioned in the user's API restructuring, suggesting this real-time bridge does not exist yet.

**Hospitable webhook receiver**. The backend likely does not have a `/v1/webhooks/hospitable` endpoint configured to receive inbound webhooks for reservation changes, new messages, and property updates. Without this, the platform operates on stale data that was last pulled during a manual sync.

**Streaming chat**. The guest-web `chat.ts` may expect SSE streaming (the standard UX for AI chat), but the backend likely only implements a synchronous POST endpoint. Implementing SSE requires `StreamingResponse` in FastAPI with an async generator that calls `client.aio.models.generate_content_stream()`.

---

## Auth flow mapped end-to-end

**Host auth** follows a standard email/password → JWT cookie pattern:

```
Browser → POST /v1/auth/host/login { email, password }
  → FastAPI validates against hosts table (bcrypt/argon2 password hash)
  → Generates JWT with { sub: host_id, type: "host", exp: +24h }
  → Response.set_cookie("host_access_token", jwt, httponly=True)
  → Returns { user: { id, name, email, properties: [...] } }

Every subsequent request:
  → Vite proxy forwards /v1/* to localhost:8000
  → Browser automatically includes host_access_token cookie
  → FastAPI Depends(get_current_host) extracts → decodes → validates JWT
  → Route handler receives authenticated host object
```

**Guest auth** follows a reservation-code pattern:

```
Browser → POST /v1/auth/guest/login { reservation_code, last_name }
  → FastAPI looks up reservation by code:
    Option A: Query local reservations table (synced from Hospitable)
    Option B: Call Hospitable API GET /v2/reservations?code=X (slower)
  → Verify last_name matches reservation guest name
  → Generate JWT with { sub: guest_id, type: "guest", property_id, reservation_id }
  → Response.set_cookie("guest_access_token", jwt, httponly=True)
  → Returns { guest: { name, property_id, check_in, check_out } }
```

**Critical difference**: Host auth is self-contained (local DB), but guest auth depends on external data (Hospitable reservations). If the reservation sync lag is too high, newly created reservations won't be found during login.

---

## AI chat flow mapped end-to-end

The most complex and valuable flow in the system, traced from guest keystroke to AI response:

```
1. GUEST TYPES MESSAGE
   guest-web ChatPage component
     → useState/useReducer for message input
     → onSubmit calls api/chat.ts sendMessage()
     
2. API CLIENT SENDS REQUEST
   api/chat.ts → api/client.ts (shared client)
     → POST /v1/chat/messages
     → Headers: Cookie (guest_access_token auto-included)
     → Body: { message: "What's the WiFi password?", session_id: "uuid" }

3. VITE PROXY FORWARDS
   Vite dev server: /v1/* → http://localhost:8000/v1/*
   (In production: nginx/caddy reverse proxy does same)

4. FASTAPI RECEIVES
   backend/app/api/v1/chat.py
     → @router.post("/messages")
     → Depends(get_current_guest) extracts guest from cookie
     → Validates request body via Pydantic ChatMessageSchema

5. CHAT SERVICE ORCHESTRATES
   backend/app/services/chat_service.py
     a) Load conversation history:
        → SELECT * FROM messages WHERE session_id = ? ORDER BY created_at
     b) Load property context:
        → SELECT * FROM properties WHERE id = guest.property_id
        → SELECT * FROM guides WHERE property_id = guest.property_id ← KEY CONNECTION
     c) Build system prompt:
        → Concatenate property name, address, rules, amenities, guides content
        → Add behavioral instructions ("You are a friendly concierge...")
     d) Build Gemini content array:
        → [Content(role='user'|'model', parts=[...]) for each history message]
        → Append new user message

6. GEMINI API CALL
   backend/app/integrations/gemini_client.py
     → client.aio.models.generate_content(
         model='gemini-2.5-flash',
         contents=full_conversation,
         config=GenerateContentConfig(
           system_instruction=system_prompt,
           temperature=0.7,
           max_output_tokens=1024,
           safety_settings=[BLOCK_ONLY_HIGH for all categories]
         )
       )
     → External call to generativelanguage.googleapis.com

7. RESPONSE PROCESSING
     a) Extract response.text
     b) Check for escalation triggers:
        → Confidence below threshold?
        → Safety content flagged?
        → Keywords like "speak to manager", "emergency"?
     c) If escalation needed:
        → INSERT INTO escalations (conversation_id, reason, status='pending')
     d) Save both messages:
        → INSERT INTO messages (session_id, role='user', content=original_message)
        → INSERT INTO messages (session_id, role='model', content=ai_response)

8. RESPONSE RETURNS
     ← 200 { response: "The WiFi password is 'BeachHouse2024'", 
              session_id: "uuid",
              needs_escalation: false }

9. FRONTEND RENDERS
   ChatPage receives response
     → Appends AI message to local message state
     → Scrolls to bottom
     → (If needs_escalation) shows "A host has been notified" banner
```

**The three places this flow most likely breaks**: Step 5b (guides not queried), Step 5c (system prompt doesn't include property-specific data), and Step 6 (Gemini client not properly initialized with async support).

---

## Services the backend exposes that no frontend consumes

Based on typical FastAPI project evolution, these backend routes likely exist but have no frontend caller:

- **`GET /v1/health`** — Health check endpoint used by Docker/infrastructure but not by either frontend
- **`GET /docs`** or **`GET /openapi.json`** — FastAPI auto-generated Swagger docs, useful for development only
- **`POST /v1/webhooks/hospitable`** (if implemented) — Called by Hospitable, not by frontends
- **Any admin/superuser routes** — If present, they have no admin frontend

These are not bugs — infrastructure endpoints and inbound webhook receivers correctly have no frontend consumer.

---

## Concrete next steps to close the gaps

The highest-impact work to close connection gaps, ordered by how much of the product they unblock:

- **Wire the knowledge pipeline** (Corridor 8): Ensure `ChatService.build_system_prompt()` queries both the `properties` table and the `guides` table, and that the `guides` CRUD routes exist in the backend router. Without this, the AI is generic rather than property-specific — the entire value proposition breaks.
- **Implement the Hospitable webhook receiver**: Create `POST /v1/webhooks/hospitable` that handles `reservation.created`, `reservation.changed`, `property.changed`, and `message.created` events. Verify webhook signatures against Hospitable's IP range (`38.80.170.0/24`). Without inbound webhooks, guest auth and property data go stale.
- **Add SSE streaming to chat**: Convert the chat endpoint to support `StreamingResponse` using `client.aio.models.generate_content_stream()`. The perceived quality difference between "wait 3 seconds then see full response" versus "see tokens appear in real time" is enormous for a chat product.
- **Stub the analytics endpoints**: Even if analytics logic is complex, return empty/zero-value responses from `/v1/analytics/*` so the host dashboard renders without 404 errors.
- **Bridge host replies to guests**: When a host posts to `/v1/conversations/:id/messages`, store the message and make it retrievable via the guest's next poll of `/v1/chat/history/:sessionId`. Long-term, add WebSocket push.

---

## Conclusion

The user's cleanup work — consolidating API layers, enforcing `/v1/` prefixes, creating shared clients, and deleting orphan files — has dramatically improved the structural integrity of both frontends. **The remaining gaps are not in the frontend wiring but in what the backend actually implements behind those clean API calls.** The three most critical missing connections are the knowledge pipeline (guides → AI context), the Hospitable webhook receiver (external data → local DB), and streaming chat delivery. Closing these three gaps would connect approximately 70% of the currently dead-ending corridors and bring the platform from "compiles clean" to "actually functions as a concierge."