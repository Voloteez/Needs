# Product Overview

> One link. Every answer. Zero effort.

---

## What Is Needs?

Needs gives vacation rental hosts a **single link** they share with guests. That link opens:

1. **A digital guidebook** — WiFi, check-in, house rules, local recommendations
2. **An AI concierge** — guests ask any question, get an instant answer 24/7
3. **Local recommendations** — restaurants, attractions, services near the property

The AI knows everything in the guidebook plus the host's knowledge base. Guests get instant answers instead of waiting hours for a reply.

## The Problem

Hosts spend 2-3 hours daily answering repetitive questions:
- "What's the WiFi password?"
- "How do I check in?"
- "Where should I eat dinner?"

These come at all hours. Hosts either answer everything (burnout) or hire virtual assistants ($500+/month).

## The Solution

Host shares `needs.ai/MARAIS` → Guest opens it → Gets a complete guide + AI chat → Host sleeps through the night.

## Three Applications

| App | Port | Purpose |
|-----|------|---------|
| Backend (FastAPI) | 8000 | API server |
| Host Console (Vite+React) | 5173 | Host management dashboard |
| Guest Guide (Vite+React) | 3001 | Guest-facing guide + AI chat |

## Core Flow

```
Host signs up → Imports property from Airbnb
  → Answers a few key questions (check-in, rules, local picks)
  → AI generates a complete digital guide
  → Guide gets a unique access code (e.g., "MARAIS")
  → Host shares link with guests
  → Guest opens link → Sees guide → Chats with AI
  → Complex questions escalate to host
```
