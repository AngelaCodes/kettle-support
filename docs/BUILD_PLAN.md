# Build Plan: NorthStar AI Support Agent

**Total Time Budget:** 2 hours  
**Target:** Working, polished demo ready for recording  
**Deployment:** Vercel-ready Next.js application

---

## Pre-Build Checklist

Before starting the timer:

- [ ] Anthropic API key obtained and ready
- [ ] Node.js 18+ installed
- [ ] Code editor configured (VS Code or similar)
- [ ] GitHub repository created (public or private)
- [ ] Vercel account ready for deployment
- [ ] PRD and demo script reviewed
- [ ] Coffee/water within reach

---

## Build Strategy

### Core Principle: Protect the End-to-End Demo First

**Priority order:**
1. One complete customer → admin escalation flow (Scenario C)
2. Customer chat widget foundation
3. Admin portal case view
4. Knowledge-based self-serve flow (Scenario B)
5. Account lookup flow (Scenario A)
6. Visual polish and error handling

**Why this order:**  
The escalation workflow is the core product thesis. Everything else adds value but isn't required to prove the concept.

---

## Hour-by-Hour Plan

### Block 1: Foundation + Escalation Path (0:00 - 0:30)

**Goal:** Bootstrap Next.js app + create simplest possible chat → case → admin flow

**Tasks:**
1. **0:00 - 0:05** — Project setup
   ```bash
   npx create-next-app@latest northstar-support --typescript --tailwind --app
   cd northstar-support
   npm install ai @ai-sdk/anthropic zod
   npm install -D @types/node
   ```

2. **0:05 - 0:10** — Environment setup
   - Create `.env.local` with `ANTHROPIC_API_KEY=...`
   - Create `.env.example` (no key, just placeholder)
   - Add `.env.local` to `.gitignore`

3. **0:10 - 0:15** — Mock data structures
   - Create `/lib/data/customers.ts` with 3 customers (Sarah, Marcus, Elena)
   - Create `/lib/data/cases.ts` with in-memory case store (array + helper functions)
   - Keep it minimal: just Customer, Subscription, SupportCase interfaces

4. **0:15 - 0:25** — Core chat API route
   - Create `/app/api/chat/route.ts`
   - Use Vercel AI SDK's `streamText` with Anthropic provider
   - Implement ONE tool: `createSupportCase`
   - Hardcode simple system prompt: "You are a support agent. When uncertain, use createSupportCase tool."
   - Test with curl: `curl -X POST http://localhost:3000/api/chat -d '{"messages":[{"role":"user","content":"Help"}]}'`

5. **0:25 - 0:30** — Verify tool calling works
   - Send test message that triggers case creation
   - Check case appears in cases.ts store (add console.log)
   - **Checkpoint:** Tool calling functional, case store working

**Deliverable:** API route that can create a support case via tool call

---

### Block 2: Customer Chat Widget (0:30 - 0:55)

**Goal:** Minimal chat UI that customers can interact with

**Tasks:**
1. **0:30 - 0:35** — Basic homepage
   - Create `/app/page.tsx` with simple NorthStar product hero
   - Content: "NorthStar: Customer Intelligence Platform" + brief tagline
   - Add "Demo Mode" badge in top-right corner
   - No complex styling yet, just structure

2. **0:35 - 0:50** — Chat widget component
   - Create `/components/ChatWidget.tsx`
   - Fixed position bottom-right, collapsible
   - Use Vercel AI SDK's `useChat` hook
   - Components:
     - Collapsed state: "Need help?" button
     - Expanded state: message list + input field
     - Message bubbles (customer left, assistant right)
     - Text input with send button
   - Use basic Tailwind styling (rounded corners, shadows, padding)
   - Add streaming response handling (useChat handles this)

3. **0:50 - 0:55** — Connect widget to API
   - Configure useChat to call `/api/chat`
   - Test: Open widget, send message, see streaming response
   - Test: Send "My export is failing urgently" → should trigger tool call
   - **Checkpoint:** Customer can chat and trigger case creation

**Deliverable:** Working chat widget on homepage

---

### Block 3: Admin Portal - Case View (0:55 - 1:20)

**Goal:** Support specialists can see escalated cases

**Tasks:**
1. **0:55 - 1:00** — Admin page shell
   - Create `/app/admin/page.tsx`
   - Three-column layout using Tailwind grid
   - Column 1 (30%): Case queue placeholder
   - Column 2 (45%): Case detail placeholder
   - Column 3 (25%): Action controls placeholder

2. **1:00 - 1:05** — Case API endpoint
   - Create `/app/api/cases/route.ts`
   - GET endpoint returns all cases from cases.ts store
   - POST endpoint for updating case status

3. **1:05 - 1:15** — Case queue component
   - Create `/components/CaseQueue.tsx`
   - Fetch cases from `/api/cases` on mount
   - Map over cases, display card for each:
     - Case ID, customer name, category, priority badge, created time
   - Make cards clickable to select case
   - Highlight selected case

4. **1:15 - 1:20** — Case detail component
   - Create `/components/CaseDetail.tsx`
   - Display selected case:
     - Customer context section (name, email, plan, account status)
     - Transcript (message list with timestamps)
     - Escalation reason
     - AI handoff summary
     - Suggested response (read-only text for now)
   - **Checkpoint:** Can see escalated case in admin portal

**Deliverable:** Admin portal showing cases created from chat

---

### Block 4: Knowledge Base + Self-Serve Flow (1:20 - 1:40)

**Goal:** Agent can answer how-to questions using approved articles

**Tasks:**
1. **1:20 - 1:25** — Knowledge base data
   - Create `/lib/data/knowledge-base.ts`
   - Add 5 approved articles as TypeScript objects:
     - "How to invite teammates"
     - "Assigning user permissions"
     - "Analytics dashboard access"
     - "Troubleshooting export failures"
     - "Subscription activation process"
   - Keep content brief (3-5 bullet points per article)

2. **1:25 - 1:30** — searchApprovedKnowledge tool
   - Create `/lib/tools/knowledge-tools.ts`
   - Implement `searchApprovedKnowledge(query: string)`
   - Simple keyword matching (query.toLowerCase() matches title or keywords)
   - Return only `status: 'approved'` articles
   - Add to tool registry in `/app/api/chat/route.ts`

3. **1:30 - 1:35** — Update system prompt
   - Enhance system prompt to use approved knowledge for how-to questions
   - "When customer asks how to do something, use searchApprovedKnowledge tool. Only cite approved articles. If no approved article exists, escalate."

4. **1:35 - 1:40** — Test Scenario B
   - In chat: "How do I invite a teammate?"
   - Verify agent calls searchApprovedKnowledge tool
   - Verify response includes steps from approved article
   - **Checkpoint:** Knowledge-based self-serve works

**Deliverable:** Agent answers how-to questions from approved knowledge

---

### Block 5: Account Lookup + Scenario A (1:40 - 1:50)

**Goal:** Agent can check customer account data

**Tasks:**
1. **1:40 - 1:43** — Customer lookup tools
   - Create `/lib/tools/customer-tools.ts`
   - Implement `lookupCustomerAccount(customerId: string)`
   - Implement `lookupSubscriptionStatus(accountId: string)`
   - Mock returns from customers.ts data

2. **1:43 - 1:46** — Add tools to agent
   - Register tools in `/app/api/chat/route.ts`
   - Update system prompt: "When customer has activation or access issues, check their account and subscription status using tools."

3. **1:46 - 1:50** — Test Scenario A
   - In chat: "I upgraded but can't access analytics"
   - Verify agent calls customer lookup tools
   - Verify response references actual account status
   - Verify escalation if issue unresolvable
   - **Checkpoint:** Account lookup flow works

**Deliverable:** Agent checks account data for activation issues

---

### Block 6: Polish + Admin Actions (1:50 - 2:00)

**Goal:** Make demo feel polished and complete

**Tasks:**
1. **1:50 - 1:53** — Admin action controls
   - Add "Resolve Case" button in case detail
   - Add "Mark as Product Bug" button
   - Wire up to `/api/cases` POST endpoint
   - Show success toast message after action

2. **1:53 - 1:56** — Activity states in chat
   - Add loading states during tool calls
   - Show customer-safe messages:
     - "Checking your account..."
     - "Reviewing our help articles..."
     - "Creating a request for our support team..."
   - Use Vercel AI SDK's tool call events

3. **1:56 - 1:59** — Visual polish
   - Add suggested prompts to chat widget
   - Improve spacing and typography
   - Add "Demo Mode" label to admin portal
   - Ensure responsive layout works on laptop screen
   - Add favicon

4. **1:59 - 2:00** — Quick smoke test
   - Run all three scenarios end-to-end
   - Fix any obvious bugs
   - **Final Checkpoint:** Demo ready for recording

**Deliverable:** Polished, demo-ready application

---

## Must-Have Before Recording Checklist

Review this before starting the demo recording:

**Functionality:**
- [ ] Customer can open chat widget and send messages
- [ ] AI responses stream in real-time
- [ ] Scenario A (activation issue) works reliably
- [ ] Scenario B (how-to question) uses approved knowledge
- [ ] Scenario C (urgent error) escalates to admin portal
- [ ] Newly created case appears immediately in `/admin`
- [ ] Case detail shows transcript, customer context, and AI summary
- [ ] Admin can resolve a case or mark as product bug

**Quality:**
- [ ] No console errors in browser
- [ ] No TypeScript errors
- [ ] Chat widget is visually clean and functional
- [ ] Admin portal layout is clear and organized
- [ ] Activity states use customer-safe language
- [ ] No exposed tool names or raw JSON in UI

**Safety:**
- [ ] API key is in `.env.local` (not committed)
- [ ] `.env.local` is in `.gitignore`
- [ ] Agent does not invent facts unsupported by tools/knowledge
- [ ] Agent escalates when uncertain

**Deployment:**
- [ ] Code pushed to GitHub
- [ ] Vercel deployment succeeds
- [ ] Environment variables configured in Vercel
- [ ] Production build works without errors

---

## Only If Time Remains (Nice-to-Have)

If you finish early, add these in priority order:

**Priority 1 (adds 5 minutes):**
- [ ] Add troubleshooting guide tool for Scenario A/C
- [ ] Show "NEW" badge on recently created cases in admin queue
- [ ] Add timestamps to messages in chat

**Priority 2 (adds 10 minutes):**
- [ ] Make suggested response editable in admin portal
- [ ] Add case queue filters (Open, Escalated, Resolved tabs)
- [ ] Add priority color coding (red=high, yellow=medium, gray=low)

**Priority 3 (adds 15 minutes):**
- [ ] Persist chat history in localStorage
- [ ] Add real-time case refresh in admin (polling every 5s)
- [ ] Add simulated "Send Response" action with confirmation dialog

**Do NOT add unless explicitly requested:**
- Authentication (waste of time for demo)
- Database (localStorage or in-memory is fine)
- Complex styling (basic Tailwind is enough)
- Mobile responsive (desktop-first is fine)
- Animations (except basic transitions)

---

## Recovery Plan: If Agent/Tool Integration Is Not Working

If you're 60+ minutes in and tool calling isn't working reliably:

**Fallback Option 1: Simulated Tool Calling (15 min pivot)**
- Remove real tool calling from agent
- Create a simple message classifier in API route (keyword matching)
- If message contains "export" or "failing" → create case directly
- If message contains "how to" → return hardcoded knowledge article
- Still shows complete customer → admin workflow

**Fallback Option 2: Wizard of Oz Demo (10 min pivot)**
- Pre-create support cases manually
- Customer chat sends messages to API but always escalates
- Admin portal shows pre-seeded cases with rich context
- Focus demo on the handoff quality and admin UX, not agent intelligence

**Fallback Option 3: Frontend-Only Demo (5 min pivot)**
- Skip real API calls entirely
- Use setTimeout to simulate streaming responses
- Hardcode responses for the three scenarios
- Still demonstrates the complete UI workflow

**Use fallback if:**
- Anthropic API is down or rate-limited
- Tool calling is not triggering correctly after 20 min debugging
- Vercel AI SDK issues block progress
- You're at 1:15 elapsed and basic chat isn't working

---

## Exact File Structure

For reference, here's the expected directory tree:

```
northstar-support/
├── .env.local              # API key (DO NOT COMMIT)
├── .env.example            # Template for env vars
├── .gitignore
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Customer homepage with chat widget
│   ├── admin/
│   │   └── page.tsx        # Support team portal
│   └── api/
│       ├── chat/
│       │   └── route.ts    # Main chat endpoint (Vercel AI SDK)
│       └── cases/
│           └── route.ts    # GET/POST cases for admin portal
├── components/
│   ├── ChatWidget.tsx      # Floating chat component
│   ├── CaseQueue.tsx       # Admin case list
│   ├── CaseDetail.tsx      # Admin case detail view
│   └── SupportCopilot.tsx  # Admin action controls
├── lib/
│   ├── agent.ts            # Agent orchestration (if needed)
│   ├── prompts/
│   │   └── system-prompt.ts # Agent system prompt
│   ├── tools/
│   │   ├── customer-tools.ts   # Account and subscription lookup
│   │   ├── knowledge-tools.ts  # Knowledge base search
│   │   └── case-tools.ts       # Case creation and updates
│   └── data/
│       ├── customers.ts        # Mock customer data
│       ├── subscriptions.ts    # Mock subscription data
│       ├── knowledge-base.ts   # Approved articles
│       └── cases.ts            # In-memory case store
└── public/
    └── favicon.ico
```

---

## GitHub Checklist

Before deploying:

- [ ] Initialize git: `git init`
- [ ] Create `.gitignore` including:
  ```
  node_modules/
  .next/
  .env*.local
  .DS_Store
  ```
- [ ] Create repository on GitHub
- [ ] Add remote: `git remote add origin <repo-url>`
- [ ] Commit code: `git add . && git commit -m "Initial NorthStar support agent demo"`
- [ ] Push: `git push -u origin main`
- [ ] Verify `.env.local` was NOT pushed (check GitHub repo)

---

## Vercel Deployment Checklist

**Initial Setup:**
1. [ ] Go to vercel.com/new
2. [ ] Import GitHub repository
3. [ ] Framework: Next.js (auto-detected)
4. [ ] Root directory: `./` (default)
5. [ ] Build command: `npm run build` (default)

**Environment Variables:**
1. [ ] Add `ANTHROPIC_API_KEY` in Vercel dashboard
2. [ ] Add `NEXT_PUBLIC_DEMO_MODE=true`
3. [ ] Save and redeploy if needed

**Post-Deployment:**
1. [ ] Visit deployment URL
2. [ ] Test customer chat (all three scenarios)
3. [ ] Test admin portal (case queue and detail view)
4. [ ] Check browser console for errors
5. [ ] Verify no API key exposure (check Network tab)

**Common Deployment Issues:**
- **Build fails:** Check TypeScript errors, missing dependencies
- **API key not working:** Verify env var spelling in Vercel dashboard
- **API routes 404:** Ensure `app/api/` routes are named `route.ts` not `index.ts`
- **CORS errors:** Should not happen with Next.js API routes, but check if calling external APIs

---

## Time Tracking During Build

Set a timer and log your progress:

| Time | Checkpoint | Status |
|------|------------|--------|
| 0:00 | Start timer | |
| 0:30 | Tool calling works | |
| 0:55 | Chat widget functional | |
| 1:20 | Admin portal shows cases | |
| 1:40 | Knowledge base self-serve works | |
| 1:50 | Account lookup works | |
| 2:00 | Demo ready | |

**If you're behind schedule at any checkpoint:**
- Skip polish tasks
- Defer nice-to-have features
- Use recovery plan if needed
- Focus on one working end-to-end flow

---

## Pre-Recording Final Check

Before hitting record:

1. **Clear browser state:**
   - Clear localStorage
   - Clear console
   - Refresh both pages

2. **Test all three scenarios in order:**
   - Scenario B (how-to) → self-serve
   - Scenario A (activation) → lookup or escalate
   - Scenario C (urgent error) → escalate

3. **Verify admin portal:**
   - Case appears immediately
   - Transcript is complete
   - AI summary is present
   - Actions work (resolve, mark as bug)

4. **Check visual quality:**
   - No broken layouts
   - Text is readable
   - Loading states appear correctly
   - No console errors

5. **Prepare demo script:**
   - Have `docs/DEMO_SCRIPT.md` open
   - Practice the 5-minute walkthrough once
   - Have scenario messages ready to copy-paste

---

## What NOT to Build

To protect the two-hour timeline, explicitly skip:

- Authentication system
- Real database (use in-memory or localStorage)
- Email sending
- SMS notifications
- Real CRM integrations
- Vector database for knowledge base
- Advanced analytics dashboards
- Multi-agent orchestration
- Voice/call support
- Mobile app
- Complex animations
- Dark mode toggle
- Accessibility certification (basic semantics only)
- Internationalization
- Rate limiting
- Monitoring/alerting setup
- CI/CD pipelines beyond Vercel auto-deploy

**If you're tempted to add something not in the plan:**  
Ask: "Is this required for the 5-minute demo recording?" If no, skip it.

---

## Success Criteria

The build is complete when:

1. A customer can send a message in the chat widget
2. The agent can answer a how-to question using approved knowledge
3. The agent can check customer account data
4. The agent can escalate an urgent issue
5. The escalated case appears immediately in the admin portal
6. A support specialist can view case details and take action
7. The application is deployed on Vercel
8. All three demo scenarios work reliably

That's it. Anything beyond this is optional polish.

---

## Post-Build Retrospective (After Demo Recording)

After recording the demo, reflect:

**What went well:**
- Which parts were built faster than expected?
- Which tools/libraries saved time?
- What would you reuse in the next demo?

**What was challenging:**
- Which parts took longer than planned?
- What bugs or issues slowed progress?
- What would you do differently?

**Time allocation:**
- How much time did you spend on each block?
- Where did you deviate from the plan?
- What was skipped due to time constraints?

This feedback improves future demo builds.

---

*Build plan version 1.0 — Two-hour sprint for NorthStar AI Support Agent demo*
