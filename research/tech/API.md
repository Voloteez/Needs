# API Reference

> FastAPI backend at `localhost:8000`, prefixed with `/v1`.

---

## Authentication

All authenticated endpoints use JWT in httpOnly cookies (`needs_token`). The `get_current_host` dependency extracts the host from the cookie or `Authorization: Bearer` header.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/v1/auth/register` | No | Create account (name, email, password) → sets cookie |
| POST | `/v1/auth/login` | No | Login (email, password) → sets cookie |
| POST | `/v1/auth/logout` | Yes | Clear auth cookie |
| GET | `/v1/auth/me` | Yes | Get current host |

### Hospitable OAuth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/v1/auth/login` | No | Returns Hospitable OAuth URL + state |
| GET | `/v1/auth/callback?code=X` | No | Exchanges code, sets cookie, redirects |
| POST | `/v1/auth/callback?code=X` | No | Exchanges code, returns JSON `{token, host}` |

**Flow:** Frontend → Hospitable → user authorizes → callback → frontend POSTs code to backend → backend exchanges for tokens, creates/updates host, returns JWT.

---

## Properties

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/v1/properties` | Yes | List host's properties |
| GET | `/v1/properties/{id}` | Yes | Get property details |
| PATCH | `/v1/properties/{id}` | Yes | Update property settings |
| GET | `/v1/properties/{id}/stats` | Yes | Get property knowledge stats |
| POST | `/v1/properties/{id}/toggle-selection` | Yes | Toggle property selection |
| POST | `/v1/properties/{id}/toggle-enabled` | Yes | Toggle property enabled state |
| POST | `/v1/properties/sync` | Yes | Sync properties from Hospitable |
| POST | `/v1/properties/connect-hospitable` | Yes | Exchange OAuth code + store tokens + sync |
| POST | `/v1/properties/import-airbnb` | **No** | Scrape Airbnb listing → property data |

---

## AI Guide Generation

**Prefix:** `/v1/ai/`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/v1/ai/generate-guide` | Yes | Generate full guide from property data + host preferences → DigitalGuide JSON |
| POST | `/v1/ai/regenerate` | Yes | Regenerate a specific guide section |

### POST /v1/ai/generate-guide

**Request** (`AIGenerationRequest` schema):

```json
{
  "propertyName": "Cozy Marais Studio",
  "propertyType": "apartment",
  "description": "...",
  "amenities": ["wifi", "kitchen"],
  "houseRules": "No smoking...",
  "location": { "city": "Paris", "country": "France", "address": "..." },
  "hostName": "Marie",
  "preferences": {
    "guestProfile": ["couples"],
    "localFocus": ["dining", "culture"],
    "hostingStyle": "personal",
    "detailLevel": "standard",
    "vibe": "friendly"
  }
}
```

**Response** (`AIGenerationResponse` schema):

```json
{
  "guide": { /* DigitalGuide JSON — 5 sections + template + colors */ },
  "completeness": 72,
  "placeholders": ["[YOUR_WIFI_PASSWORD]", "[DOOR_ACCESS_CODE]"]
}
```

**Backend implementation:** `GuideGeneratorService` in `services/guide_generator.py` orchestrates calls to `integrations/anthropic/` (real or mock Claude client).

---

## Guides

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/guides` | Yes | Create/update guide (propertyId, content JSON, templateId) → generates access code |
| GET | `/api/guides?propertyId=X` | Yes | Get guide by property ID |
| PUT | `/api/guides/[id]` | Yes | Update guide (content, templateId, status) |

---

## Guest API

### Public (No Auth)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/v1/guest/property/{code}` | No | Property info by access code (name, photo, check-in/out) |
| GET | `/v1/guest/guide/{code}` | No | Full digital guide JSON by access code |

### Guest Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/v1/guest/verify-otp` | No | Verify OTP `{code, otp}` |
| POST | `/v1/guest/create-password` | No | Create trip password `{code, password}` |
| POST | `/v1/guest/login` | No | Login `{code, password}` → sets `needs_guest_token` |
| POST | `/v1/guest/logout` | No | Clear guest session |

### Authenticated Guest

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/v1/guest/home` | Yes | Home essentials (WiFi, check-in, door code) |
| GET | `/v1/guest/property-info` | Yes | Full property details, amenities, rules |
| GET | `/v1/guest/explore?category=X` | Yes | Local recommendations (Foursquare) |
| POST | `/v1/guest/chat` | Yes | Send message → Gemini AI response with confidence |
| GET | `/v1/guest/messages` | Yes | Chat history (limit, before params) |
| POST | `/v1/guest/contact-host` | Yes | Direct message to host → creates escalation |
| POST | `/v1/guest/preferences` | Yes | Save trip preferences |
| POST | `/v1/guest/checkout` | Yes | Initiate checkout → ends session |
| POST | `/v1/guest/review` | Yes | Submit review `{rating, comment}` |

---

## Knowledge Base

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/knowledge/[propertyId]` | Yes | All knowledge items for property |
| POST | `/api/knowledge/[propertyId]/generate` | Yes | AI-generate knowledge questions via Gemini |
| PUT | `/api/knowledge/item/[id]` | Yes | Update a knowledge item |

---

## Dashboard & Analytics

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/stats` | Yes | Dashboard statistics |
| GET | `/api/analytics` | Yes | Analytics data |

---

## Conversations & Escalations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/conversations` | Yes | List conversations |
| GET | `/api/conversations/[id]` | Yes | Get conversation with messages |
| GET | `/api/escalations` | Yes | List escalations (filterable by status) |
| GET | `/api/escalations/[id]` | Yes | Get escalation details |
| POST | `/api/escalations/[id]/resolve` | Yes | Resolve an escalation |

---

## Settings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/settings` | Yes | Get user settings |
| PUT | `/api/settings` | Yes | Update settings |
| PUT | `/api/settings/password` | Yes | Change password |

---

## Other

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/modules/generate` | Yes | AI-generate module suggestions via Gemini |
| GET | `/api/property-info/[propertyId]` | Yes | Property info for chat context |
| POST | `/api/chat/[propertyId]` | Yes | Host-side chat (original endpoint) |
