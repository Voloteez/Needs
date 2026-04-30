# Needs Demo Video Script

**Target duration: 3-4 minutes**
**Audience: Potential beta users & investors**
**Goal: Show how Needs gives guests 24/7 AI support via a simple Airbnb link import**

---

## URLs

- **Host Dashboard**: http://localhost:5173 (full dashboard with sidebar, analytics, escalations)
- **Guest Chat**: http://localhost:3000/chat/cmlavnzj6000214aym85rx3p9 (branded AI chat)
- **Marketing Site**: http://localhost:3000 (landing page)

---

## Pre-Recording Checklist

- [ ] Both apps running:
  - `cd apps/host-web && npm run dev` (host dashboard on port 5173)
  - `npm run dev` from root (Next.js on port 3000 for guest chat + API)
- [ ] Open http://localhost:5173/dashboard — should show "Hello, Gaspard" with 3 properties
- [ ] Open http://localhost:3000/chat/cmlavnzj6000214aym85rx3p9 — should show "Le Marais Luxury Apartment"
- [ ] Browser cleaned up (no other tabs, bookmarks bar hidden)
- [ ] Screen recording tool ready (Loom or QuickTime)

---

## SCENE 1: Opening (15 seconds)

**Screen:** Marketing site at `localhost:3000` (the landing page with "your property just learned how to talk")

**Say:**
> "Hi — this is Gaspard from Needs. Let me show you exactly how Needs works and how easy it is to get started."

**Action:** Briefly show the landing page hero. Don't linger — move to the dashboard.

---

## SCENE 2: Host Dashboard (40 seconds)

**Action:** Open `localhost:5173/dashboard`

**Say:**
> "This is the host dashboard. At a glance, I can see all my properties, active guests, escalations, and my AI resolution rate."

**Point out:**
- The stats cards (Active Properties, Escalations, Questions, AI Resolution Rate)
- The property cards showing Le Petit Nid (with active guest John Smith), Villa Mediterranee (upcoming booking), and Chalet Alpin (setup needed)
- The escalation alert showing a pending guest question

**Say:**
> "I have 3 properties imported from Airbnb. Two are active with the AI concierge, one is still being set up."

---

## SCENE 3: Property Detail & Knowledge Base (50 seconds)

**Action:** Click into "Le Petit Nid" property card → goes to `/properties/prop-001`

**Say:**
> "Inside each property, I manage the knowledge base — everything the AI needs to know to help guests."

**Point out:**
- The knowledge completeness meter (85%)
- The category filters (Critical, Amenity, Local, Rules)
- Some knowledge items with questions and answers
- The "Guest Questions Need Answers" alert (showing real guest questions the AI couldn't answer)

**Say:**
> "The AI tracks what guests ask. When it doesn't know something, it escalates to me and I can add the answer right here. The AI gets smarter with every conversation."

---

## SCENE 4: Guest Chat Link & Sharing (45 seconds)

**Action:** Scroll up to the "Guest Chat Link" card

**Say:**
> "Each property gets a unique guest chat link."

**Action:** Show the copy link button and message template

**Say:**
> "You simply share this link with your guests before arrival — via Airbnb messages, WhatsApp, or any booking platform's scheduled messages. Each guest gets a personalized AI concierge. No app download. No friction. They just tap the link."

---

## SCENE 5: Guest Experience — English (45 seconds)

**Action:** Click "Preview" on the guest chat link (opens `localhost:3000/chat/...` in new tab)

**Say:**
> "This is what the guest sees. A clean, branded chat interface with the property name and suggested questions."

**Action:** Type "What's the WiFi password?" and send

**Say:**
> "Instant answer. The AI knows everything about this property because I filled in the knowledge base."

**Action:** Type "Where's the nearest good restaurant?" and send

**Say:**
> "It even knows local recommendations. And everything is powered by the knowledge you provide plus Foursquare data."

---

## SCENE 6: Onboarding — Paste Airbnb Link (30 seconds)

**Action:** Show the onboarding flow (login as new@needs.ai)

**Say:**
> "Getting started is dead simple. Just paste your Airbnb listing URL, and we auto-import everything — property name, photos, amenities, house rules. Then customize your guest guide with templates, colors, and modules. You're live in under 2 minutes."

---

## SCENE 7: Closing (15 seconds)

**Say:**
> "That's Needs — an AI concierge that knows your property inside and out, answers guests 24/7, and takes 30 seconds to set up. Join the beta at needs.ai."
