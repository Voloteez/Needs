# Database Schema

> SQLAlchemy 2.0 (async) + PostgreSQL 16 via Docker.

**ORM models:** `apps/server/models/`
**Migrations:** `apps/server/alembic/`

---

## Entity Relationships

```
User
 ├── UserSettings (1:1)
 └── Property[] (1:many)
      ├── Guide (1:1, unique propertyId)
      ├── KnowledgeItem[] (1:many)
      ├── Conversation[] (1:many)
      │    ├── Message[] (1:many)
      │    └── Escalation[] (1:many)
      ├── Escalation[] (1:many)
      └── KnowledgeGap[] (1:many)
```

---

## Models

### User
Host account. Created via registration or OAuth.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| email | String | Unique |
| name | String? | Optional |
| passwordHash | String? | bcrypt via passlib |
| properties | Property[] | Relation |
| settings | UserSettings? | Relation |

### Property
Vacation rental listing. Created during onboarding via Airbnb import or Hospitable Connect.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| name | String | Required |
| description | String? | |
| propertyType | String? | apartment, house, villa, etc. |
| location | String? | City/address |
| amenities | String | JSON array as string, default `"[]"` |
| userId | String | FK → User (tenant isolation) |
| guide | Guide? | 1:1 relation |
| knowledge | KnowledgeItem[] | Relation |
| knowledgeCompleteness | Float | 0-1, default 0 |
| isActive | Boolean | default false |
| digital_guide | JSONB | Full guide JSON (DigitalGuide structure) |

### Guide
Published digital guide. One per property, accessed by guests via access code.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| propertyId | String | Unique FK → Property |
| accessCode | String | Unique (e.g. "MARAIS") |
| content | String | JSON blob — full DigitalGuide structure |
| templateId | String | default "modern-essential" |
| status | String | "draft" or "published" |

### KnowledgeItem
AI-generated or manual Q&A about a property. Powers AI chat responses.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| propertyId | String | FK → Property |
| category | String | "WiFi & Internet", "Check-in/Check-out", etc. |
| question | String | AI-generated via Gemini |
| answer | String? | Provided by host |
| source | String | default "ai_generated" |
| timesUsed | Int | How often used in AI responses |

### Conversation
Chat thread between a guest and the AI assistant.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| propertyId | String | FK → Property |
| guestName | String? | From guest session |
| messages | Message[] | Chat history |

### Message
Individual chat message.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| conversationId | String | FK → Conversation |
| role | String | "user" (guest) or "assistant" (AI) |
| content | String | Message text |
| confidenceScore | Float? | AI confidence 0-1 — low scores trigger escalation |

### Escalation
Created when AI confidence is low or guest contacts host directly.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| propertyId | String | FK → Property |
| conversationId | String | FK → Conversation |
| messageId | String | Unique FK → Message |
| type | String | Escalation type |
| reason | String | Why escalated |
| status | String | "OPEN" or resolved |
| resolvedAt | DateTime? | When resolved |
| resolution | String? | How resolved |

### KnowledgeGap
Tracks unanswered guest questions for AI improvement.

| Field | Type | Notes |
|-------|------|-------|
| id | String (cuid) | Primary key |
| propertyId | String | FK → Property |
| question | String | Unanswered question |
| frequency | Int | Times asked |
| status | String | "OPEN" or addressed |

---

## Seed Data

| Entity | Details |
|--------|---------|
| User: Gaspard | `gaspard@needs.ai` / `Needs2026!` — has properties |
| User: Sarah | `new@needs.ai` / `Needs2026!` — empty account → onboarding |
| Property | "Le Marais Luxury Apartment" (15 knowledge items) |
| Guide | Access code `MARAIS`, published, modern-essential template |

```bash
# Seed the database
npx prisma db push
npx prisma db seed

# Reset and re-seed
npx prisma db push --force-reset
npx prisma db seed
```
