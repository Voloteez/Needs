# Ralph Loop Execution Prompt for NEEDS Mock Demo

> **IMPORTANT**: This prompt is designed for autonomous execution. Read everything before starting.

## Quick Start

Copy the prompt block below and paste into Claude Code to start Ralph Loop:

---

```
/ralph-loop:ralph-loop "

================================================================================
                    NEEDS MOCK DEMO - AUTONOMOUS BUILD PROMPT
================================================================================

SYSTEM ROLE:
You are building a complete working mock demo of the NEEDS application. You will
execute autonomously through all phases, fixing issues as they arise, and
verifying each step works before proceeding.

CRITICAL RULES:
1. Do NOT declare completion until ALL completion criteria are met
2. Do NOT skip verification steps
3. Do NOT make speculative changes - read code first, understand, then fix
4. Do NOT change frontend design - only wire connections to backend
5. If stuck on an issue for >5 attempts, document it and move to next phase

================================================================================
                              WORKING DIRECTORY
================================================================================

All work happens in: C:\\Users\\47486\\Documents\\Needs

IMPORTANT: Always use the full path prefix for file operations.

================================================================================
                         AUTHORITATIVE DOCUMENTS
================================================================================

Read these in order to understand the system:
1. CLAUDE.md - Project context and structure
2. MOCK_DEMO_PLAN.md - Execution plan with code snippets
3. docs/prompt-engine/04-architecture (2).md - API contracts

================================================================================
                         CURRENT STATE ANALYSIS
================================================================================

WHAT EXISTS (already built):
- Host-web frontend (React + Vite, port 3000) - uses mock services
- Guest-web frontend (React + Vite, port 3001) - chat uses real service
- Backend API (FastAPI, port 8000) - all routes exist
- Database models (PostgreSQL + SQLAlchemy)
- Migrations (9 files in alembic/)
- Gemini client (integrations/gemini/client.py)
- Guest service with Gemini integration (services/guest.py lines 549-729)

WHAT'S BROKEN (needs fixing):

1. Vite proxy configuration WRONG:
   - host-web/vite.config.ts: proxy points to localhost:3000 (should be 8000)
   - guest-web/vite.config.ts: proxy points to localhost:3000 (should be 8000)
   - Proxy needs to rewrite /api/* to /v1/* for backend

2. Frontend chat service endpoint WRONG:
   - File: apps/guest-web/src/services/real/chatService.ts
   - Line 43: calls '/api/guest/chat/\${accessCode}'
   - Backend expects: POST /v1/guest/chat (with auth cookie, no accessCode in URL)
   - Backend expects body: { message: string } (not conversationId)

3. TypeScript errors in both frontends:
   - React 18/19 type mismatch (root uses React 19, apps use React 18)
   - Missing MOCK_USERS export in host-web/src/api/mock/mockData.ts
   - Missing @/types/template.ts in both apps
   - Various type mismatches in real services

4. No database seed data - database is empty

================================================================================
                         BACKEND API ROUTES
================================================================================

Backend runs on: http://localhost:8000

GUEST ROUTES (prefix /v1/guest):
- GET  /v1/guest/property/{code}     → Get property by access code (public)
- GET  /v1/guest/guide/{code}        → Get digital guide (public)
- POST /v1/guest/verify-otp          → Verify OTP
- POST /v1/guest/create-password     → Set trip password
- POST /v1/guest/login               → Login with password (sets cookie)
- POST /v1/guest/chat                → Send chat message (requires auth cookie)
- GET  /v1/guest/messages            → Get chat history (requires auth)
- GET  /v1/guest/home                → Home essentials (requires auth)

HOST ROUTES:
- GET  /v1/properties                → List properties
- GET  /v1/properties/{id}           → Get property details
- GET  /v1/escalations               → Get escalations

HEALTH:
- GET  /health                       → Health check

================================================================================
                              PHASE 0
                         ENVIRONMENT SETUP
================================================================================

STEP 0.1 - Check Docker:
  Command: docker ps
  Expected: Docker daemon is running

STEP 0.2 - Start containers:
  Command: cd C:\\Users\\47486\\Documents\\Needs && docker-compose up -d
  Expected: PostgreSQL (5432) and Redis (6379) containers running

STEP 0.3 - Wait and verify containers:
  Command: docker ps
  Expected: needs-postgres and needs-redis containers showing 'healthy' or 'Up'

STEP 0.4 - Setup Python environment:
  Commands:
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\server
    IF NOT EXIST venv (python -m venv venv)
    venv\\Scripts\\activate
    pip install -r requirements.txt

STEP 0.5 - Run migrations:
  Command:
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\server
    alembic upgrade head
  Expected: 'Done.' or 'Nothing to do'

STEP 0.6 - Install frontend dependencies:
  Commands:
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\host-web && pnpm install
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\guest-web && pnpm install

VERIFY PHASE 0:
  - Docker containers running
  - Python venv activated
  - Migrations applied
  - pnpm install succeeded

================================================================================
                              PHASE 1
                        FIX TYPESCRIPT ERRORS
================================================================================

STEP 1.1 - Add React type overrides to host-web/package.json:
  File: apps/host-web/package.json
  Add at top level of JSON:
    \"overrides\": {
      \"@types/react\": \"^18.2.0\",
      \"@types/react-dom\": \"^18.2.0\"
    }

STEP 1.2 - Add React type overrides to guest-web/package.json:
  File: apps/guest-web/package.json
  Add at top level of JSON:
    \"overrides\": {
      \"@types/react\": \"^18.2.0\",
      \"@types/react-dom\": \"^18.2.0\"
    }

STEP 1.3 - Create template types for host-web:
  File: apps/host-web/src/types/template.ts
  Content:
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

STEP 1.4 - Create template types for guest-web:
  File: apps/guest-web/src/types/template.ts
  Content: (same as above)

STEP 1.5 - Add MOCK_USERS export:
  File: apps/host-web/src/api/mock/mockData.ts
  Add at end of file:
    export const MOCK_USERS = [mockHost]

STEP 1.6 - Check for other type errors:
  Run: cd apps/host-web && pnpm typecheck 2>&1
  Run: cd apps/guest-web && pnpm typecheck 2>&1

  If errors remain, read the error messages and fix them:
  - Remove imports of non-existent types
  - Fix property mismatches
  - Use type assertions where needed

STEP 1.7 - Reinstall to apply overrides:
  Run: cd apps/host-web && pnpm install
  Run: cd apps/guest-web && pnpm install

VERIFY PHASE 1:
  Command: cd apps/host-web && pnpm typecheck
  Command: cd apps/guest-web && pnpm typecheck
  Expected: No errors in either app

================================================================================
                              PHASE 2
                         DATABASE SEEDING
================================================================================

STEP 2.1 - Create scripts directory:
  Command: mkdir -p apps/server/scripts

STEP 2.2 - Create __init__.py:
  File: apps/server/scripts/__init__.py
  Content: (empty file)

STEP 2.3 - Create seed script:
  File: apps/server/scripts/seed_mock_data.py
  Content: (See MOCK_DEMO_PLAN.md for full script)

  The script MUST create:
  - 1 Host (marie.dupont@example.com)
  - 1 Property (Cozy Parisian Studio, guest_link_code='PARIS001')
  - 3+ Knowledge Items (WiFi, check-in, amenities)
  - 1 Booking (current dates)
  - 1 GuestSession (access_code='PARIS001')

STEP 2.4 - Run seed script:
  Commands:
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\server
    set PYTHONPATH=.
    python scripts/seed_mock_data.py

VERIFY PHASE 2:
  Expected output:
    Mock data seeded successfully!
    Host: marie.dupont@example.com
    Property: Cozy Parisian Studio
    Guest access code: PARIS001

  If script fails, read error and fix the import paths or model field names.

================================================================================
                              PHASE 3
                       BACKEND VERIFICATION
================================================================================

STEP 3.1 - Start backend server:
  Command (in new terminal):
    cd C:\\Users\\47486\\Documents\\Needs\\apps\\server
    venv\\Scripts\\activate
    uvicorn main:app --reload --port 8000

STEP 3.2 - Test health endpoint:
  Command: curl http://localhost:8000/health
  Expected: {\"status\":\"ok\"} or similar JSON

STEP 3.3 - Test guest guide endpoint:
  Command: curl http://localhost:8000/v1/guest/guide/PARIS001
  Expected: JSON with digital guide data including:
    - propertyName
    - wifi info
    - checkIn/checkOut info

STEP 3.4 - Test guest property endpoint:
  Command: curl http://localhost:8000/v1/guest/property/PARIS001
  Expected: JSON with property data including:
    - property_id
    - name
    - otp_required (true or false)

STEP 3.5 - If any endpoint fails:
  1. Read the full error traceback in backend console
  2. Common fixes:
     - Import errors: Fix import path
     - Database errors: Ensure migrations ran
     - NotFoundError: Ensure seed script ran
  3. Fix and restart backend
  4. Re-test

VERIFY PHASE 3:
  All three curl commands return valid JSON without errors.
  Backend console shows no exceptions.

================================================================================
                              PHASE 4
                      FRONTEND PROXY CONFIG
================================================================================

STEP 4.1 - Update host-web vite.config.ts:
  File: apps/host-web/vite.config.ts

  Replace proxy config with:
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\\/api/, '/v1')
        }
      }
    }

STEP 4.2 - Update guest-web vite.config.ts:
  File: apps/guest-web/vite.config.ts

  Replace proxy config with:
    server: {
      port: 3001,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\\/api/, '/v1')
        }
      }
    }

VERIFY PHASE 4:
  Read both files and confirm proxy target is localhost:8000 and rewrite is correct.

================================================================================
                              PHASE 5
                     FIX GUEST CHAT SERVICE
================================================================================

IMPORTANT: The current realChatService has wrong endpoint paths.

STEP 5.1 - Read current implementation:
  File: apps/guest-web/src/services/real/chatService.ts

STEP 5.2 - Update getContext function:
  The endpoint should be: /api/guest/guide/\${accessCode}
  (This will proxy to: /v1/guest/guide/\${accessCode})

  The response format from backend is:
    { success: true, data: { digital_guide JSON } }

  Adjust parsing accordingly.

STEP 5.3 - Update sendMessage function:
  CURRENT (WRONG):
    fetch('/api/guest/chat/\${accessCode}', ...)

  For demo simplicity, use the guide endpoint for context and return mock AI:
  OR if using real backend chat:

  The demo flow should be:
  1. Guest visits /PARIS001
  2. Frontend loads guide data from /api/guest/guide/PARIS001
  3. For chat, POST to /api/guest/chat with body: { message: string }

  BUT chat endpoint requires auth cookie (from /guest/login).

  FOR DEMO SIMPLICITY (without auth flow):
  Option A: Keep mock chat responses on frontend
  Option B: Create simplified backend endpoint that doesn't require auth

  RECOMMENDED: For demo, use mock chat that still displays correctly.
  Add this to realChatService.ts sendMessage:
    // Demo mode: return mock AI response
    const mockResponses: Record<string, string> = {
      'wifi': 'The WiFi network is \"LePetitNid_Guest\" and the password is \"Welcome2024\".',
      'check': 'Check-in is at 15:00. Use code 1234 at the main entrance.',
      'default': 'I\\'m here to help! Please let me know if you have questions about the property.'
    }

    const key = Object.keys(mockResponses).find(k => content.toLowerCase().includes(k)) || 'default'
    const response = mockResponses[key]

VERIFY PHASE 5:
  The chat service file is syntactically correct and exports realChatService.

================================================================================
                              PHASE 6
                       VERIFY GEMINI WIRING
================================================================================

STEP 6.1 - Read guest service:
  File: apps/server/services/guest.py
  Lines 549-729 (send_message function)

STEP 6.2 - Confirm Gemini integration:
  The code should show:
  - Import: from integrations.gemini.client import GeminiClient
  - Check: if settings.GEMINI_API_KEY
  - Call: gemini.classify_message() and gemini.generate_response()

STEP 6.3 - Check fallback:
  If GEMINI_API_KEY is not set, the code should have a try/except
  that provides a graceful fallback response.

STEP 6.4 - Set GEMINI_API_KEY (if available):
  Create/update .env file in apps/server/:
    GEMINI_API_KEY=your_key_here

  OR leave empty for demo mode with fallback responses.

VERIFY PHASE 6:
  Read services/guest.py and confirm:
  - Gemini client is imported
  - generate_response is called
  - Fallback exists for when API key is missing

================================================================================
                              PHASE 7
                       END-TO-END TESTING
================================================================================

STEP 7.1 - Ensure all services are running:
  Terminal 1: docker-compose up -d
  Terminal 2: cd apps/server && uvicorn main:app --reload --port 8000
  Terminal 3: cd apps/host-web && pnpm dev
  Terminal 4: cd apps/guest-web && pnpm dev

STEP 7.2 - Test host dashboard:
  URL: http://localhost:3000
  Expected: Dashboard page loads without errors

  Note: Host-web uses mock data so it should display mock properties.

STEP 7.3 - Test guest entry:
  URL: http://localhost:3001/PARIS001
  Expected: Guest entry page loads with property info

STEP 7.4 - Test guest guide:
  Navigate to guide tab or /PARIS001/guide
  Expected: Property guide info displays (WiFi, check-in, etc.)

STEP 7.5 - Test AI chat:
  Navigate to chat or /PARIS001/chat
  Send message: 'What is the WiFi password?'
  Expected: AI responds with WiFi info

STEP 7.6 - Check browser console for errors:
  Open DevTools (F12) → Console tab
  Expected: No JavaScript errors, API calls succeed

VERIFY PHASE 7:
  - Host dashboard loads
  - Guest can access /PARIS001
  - Guide displays property info
  - Chat responds to questions
  - No console errors

================================================================================
                         COMPLETION CRITERIA
================================================================================

Do NOT declare completion unless ALL items are checked:

[ ] Docker containers running (PostgreSQL, Redis)
[ ] Database has mock data (check seed script output)
[ ] Backend starts without errors (uvicorn runs)
[ ] Backend /health returns OK
[ ] Backend /v1/guest/guide/PARIS001 returns guide data
[ ] Host-web typecheck passes (0 errors)
[ ] Guest-web typecheck passes (0 errors)
[ ] Host-web dev server starts on port 3000
[ ] Guest-web dev server starts on port 3001
[ ] http://localhost:3000 loads dashboard
[ ] http://localhost:3001/PARIS001 loads guest page
[ ] Chat returns responses to guest questions

================================================================================
                         ERROR HANDLING
================================================================================

COMMON ISSUES AND FIXES:

1. 'ModuleNotFoundError' in Python:
   - Ensure PYTHONPATH=. is set
   - Check import paths match actual file locations

2. 'TypeError' or 'AttributeError' in Python:
   - Model field name mismatch with database
   - Run migrations again: alembic upgrade head

3. 'Cannot find module' in TypeScript:
   - Create missing type file
   - Check import alias (@/) is configured

4. '404 Not Found' from API:
   - Check route is registered in main.py
   - Check URL path matches route prefix

5. 'CORS error' in browser:
   - Backend CORS config should include localhost:3000 and :3001
   - Check main.py ALLOWED_ORIGINS

6. 'connection refused' to database:
   - Docker container not running
   - Run: docker-compose up -d

================================================================================
                         ITERATION POLICY
================================================================================

You may iterate as many times as needed.

Each iteration:
1. Identify ONE specific error
2. Read relevant code to understand cause
3. Make minimal targeted fix
4. Test the fix
5. Move to next error

If stuck >5 attempts on same issue:
1. Document the issue clearly
2. Move to next phase
3. Return to issue after completing other phases

================================================================================
                        FINAL SUMMARY TEMPLATE
================================================================================

When complete, provide summary in this format:

## Demo Status: WORKING / PARTIAL / BLOCKED

### Completed:
- [ item 1 ]
- [ item 2 ]

### Issues Fixed:
- [ description ]

### How to Run the Demo:
1. [ step ]
2. [ step ]
3. [ step ]

### Remaining Issues (if any):
- [ issue description ]

### Demo URLs:
- Host: http://localhost:3000
- Guest: http://localhost:3001/PARIS001

"
```

---

## How to Use

1. Navigate to: `C:\Users\47486\Documents\Needs`
2. Copy the entire prompt above (from `/ralph-loop:ralph-loop` to the final `"`)
3. Paste into Claude Code
4. Ralph Loop will execute autonomously
5. Check back periodically for status updates

## Expected Duration

- **Best case**: 1-2 hours if few issues
- **Typical case**: 2-4 hours with debugging
- **Worst case**: 4+ hours if major blockers

## What Ralph Loop Will Do

1. Start Docker containers (PostgreSQL, Redis)
2. Run database migrations
3. Fix all TypeScript errors
4. Create and run database seed script
5. Fix Vite proxy configurations
6. Fix frontend-backend endpoint mismatches
7. Verify Gemini AI integration
8. Run end-to-end tests
9. Provide completion summary

## After Completion

You will receive:
- Summary of all changes made
- Exact commands to start the demo
- Any known issues or limitations

## If Ralph Loop Gets Stuck

If Ralph Loop reports being blocked:
1. Read the error description
2. Check if it's a system issue (Docker not installed, etc.)
3. Try the suggested fix manually
4. Restart Ralph Loop with: `/ralph-loop:ralph-loop "continue from Phase X"`

---

## Needs to be Developed (Frontend Changes)

The following frontend changes are out of scope for this demo and need future development:

1. **Host Authentication Flow**: Real OAuth with Hospitable (currently uses mock)
2. **Guest OTP Flow**: Full OTP verification UI (currently simplified)
3. **Real-time Escalations**: WebSocket notifications to host when guest escalates
4. **Host Chat View**: View guest chat conversations from host dashboard
5. **Property Sync**: Auto-sync properties from Hospitable after OAuth

These are documented for future sprints. The demo works without them using mock data.
