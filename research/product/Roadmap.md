# Roadmap

> What's built, what's next, what's later.

---

## Built (MVP — Feb 2026)

**Host side:**
- Email/password auth (JWT + httpOnly cookies)
- Full-screen onboarding wizard (property import → AI guide generation → Guide Review → publish)
- Real Airbnb scraper (URL → property data in ~20s, curl_cffi + TLS fingerprinting)
- Hospitable OAuth integration for Airbnb Connect
- AI-powered complete guide generation (property data + preferences → ready-to-publish guide)
- **Rich module default templates** — every guide section (WiFi, check-in, rules, etc.) comes pre-filled with professional content, placeholders, troubleshooting tips, and disclaimers
- Template system (5 visual themes with color customization)
- Template matrix design: 6 property archetypes x 6 guest personas = 30+ unique template variants
- **Interactive phone preview** — Info tab cards are clickable buttons with full detail views per section (arrival, WiFi, rules, contacts, etc.)
- **Phone preview home hero** — onboarding GuideReviewStep HomePreview mirrors guest-web full-screen photo hero with dark gradient, welcome text, and "Explore the guide" CTA (2026-02-21)
- Live phone preview component
- Dashboard with stats, properties list, guide editor, escalations, analytics, settings
- **Onboarding draft persistence** — auto-saves progress to localStorage, resume where you left off with "Start over" option

**Guest side:**
- Access code-based guide (no login, no app download)
- Full digital guidebook (all sections)
- AI chat (Gemini-powered)
- Local recommendations page
- Template-themed rendering
- Mobile-first responsive design
- **Full-screen property photo hero (Home tab)** — dark gradient overlay, white welcome text, city/country, host name, "Explore the guide" CTA, header hidden (2026-02-21)
- **Custom box layouts for Info tab detail views** — section-themed key info boxes, neutral content boxes, WiFi credential-card layout, emergency (red) and strict rules (amber) special boxes, no more markdown prose (2026-02-21)
- Interactive Leaflet maps with CartoDB Positron tiles (Map tab, GettingThereSheet, PlaceDetailSheet)
- PlaceDetailSheet: tap any place card or map marker for full details (address, map, description, host note, hours, directions)
- "Nearby" section with clickable horizontal place cards and interactive map markers
- Real recommendation data for Paris (Le Marais) and Chamonix properties
- **Functional Map tab with real Overpass API data** — for new properties, nearby restaurants/cafes/bars/attractions/transport/pharmacies fetched live from OpenStreetMap within 1.5km
- **Nominatim geocoding** — address-to-coordinates during host onboarding + geocoding fallback in guest-web MapTab

**Backend:**
- FastAPI async API (Python 3.11+)
- PostgreSQL 16 + SQLAlchemy + Alembic
- Hospitable OAuth 2.0 with encrypted token storage
- Gemini AI (guest chat) + Llama/HF fallback
- Anthropic Claude integration for guide generation (`claude-sonnet-4-5-20250929`)
- AI guide generation endpoint (`POST /v1/ai/generate-guide`) with GuideGeneratorService
- Mock Anthropic client for dev (no API key needed)
- Guide CRUD with access codes
- Knowledge base per property
- Conversation + escalation tracking

**Frontend (host-web):**
- Real AI service (`api/real/aiService.ts`) wired to backend
- Service toggle via `VITE_USE_REAL_AI` env flag

---

## Next (v1.1)

**Must-have for launch:**
- Property analyzer (auto-detect archetype: beach, mountain, city-historic, city-modern, country, luxury)
- Template selection engine (archetype x persona → variant with colors, tone, section emphasis)
- Template-aware AI prompts (inject variant context into Claude prompts)
- Local recommendations engine (Foursquare + persona-filtered categories)
- Multi-language support (auto-detect guest language, translate guide)
- QR code generation for printed materials
- Guest analytics (which sections viewed, time spent, chat topics)
- Email notifications for escalations
- Custom short URLs (needs.ai/CODE)
- Offline access (PWA)

**Nice-to-have:**
- OAuth login (Google, Apple)
- Image uploads for guide sections
- Dark mode for guest guide
- NFC tags

---

## Later (v2.0)

- Additional PMS integrations (Guesty, Hostaway, Lodgify)
- Upselling engine (late checkout, transfers, experiences — 10-20% commission)
- Multi-property templates (area guides reusable across properties)
- Review management
- SMS/WhatsApp guide delivery
- Scheduled messages (pre-arrival, during-stay, post-stay)
- Knowledge gap detection ("5 guests asked about X, add it to your guide")
- AI personality tuning
- Conversation learning

---

## Future (v3.0)

- White-label for property managers
- Smart home integration (door codes, thermostats)
- Revenue dashboard
- Guest CRM (repeat guest profiles)
- API for third parties
- Native mobile app for hosts
