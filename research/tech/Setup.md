# Environment Setup

> How to run everything locally.

---

## Prerequisites

- Node.js v24+, npm 11+
- Python 3.11+
- Docker & Docker Compose (for PostgreSQL + Redis)
- API keys: OpenAI/Gemini, Hospitable (optional)

## Environment Files

**Root `.env`**
```
DATABASE_URL="file:./dev.db"
```

**Root `.env.local`**
```
OPENAI_API_KEY=sk-...
JWT_SECRET=your-secret-key
```

**`apps/host-web/.env` and `apps/guest-web/.env`**
```
VITE_USE_MOCK=true
```
Set `VITE_USE_MOCK=false` to use real backend instead of mock data.

---

## First-Time Setup

```bash
# 1. Install dependencies
npm install
cd apps/host-web && npm install
cd ../guest-web && npm install
cd ../..

# 2. Start infrastructure
docker-compose up -d

# 3. Setup database
npx prisma db push
npx prisma db seed

# 4. Start servers (3 terminals)
cd apps/server && source venv/bin/activate && uvicorn main:app --reload --port 8000
cd apps/host-web && npm run dev
cd apps/guest-web && npm run dev
```

---

## URLs

| URL | What |
|-----|------|
| `http://localhost:3000` | Marketing site (Next.js) |
| `http://localhost:5173` | Host dashboard |
| `http://localhost:5173/login` | Host login |
| `http://localhost:5173/register` | Host registration |
| `http://localhost:5173/onboarding` | New property wizard |
| `http://localhost:5173/dashboard` | Main dashboard |
| `http://localhost:5173/properties` | Properties list |
| `http://localhost:5173/escalations` | Escalations |
| `http://localhost:5173/analytics` | Analytics |
| `http://localhost:5173/settings` | Settings |
| `http://localhost:3001/MARAIS` | Guest guide (Le Marais) |
| `http://localhost:3001/MARAIS/chat` | Guest AI chat |
| `http://localhost:3001/MARAIS/recommendations` | Guest recommendations |
| `http://localhost:8000` | FastAPI backend |
| `http://localhost:8000/docs` | Swagger docs |

---

## Test Accounts

| Account | Email | Password | State |
|---------|-------|----------|-------|
| Gaspard | `gaspard@needs.ai` | `Needs2026!` | Has properties + published guide (code: MARAIS) |
| Sarah | `new@needs.ai` | `Needs2026!` | Empty account → triggers onboarding |

### Gaspard's Property
- **Name:** Le Marais Luxury Apartment
- **Location:** 42 Rue de Turenne, Paris 75003
- **Knowledge items:** 15 (WiFi, check-in, parking, rules, amenities, restaurants, etc.)
- **Guide status:** Published
- **Access code:** `MARAIS`
- **Template:** modern-essential

---

## Resetting Data

```bash
npx prisma db push --force-reset
npx prisma db seed
```

## Creating Test Data via API

```bash
# Register a new user
curl -X POST http://localhost:8000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@test.com","password":"Test1234!"}'

# Create a property (with auth cookie from login)
curl -X POST http://localhost:8000/v1/properties \
  -H "Content-Type: application/json" \
  -H "Cookie: needs_token=<jwt>" \
  -d '{"name":"Test Property","location":"Paris"}'
```
