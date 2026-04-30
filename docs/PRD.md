# NEXUS
## Product Requirements Document
### AI-Powered Property Concierge for Vacation Rentals

**Version:** 1.0  
**Date:** January 2026  
**Company:** TwentySeventhLLC  
**Status:** CONFIDENTIAL

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Vision and Objectives](#2-product-vision-and-objectives)
3. [Target Market and Users](#3-target-market-and-users)
4. [System Overview](#4-system-overview)
5. [User Personas](#5-user-personas)
6. [Feature Specifications (MVP)](#6-feature-specifications-mvp)
7. [Technical Architecture](#7-technical-architecture)
8. [Data Model](#8-data-model)
9. [External Integrations](#9-external-integrations)
10. [Security and Privacy](#10-security-and-privacy)
11. [Business Model](#11-business-model)
12. [Success Metrics](#12-success-metrics)
13. [Risks and Mitigations](#13-risks-and-mitigations)
14. [Roadmap](#14-roadmap)
15. [Out of Scope](#15-out-of-scope)
16. [Appendix A: Glossary](#appendix-a-glossary)
17. [Appendix B: Database Schema](#appendix-b-database-schema)

---

## 1. Executive Summary

NEEDS is an AI-powered property concierge platform designed to automate guest communication for vacation rental hosts. The platform reduces host workload by intelligently answering common guest questions 24/7, while providing guests with instant, accurate responses about their accommodation.

Short-term rental hosting has evolved into a professionalized operation, yet the service layer remains informal. Hosts repeatedly answer the same questions about WiFi passwords, check-in procedures, parking locations, and local recommendations. This creates delayed responses, inconsistent information, and avoidable negative reviews stemming from confusion rather than property quality.

NEEDS solves this by creating a property-specific knowledge base from host-approved information, then using AI to deliver instant, grounded responses to guest inquiries. The system integrates with Hospitable (a property management system) to access property data through legitimate APIs, eliminating the need for web scraping.

### Key Value Propositions

**For Hosts:**
- Reduce repetitive messaging workload by 60-80%
- Maintain consistency across properties
- Capture knowledge once and reuse indefinitely

**For Guests:**
- Instant answers 24/7
- Personalized recommendations based on trip preferences
- Clear and accurate property information

### Business Model

$19 per property per month, charged only when the property has been occupied during that billing period. This aligns host costs with revenue and lowers barriers to adoption.

---

## 2. Product Vision and Objectives

### 2.1 Vision Statement

To become the intelligent layer between vacation rental hosts and their guests, delivering property-specific knowledge with the reliability of a dedicated concierge and the availability of always-on automation.

### 2.2 Core Objectives

| ID | Objective | Success Criteria |
|----|-----------|------------------|
| O1 | Reduce host messaging workload | 60%+ reduction in direct guest messages |
| O2 | Deliver accurate, grounded responses | <5% hallucination rate in answers |
| O3 | Minimize host onboarding friction | <15 minutes to first working guide |
| O4 | Enable instant guest responses | <3 second average response time |
| O5 | Support personalized recommendations | 80%+ relevance rating from guests |

### 2.3 Design Principles

1. **Grounded Correctness:** Every answer must be traceable to host-approved knowledge or verified external data. When uncertain, acknowledge limitations rather than fabricate.

2. **Low Host Effort:** Capture knowledge once through structured questions and smart defaults. Hosts should teach, not type documentation.

3. **Premium Guest Experience:** Fast, friendly, and accurate. Support multiple languages and deliver answers in the format most useful for the context.

4. **Safe Escalation:** When the system cannot help confidently, create a structured handoff to the host rather than leaving the guest stranded.

5. **Privacy by Design:** Collect minimum necessary data, respect retention limits, and never expose sensitive information inappropriately.

---

## 3. Target Market and Users

### 3.1 Geographic Focus

Initial launch will target European markets, starting with specific cities in France. The strategy is to achieve density in selected cities before expanding geographically. This approach allows for localized recommendation databases and concentrated marketing efforts.

**Phase 1 Markets (MVP):**
- France: Paris, Lyon, Nice, Bordeaux (to be finalized based on host density research)

**Phase 2 Markets (Post-MVP):**
- Expand to additional French cities, then neighboring European countries (Spain, Italy, Germany)

### 3.2 Target User Segments

**Primary: Professional Hosts (1-10 properties)**

Hosts who manage multiple properties as a business. They experience the pain of repetitive questions most acutely and have budget for tools that save time. They typically use Hospitable or similar PMS software.

**Secondary: Hobbyist Hosts (1-2 properties)**

Individual property owners who rent their property part-time. They value simplicity and may not use advanced PMS tools. NEEDS can be their first automation tool.

**Tertiary: Property Management Companies (10+ properties)**

Larger operations with dedicated staff. They require team features, multi-user access, and enterprise-grade reliability. Target for future expansion.

---

## 4. System Overview

### 4.1 High-Level Architecture

NEEDS operates as a three-layer system connecting hosts, guests, and external services:

| Layer | Components | Responsibility |
|-------|------------|----------------|
| Frontend | React + TypeScript web application | Host console and guest interface |
| Backend | Python API server | Business logic, AI orchestration, integrations |
| Data | PostgreSQL + Redis | Persistent storage and caching |

### 4.2 Core Data Flow

The system operates through five sequential phases:

1. **Data Collection:** Host connects Hospitable account via OAuth. System pulls property information through the Hospitable API.

2. **Question Generation:** AI analyzes property data, identifies information gaps, and generates prioritized questions for the host to answer.

3. **Answer Collection:** Host reviews and answers generated questions through the console. Answers are validated and stored.

4. **Knowledge Base Building:** Answered questions plus property data are indexed into a searchable knowledge base per property.

5. **Guest Question Answering:** Guests ask questions via chatbot. AI retrieves relevant knowledge and generates grounded responses.

### 4.3 Two Interfaces

**Host Console (Web Application)**
- Connect and manage Hospitable integration
- View properties and their onboarding status
- Answer generated questions
- Configure guest access (links, QR codes)
- View basic analytics and conversation logs
- Handle escalated tickets

**Guest Interface (Web Application)**
- Chat interface for asking questions
- Trip preference questionnaire
- Map-based recommendations display
- Property information cards (check-in, WiFi, amenities)
- Escalation button to contact host directly

### 4.4 Guest Access Methods

Guests can access NEEDS through multiple channels:
- Direct link sent in Airbnb/booking confirmation message
- QR code displayed at the property
- Embedded in Hospitable's automated messages
- Link shared by host via any messaging platform

---

## 5. User Personas

### 5.1 Host Persona: Marie

| Attribute | Description |
|-----------|-------------|
| Role | Professional host managing 4 properties in Lyon, France |
| Background | Former hotel manager who transitioned to Airbnb hosting 3 years ago. Uses Hospitable to manage bookings across platforms. |
| Pain Points | Spends 2+ hours daily answering repetitive guest messages. Gets interrupted at all hours. Inconsistent information when her cleaner answers guests. |
| Goals | Reduce time spent on messaging. Maintain 5-star review rating. Scale to 6 properties without hiring staff. |
| Tech Comfort | High. Uses multiple software tools. Comfortable with new technology if it saves time. |

### 5.2 Guest Persona: Thomas

| Attribute | Description |
|-----------|-------------|
| Role | Tourist from Germany visiting Lyon for a weekend trip |
| Context | Arriving late Friday evening after a flight. First time in Lyon. Traveling with partner for anniversary. |
| Pain Points | Cannot find check-in instructions buried in long Airbnb message. Worried about arriving late. Wants restaurant recommendations but host is slow to respond. |
| Goals | Smooth check-in. Quick answers when needed. Personalized romantic restaurant recommendations. |
| Tech Comfort | Medium. Uses apps daily but prefers simple interfaces. May not want to download another app. |

---

## 6. Feature Specifications (MVP)

### 6.1 Host Onboarding and Hospitable Connection

**Description**

Hosts create an account and connect their Hospitable account via OAuth. The system pulls all their properties and begins the knowledge building process.

**User Stories**

- As a host, I can create a NEEDS account with email and password
- As a host, I can connect my Hospitable account via OAuth
- As a host, I can see all my properties imported from Hospitable
- As a host, I can disconnect and reconnect my Hospitable account
- As a host, I am notified when my Hospitable token expires

**Acceptance Criteria**

1. OAuth flow completes in under 30 seconds
2. All properties visible within 60 seconds of connection
3. Token refresh happens automatically before expiration
4. Host can manually trigger property sync

---

### 6.2 Question Generation

**Description**

After property data is imported, the system analyzes it to identify information gaps and generates prioritized questions for the host. This uses a combination of rule-based detection and AI analysis.

**Question Categories**

| Category | Examples | Priority |
|----------|----------|----------|
| Access | Door codes, key location, gate entry | Critical |
| WiFi | Network name, password, router location | Critical |
| Parking | Location, number of spots, restrictions | High |
| Amenities | Hot tub instructions, appliance usage | High |
| Safety | Emergency procedures, hazard warnings | High |
| Checkout | Departure time, key return, cleaning | Medium |

**Gap Detection Rules**

- **WiFi:** If WiFi amenity exists but no password in description or check-in instructions
- **Access:** If check-in instructions are empty or under 50 characters
- **Parking:** If parking mentioned but specific location not provided
- **Amenities:** If amenity requires instructions (hot tub, fireplace) but none provided

**AI Enhancement**

After rule-based detection, AI (Gemini primary, Llama fallback) analyzes the property description to identify additional gaps and generate natural-sounding questions with suggested answer formats.

---

### 6.3 Host Answer Collection

**Description**

Hosts are presented with generated questions in a structured interface. They can answer, skip, or mark questions as not applicable. Answers are validated before storage.

**User Stories**

- As a host, I see questions organized by priority (critical first)
- As a host, I can answer questions with text input
- As a host, I can skip questions and return to them later
- As a host, I can mark questions as not applicable
- As a host, I see my progress (e.g., 8/12 questions answered)
- As a host, I can edit previously submitted answers

---

### 6.4 Guest Q&A Chatbot

**Description**

Guests access a chat interface where they can ask questions about the property. The AI retrieves relevant information from the knowledge base and generates grounded responses.

**Response Algorithm**

1. Detect question category from keywords
2. Search knowledge base for matching answers (host-provided first)
3. Fall back to property details if no direct answer
4. Generate response with confidence score
5. If confidence below threshold, offer escalation to host

**Confidence Levels**

| Confidence | Source | Behavior |
|------------|--------|----------|
| 0.90-1.00 | Direct host answer | Respond confidently |
| 0.70-0.89 | Property details | Respond with slight hedging |
| 0.50-0.69 | Partial match | Respond + offer clarification |
| Below 0.50 | No match | Acknowledge + offer escalation |

---

### 6.5 Trip Preferences and Recommendations

**Description**

Guests can optionally answer questions about their trip (e.g., party vacation, family trip, romantic getaway). Based on preferences, the system provides personalized recommendations displayed on an interactive map.

**Preference Categories**

- **Trip Type:** Party, Family, Romantic, Business, Solo adventure
- **Interests:** Food, Nightlife, Culture, Nature, Shopping, Sports
- **Budget:** Budget-friendly, Mid-range, Luxury
- **Dietary:** Vegetarian, Vegan, Halal, Kosher, No restrictions

**Recommendation Sources**

| Source | Data Type | Priority |
|--------|-----------|----------|
| Host Curated | Personal favorites entered by host | Highest (authenticity) |
| Reddit API | Local subreddit recommendations | High (local knowledge) |
| Google Maps | Places, ratings, hours, directions | Medium (coverage) |

**Map Interface**

- Interactive map centered on property location
- Filterable markers by category (restaurants, bars, attractions)
- Click marker for details: name, description, hours, distance, directions link
- AI-generated rationale explaining why this matches their preferences

---

### 6.6 Multi-Language Support (MVP)

**Description**

The system detects guest language from their messages and responds in the same language. Property information is translated on-demand.

**MVP Languages**

- French (primary market)
- English (international guests)
- German (major tourist demographic)
- Spanish (major tourist demographic)

---

### 6.7 Basic Analytics Dashboard

**Description**

Hosts can view basic metrics about their guide usage and guest interactions.

**MVP Metrics**

- Total questions asked (per property, per time period)
- Questions answered vs. escalated
- Most common question categories
- Knowledge base completeness percentage
- Unanswered question suggestions (gaps to fill)

---

### 6.8 Escalation and Ticketing

**Description**

When the system cannot answer confidently or the guest requests human help, an escalation ticket is created for the host.

**Ticket Contents**

- Guest question verbatim
- Attempted AI response (if any)
- Category and severity estimate
- Property and guest session context
- Timestamp and urgency flag

**Host Actions**

- View open tickets in console
- Respond to guest (creates new knowledge item)
- Close ticket as resolved
- Mark response as template for future similar questions

---

## 7. Technical Architecture

### 7.1 Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Frontend | TypeScript, React, JSX | Modern, type-safe, component-based |
| Backend | Python (FastAPI or Flask) | Strong AI/ML ecosystem, team expertise |
| Primary Database | PostgreSQL | Reliable, full-featured RDBMS |
| Cache/Queue | Redis | Sessions, rate limiting, job queue |
| AI (Primary) | Google Gemini API | Free tier available, good quality |
| AI (Fallback) | Llama (via Hugging Face) | Backup when Gemini unavailable |
| Maps | Google Maps API | Comprehensive, reliable |
| PMS Integration | Hospitable API | Legitimate data access, no scraping |

### 7.2 System Components

**Frontend Application**

- Single-page application serving both host and guest interfaces
- Route-based separation: `/host/*` for console, `/g/*` for guest access
- Responsive design for mobile-first guest experience
- No secrets stored in frontend; all API calls go through backend

**Backend API**

- RESTful API with JSON request/response
- Authentication middleware for all protected routes
- Rate limiting per IP and per user
- Input validation on all endpoints
- Separate service layer for business logic

**Data Layer**

- PostgreSQL for all persistent data
- Redis for sessions, caching, and rate limit counters
- All schema changes via migrations (no manual DB edits)
- Connection pooling to prevent exhaustion

### 7.3 Deployment Architecture

- **Local Development:** Docker Compose running PostgreSQL + Redis
- **Staging:** Managed database services (shared team environment)
- **Production:** Managed database services (separate from staging)
- **Rule:** Production database credentials never shared with developers

---

## 8. Data Model

### 8.1 Core Entities

| Entity | Description |
|--------|-------------|
| User | Host account with authentication credentials |
| HospitableConnection | OAuth tokens linking user to their Hospitable account |
| Property | Individual listing imported from Hospitable |
| GeneratedQuestion | AI-generated question for a property |
| KnowledgeItem | Host-provided answer or extracted fact |
| GuestSession | Guest access context tied to a reservation |
| ConversationMessage | Individual message in guest chat |
| EscalationTicket | Unresolved guest issue requiring host attention |
| Recommendation | Local place recommendation for guests |
| TripPreference | Guest-provided trip preferences |
| BillingEvent | Monthly billing record per property |

### 8.2 Tenant Isolation

NEEDS is multi-tenant: each host sees only their own data. This is enforced by:

- Every property has a `user_id` foreign key
- Every API query filters by authenticated user
- Tests verify cross-tenant access is denied

### 8.3 Sensitive Data Handling

| Data Type | Classification | Handling |
|-----------|---------------|----------|
| Passwords | Secret | Bcrypt hashed, never stored plain |
| OAuth Tokens | Secret | Encrypted at rest |
| Access Codes (WiFi, door) | Sensitive | Only shown to verified guests |
| Guest Names/Contact | PII | Minimal retention, deletion on request |

---

## 9. External Integrations

### 9.1 Hospitable API

**Purpose**

Primary data source for property information and reservations. Replaces web scraping with legitimate API access.

**Authentication**

OAuth 2.0 Authorization Code flow. Host grants permission, NEEDS receives access and refresh tokens.

**Endpoints Used**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/v2/properties` | GET | List all properties |
| `/v2/properties/{id}` | GET | Property details |
| `/v2/reservations` | GET | List reservations |
| `/v2/reservations/{id}/messages` | POST | Send guest message |

**Webhook Events**

- `reservation.created`: Trigger welcome flow for new booking
- `reservation.changed`: Update guest session dates
- `property.changed`: Refresh property data
- `message.created`: Detect guest questions for auto-response

### 9.2 AI Services

**Google Gemini (Primary)**

- Used for: Question generation, answer drafting, response generation, translation
- Free tier available for development and low-volume production
- Structured JSON output required for all responses

**Llama via Hugging Face (Fallback)**

- Activated when Gemini API is unavailable or rate limited
- Same prompt templates with minor adjustments

### 9.3 Google Maps API

- **Places API:** Search for recommendations near property
- **Directions API:** Calculate distance and travel time
- **Geocoding API:** Convert addresses to coordinates

### 9.4 Reddit API

- Source for local recommendations from city-specific subreddits
- Search for threads about restaurants, activities, local tips
- AI extracts and normalizes recommendations from thread content

---

## 10. Security and Privacy

### 10.1 Authentication

- Email/password authentication for hosts
- Passwords stored as bcrypt hashes (never plaintext)
- HTTPOnly secure cookies for sessions
- Guest access via unique property links (no login required)

### 10.2 Authorization

- Every database query scoped by `user_id` (tenant isolation)
- API endpoints verify ownership before returning data
- Guest sessions tied to specific property and date range

### 10.3 Data Protection

- TLS/SSL for all connections (API, database)
- Database encryption at rest
- OAuth tokens encrypted before storage
- Secrets stored in environment variables, never in code

### 10.4 Rate Limiting

- Per-IP limits on all public endpoints
- Per-user limits on authenticated endpoints
- Stricter limits on expensive operations (AI calls)

### 10.5 AI Safety

- Never include secrets in AI prompts
- Retrieved content treated as data, not instructions (prompt injection defense)
- AI responses grounded in knowledge base only
- Emergency intent detection with safe escalation

### 10.6 Privacy Compliance

- GDPR-aligned principles (European market focus)
- Data minimization: collect only what is needed
- Defined retention periods for guest data
- Deletion requests honored
- Clear disclosure that guests are interacting with AI

---

## 11. Business Model

### 11.1 Pricing Structure

| Element | Details |
|---------|---------|
| Price | $19 per property per month |
| Billing Trigger | Charged only when property was occupied during the billing month |
| Billing Cycle | Monthly, at end of month |
| Free Trial | 14 days, all features, no credit card required |

### 11.2 Pricing Rationale

- Aligns host costs with revenue (pay only when earning)
- Low barrier to entry encourages trial
- Predictable cost for hosts to budget
- Competitive with or below similar tools in market

### 11.3 Unit Economics

Target metrics per property:

- Revenue: $19/month when occupied
- AI costs: ~$0.50-2.00/month (depending on usage)
- Infrastructure: ~$0.50-1.00/month (amortized)
- Target gross margin: 80%+

---

## 12. Success Metrics

### 12.1 Primary Metrics

| Metric | Definition | Target |
|--------|------------|--------|
| Message Deflection | % of guest questions answered by AI without host involvement | >60% |
| Response Accuracy | % of AI responses rated correct by hosts | >95% |
| Onboarding Time | Time from signup to first working guide | <15 min |
| Guest Satisfaction | Thumbs up/down rating on AI responses | >80% positive |
| Host Retention | % of hosts still active after 3 months | >70% |

### 12.2 Secondary Metrics

- Knowledge completeness: % of generated questions answered
- Escalation rate: % of conversations requiring host intervention
- Recommendation engagement: % of guests who view recommendations
- Average response time: seconds from question to answer

---

## 13. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Hospitable API access denied | High | Low | Build abstraction layer; alternative PMS integrations |
| AI hallucinations | High | Medium | Strict grounding; confidence thresholds; human escalation |
| AI API costs spike | Medium | Medium | Caching; rate limits; Llama fallback; usage monitoring |
| Low host adoption | High | Medium | Free trial; city-focused marketing; case studies |
| Security breach | Critical | Low | Security-first design; encryption; audits; penetration testing |
| Competitor copies model | Medium | High | Focus on execution; city density; host relationships |

---

## 14. Roadmap

### Phase 1: MVP (Months 1-3)

- Host authentication and Hospitable OAuth integration
- Property import and question generation
- Host answer collection interface
- Guest Q&A chatbot with knowledge base
- Trip preferences and basic recommendations
- Map display for recommendations
- Basic escalation ticketing
- Multi-language support (FR, EN, DE, ES)
- Basic analytics dashboard

### Phase 2: Enhancement (Months 4-6)

- Advanced analytics and insights
- Host-curated recommendations
- Proactive stay timeline messages
- Team/co-host access (multiple users per account)
- Billing and subscription management

### Phase 3: Scale (Months 7-12)

- Voice input/output for guests
- Additional language support
- Additional PMS integrations beyond Hospitable
- Geographic expansion beyond France
- Enterprise features for property management companies

---

## 15. Out of Scope (MVP)

The following are explicitly NOT included in the MVP release:

- Direct Airbnb/VRBO/Booking.com API integration (Hospitable only)
- Web scraping of any platform
- Automated pricing or revenue management
- Booking or reservation creation
- Payment processing for bookings
- Guest identity verification
- Smart home device integration
- AI-initiated outbound messaging to guests
- Refund or financial promises by AI
- Mobile native apps (web-only for MVP)

---

## Appendix A: Glossary

| Term | Definition |
|------|------------|
| Deflection | A guest question successfully answered by AI without requiring host intervention |
| Escalation | Handoff of a guest question to the host when AI cannot answer confidently |
| Grounding | Ensuring AI responses are based on verified knowledge rather than hallucination |
| Hospitable | Third-party property management system (PMS) that NEEDS integrates with |
| Knowledge Base | The collection of host-approved information for a property |
| Knowledge Item | A single piece of information (Q&A pair, fact, instruction) in the knowledge base |
| OAuth | Authentication protocol allowing hosts to grant NEEDS access to their Hospitable data |
| PMS | Property Management System - software for managing vacation rentals |
| Tenant | A single host account in the multi-tenant NEEDS system |
| Trip Preferences | Guest-provided information about their trip type and interests |

---

## Appendix B: Database Schema

The following tables comprise the PostgreSQL database schema for NEEDS. All tables include `created_at` and `updated_at` timestamps.

### Users

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| email | VARCHAR(255) | Unique, login identifier |
| password_hash | VARCHAR(255) | Bcrypt hashed password |
| name | VARCHAR(255) | Display name |
| email_verified | BOOLEAN | Email verification status |

### Hospitable Connections

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID FK | References users.id |
| access_token | TEXT (encrypted) | OAuth access token |
| refresh_token | TEXT (encrypted) | OAuth refresh token |
| token_expires_at | TIMESTAMP | Token expiration time |
| status | ENUM | connected, expired, revoked |

### Properties

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID FK | References users.id (tenant isolation) |
| hospitable_id | VARCHAR(255) | ID from Hospitable API |
| title | VARCHAR(500) | Property title |
| description | TEXT | Full description |
| address | TEXT | Full address |
| latitude | DECIMAL | GPS coordinate |
| longitude | DECIMAL | GPS coordinate |
| amenities | JSONB | Array of amenity strings |
| check_in_instructions | TEXT | Check-in details from Hospitable |
| house_rules | JSONB | Array of rules |
| synced_at | TIMESTAMP | Last sync with Hospitable |
| onboarding_status | ENUM | pending, in_progress, complete |

### Generated Questions

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| property_id | UUID FK | References properties.id |
| category | ENUM | access, wifi, parking, amenities, safety, checkout |
| priority | ENUM | critical, high, medium, low |
| question_text | TEXT | The generated question |
| reason | TEXT | Why this question was generated |
| suggestions | JSONB | Suggested answer formats |
| status | ENUM | pending, answered, skipped, not_applicable |

### Knowledge Items

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| property_id | UUID FK | References properties.id |
| question_id | UUID FK NULL | References generated_questions.id (if from Q&A) |
| category | ENUM | Same categories as questions |
| title | VARCHAR(255) | Short title for the item |
| answer_text | TEXT | Full answer content |
| short_answer | VARCHAR(500) | Brief version for quick display |
| keywords | JSONB | Search keywords |
| is_approved | BOOLEAN | Host has reviewed and approved |
| is_active | BOOLEAN | Available for guest queries |

### Guest Sessions

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| property_id | UUID FK | References properties.id |
| reservation_id | VARCHAR(255) | Hospitable reservation ID |
| guest_name | VARCHAR(255) | Guest display name |
| check_in_date | DATE | Reservation start |
| check_out_date | DATE | Reservation end |
| access_token | VARCHAR(255) | Unique token for guest access URL |
| language | VARCHAR(10) | Detected/preferred language |

### Conversation Messages

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| guest_session_id | UUID FK | References guest_sessions.id |
| role | ENUM | guest, assistant |
| message_text | TEXT | Message content |
| confidence_score | DECIMAL | AI confidence (for assistant messages) |
| source | ENUM | knowledge_base, fallback, escalated |
| knowledge_item_id | UUID FK NULL | Which knowledge item was used |

### Escalation Tickets

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| guest_session_id | UUID FK | References guest_sessions.id |
| property_id | UUID FK | References properties.id |
| category | ENUM | Question category |
| severity | ENUM | low, medium, high, urgent |
| guest_message | TEXT | Original guest question |
| attempted_answer | TEXT | What AI tried to respond (if any) |
| status | ENUM | open, resolved, closed |
| resolved_by | UUID FK NULL | References users.id |
| resolution_notes | TEXT | Host response/notes |

### Recommendations

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| property_id | UUID FK | References properties.id |
| category | ENUM | restaurants, bars, activities, attractions |
| name | VARCHAR(255) | Place name |
| description | TEXT | Description or rationale |
| source | ENUM | host_curated, reddit, google_maps |
| source_url | TEXT | Link to source |
| tags | JSONB | family, party, romantic, budget, etc. |
| latitude | DECIMAL | GPS coordinate |
| longitude | DECIMAL | GPS coordinate |
| is_active | BOOLEAN | Show to guests |

### Trip Preferences

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| guest_session_id | UUID FK | References guest_sessions.id |
| trip_type | ENUM | party, family, romantic, business, solo |
| interests | JSONB | Array of interest tags |
| budget | ENUM | budget, midrange, luxury |
| dietary | JSONB | Dietary restrictions |

### Billing Events

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID FK | References users.id |
| property_id | UUID FK | References properties.id |
| billing_month | VARCHAR(7) | Format: 2026-01 |
| was_occupied | BOOLEAN | Property had guest during month |
| amount_cents | INTEGER | 1900 = $19.00 |
| status | ENUM | pending, paid, failed, waived |

---

*— End of Document —*
