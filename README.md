# Kettle Support

An AI customer-support workspace prototype for a fictional e-commerce coffee brand.

- **Customer side** (`/`) — Kettle's storefront with a floating chat widget powered by **Juno**, the AI support agent.
- **Admin side** (`/admin`) — A live support workspace where human specialists watch conversations, take over from Juno, search approved knowledge, and build new specialist agents from their own SOPs and call transcripts.

The two sides share a single live conversation thread, so a customer's chat and a specialist's reply land in the same place.

---

## Stack

- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** with custom design tokens (paper / ink / blueprint accent)
- **Vercel AI SDK** with the Anthropic provider (`claude-sonnet-4-5`)
- **Zod** for tool-input validation
- In-memory data stores backed by `globalThis` for the demo — no database

The app expects **`ANTHROPIC_API_KEY`** in your environment. It is only read by server-side API routes — the key never reaches the browser.

---

## Local setup

```bash
git clone <this-repo>
cd kettle-support
npm install
cp .env.example .env.local        # then paste your real key into .env.local
npm run dev
```

Open:

- http://localhost:3000 — customer storefront
- http://localhost:3000/admin — support ops workspace

To run on a different port: `PORT=3300 npm run dev`.

---

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server with hot reload |
| `npm run build` | Production build (also runs typecheck via Next) |
| `npm run start` | Run the production build |
| `npm run lint` | Next.js lint |
| `npm run typecheck` | TypeScript `tsc --noEmit` |

---

## What's inside

### Customer experience (`/`)

A storefront for **Kettle**, a fictional specialty-coffee subscription brand. A floating chat widget anchors the bottom-right. Juno handles common questions grounded in approved knowledge, and either resolves them or escalates to a human specialist. When a human joins, the customer's widget shows a session boundary and a "Maya joined the conversation" banner; their input then routes to the live conversation thread instead of back through Juno.

Session lifecycle:

- Customer asks Juno → Juno answers from approved KB or escalates
- After escalation, the customer sees a *"a specialist is being notified…"* state
- Once a human replies, the conversation continues live
- Maya (the human) can press **"ask: anything else?"** to send a wrap-up question
- Customer confirms `yes, all set` → session resolves. Or 3-minute silence → auto-resolve
- Refreshing the page starts a brand new session

### Support workspace (`/admin`)

Four tabs:

- **Cases** — the main workspace. Three-column layout: queue · live transcript + reply composer · customer context + knowledge search.
  - The conversation and reply composer dominate the center. Replies sent here appear in the customer's Juno chat live.
  - The right column shows a customer snapshot (signed in / guest / match pending), subscription details, recent order, prior cases. Below it: case facts, Juno's handoff summary, Juno's activity, and an inline knowledge search panel with `INSERT INTO REPLY` action.
  - Composer supports `reply to customer` vs `internal note`, citation chips, `Cmd/Ctrl + Enter` to send, unsaved-draft tracking, and `send & resolve`.
- **Live** — a real-time view of in-flight conversations across the system. Useful for jumping into a chat before it formally escalates.
- **Knowledge** — manage approved knowledge articles. Draft/approve/archive. Knowledge gaps surface here.
- **Agents** — build new specialist agents. Pick source files, pick skills, watch Claude generate knowledge + tools + integrations live, deploy. Deployed agents' knowledge gets pushed into Juno's approved KB and is available immediately.

### Approved knowledge

`lib/data/knowledge-base.ts` ships with 10 curated approved articles covering shipment status, subscription mechanics, billing, coffee guidance, returns, and food safety. Juno's `searchApprovedKnowledge` tool only ever sees `status === "approved"` articles — drafts and archived articles never reach customers.

### Agents

`lib/data/agent-store.ts` seeds six agents:

- **Juno** (primary)
- Delivery Concierge · Subscription Concierge · Personal Barista · Billing & Payment Guard · Coffee Quality Triage

The agent builder at `/admin → agents → + new agent` is fully functional: it streams a real Claude pipeline (researching → creating tests → running tests) and persists generated artifacts. Deploying an agent inserts its knowledge into the approved KB.

---

## Project structure

```
app/
  page.tsx                 storefront
  admin/page.tsx           cases / live / knowledge / agents shell
  api/
    chat/                  Juno chat endpoint (Vercel AI SDK + Anthropic)
    conversations/         shared customer ↔ admin conversation store
    cases/                 escalated case lifecycle
    cases/[caseId]/        case detail bundle (case + customer + sub + orders)
    knowledge/             list / patch knowledge articles
    knowledge/search/      keyword search (approved only)
    agents/                CRUD + streaming build pipeline
components/
  ChatWidget.tsx           Juno + handoff + wrap-up
  CaseWorkspace.tsx        transcript + composer + customer snapshot + KB search
  AgentsView.tsx           agent builder & list
lib/
  prompts.ts               Juno's system prompt
  tools.ts                 typed tool definitions for Juno
  types.ts                 shared types
  data/
    customers.ts           mock Kettle customers
    subscriptions.ts       mock coffee subscriptions with coffee prefs
    orders.ts              mock orders w/ roast/ship/delivered dates
    knowledge-base.ts      10 approved Kettle support articles
    seeded-cases.ts        pre-existing admin queue cases
    case-store.ts          in-memory case store
    conversation-store.ts  in-memory shared conversation store
    agent-store.ts         agent records
    skills-library.ts      14 reusable agent skills
    source-library.ts      source files an agent can be built from
docs/
  PRD.md                   product requirements
  BUILD_PLAN.md            implementation plan
  DEMO_SCRIPT.md           five-minute demo walkthrough
```

---

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the repo at https://vercel.com/new
3. Framework preset is auto-detected (Next.js). Default build command is fine.
4. **Required environment variable:** `ANTHROPIC_API_KEY` — paste the value in Vercel's project settings.
5. Deploy. The first build takes ~90 seconds.

The app has no database — all data lives in memory per server instance. Vercel's serverless functions get a fresh in-memory store on every cold start. For a longer-lived demo, deploy to a single long-running container (Vercel `Edge Runtime` isn't a fit here because some routes use Node-only APIs).

---

## What's deliberately out of scope

- Real authentication
- Real CRM / Stripe / carrier / Klaviyo integrations
- Persistent database
- Email or SMS delivery
- Refunds, replacements, or actual account mutations
- Production observability and rate limiting

See `docs/PRD.md` for the full scope-cut rationale.

---

## License

For demo use.
