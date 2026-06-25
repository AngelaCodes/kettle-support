# Demo Script: NorthStar AI Support Agent

**Duration:** 5 minutes  
**Format:** Screen recording with voiceover  
**Audience:** Technical hiring managers and product leaders  
**Tone:** Principal PM — clear, commercially aware, safety-minded

---

## Script Overview

This five-minute demo proves that an AI support agent can safely automate bounded support workflows while creating high-quality human handoffs when automation reaches its limits.

**Narrative arc:**
1. Problem and deliberate scope (0:00 - 0:30)
2. Product decisions (0:30 - 1:00)
3. Architecture (1:00 - 1:30)
4. Customer experience (1:30 - 3:30)
5. Support team portal (3:30 - 4:30)
6. Tradeoffs and what's left out (4:30 - 5:00)

---

## Pre-Demo Setup Checklist

**Before recording:**
- [ ] Clear browser cache and localStorage
- [ ] Open two browser tabs:
  - Tab 1: Customer page (`http://localhost:3000` or production URL)
  - Tab 2: Admin portal (`http://localhost:3000/admin`)
- [ ] Position tabs for easy switching during recording
- [ ] Clear browser console (no errors visible)
- [ ] Test audio levels
- [ ] Close unnecessary applications (Slack, email, etc.)
- [ ] Put phone on Do Not Disturb
- [ ] Have water nearby (speak clearly for 5 minutes)
- [ ] Review script one more time

**Pre-load demo messages:**
- Scenario B: "How do I invite a teammate and assign permissions?"
- Scenario C: "My export keeps failing and I need the report for a board meeting today."

---

## Demo Script: Full Transcript

### Section 1: Problem and Deliberate Scope (0:00 - 0:30)

**[Screen: Show customer page with chat widget]**

**Voiceover:**

"Hi, I'm [Your Name]. Today I'm showing you an AI customer-support agent I built in two hours as a product and technical interview exercise.

The product thesis is deliberately narrow: **automate only bounded, information-rich support workflows where we can use trusted knowledge or customer data. When uncertainty or operational risk is high, create a clean, well-contextualized human handoff instead of guessing.**

This is not a demo about maximizing automation rate. It's a demo about **safe automation** and **high-quality escalation**.

What you'll see:
- A customer interacts with an AI support agent on a B2B SaaS website
- The agent either resolves simple requests or escalates complex ones
- When escalated, a support specialist sees a fully contextualized case with a suggested response

Let's start with the product decisions."

---

### Section 2: Product Decisions (0:30 - 1:00)

**[Screen: Keep customer page visible, possibly show PRD document briefly]**

**Voiceover:**

"This demo focuses on **three bounded support workflows:**

**First: How-to questions.** The agent uses only approved knowledge articles. If no approved article exists, it escalates rather than guessing. This keeps answers consistent and trustworthy.

**Second: Activation and account issues.** The agent looks up real customer and subscription data, then provides troubleshooting steps. It never claims to have changed an account unless a tool confirms it.

**Third: Urgent technical errors.** The agent recognizes urgency, gathers minimal context, and escalates with full details to a human specialist.

For all three scenarios, the agent follows one rule: **if you can't ground the answer in approved knowledge or tool-returned data, escalate.**

Now let's look at how this works under the hood."

---

### Section 3: Architecture (1:00 - 1:30)

**[Screen: Show architecture diagram or draw simple flowchart on screen]**

**Voiceover:**

"The architecture is straightforward:

**Customer-facing:** A floating chat widget on the NorthStar website. Customers send messages, and the AI responds in real-time.

**Server-side agent:** The agent runs on a Next.js API route using the Vercel AI SDK and Claude 3.5 Sonnet. The agent has access to **typed tools** — structured functions for specific tasks:
- Looking up customer accounts
- Searching approved knowledge articles
- Retrieving troubleshooting guides
- Creating support cases for human review

**Data layer:** For this demo, customer data, subscription details, and knowledge articles are stored as local TypeScript objects. In production, these would connect to a CRM, billing system, and knowledge base.

**Support team portal:** When the agent escalates, it creates a case in a shared case store. The case immediately appears in the admin portal with full context: the conversation transcript, customer details, AI handoff summary, escalation reason, and a drafted response.

The key insight: **the customer chat and admin portal are one connected system.** When the agent escalates, the handoff is instant and complete.

Now let's see it in action."

---

### Section 4: Customer Experience (1:30 - 3:30)

#### Demo Flow 1: How-To Question (1:30 - 2:15)

**[Screen: Customer page, chat widget collapsed]**

**Voiceover:**

"First, let's show a how-to question — the simplest scenario."

**[Action: Click chat widget, it expands]**

"A customer opens the chat. They see a welcome message and suggested prompts."

**[Action: Type or paste: "How do I invite a teammate and assign permissions?"]**

"The customer asks: *How do I invite a teammate and assign permissions?*"

**[Action: Send message, watch response stream]**

"The agent identifies this as a product how-to question. You'll notice it says *'Reviewing our help articles...'* — this is the agent using the `searchApprovedKnowledge` tool behind the scenes."

**[Action: Wait for full response to appear]**

"The agent returns a clear, step-by-step answer grounded in an approved knowledge article. It doesn't invent features or guess at product behavior. It only uses approved content.

This is the ideal case: **fast, accurate, grounded self-service.**"

---

#### Demo Flow 2: Urgent Technical Error (2:15 - 3:30)

**[Screen: Still in chat widget, scroll to show previous message, or refresh to start new conversation]**

**Voiceover:**

"Now let's show the more interesting case: **escalation.**"

**[Action: Type or paste: "My export keeps failing and I need the report for a board meeting today."]**

"The customer says: *My export keeps failing and I need the report for a board meeting today.*

Notice two signals here: a **technical error** (export failing) and **high urgency** (board meeting today)."

**[Action: Send message, watch agent activity]**

"The agent recognizes both. You'll see it says *'Looking for troubleshooting steps...'* — it's checking for a troubleshooting guide."

**[Action: Wait for agent to respond]**

"The agent provides troubleshooting steps, but it also recognizes this is **high-urgency** and the issue is **unresolved**. It doesn't promise the error is fixed. Instead, it escalates."

**[Action: Wait for agent to say it's creating a support case]**

"You'll see: *'Creating a request for our support team...'*

The agent uses the `createSupportCase` tool. It sends the full conversation, customer context, urgency level, escalation reason, a handoff summary, and a drafted response — all in one structured payload."

**[Action: Agent confirms case creation with case number]**

"The customer gets a confirmation: *'I've created a support request. A specialist will review your request and respond within 4 hours. Your case number is CS-1234.'*

**Clear next steps. Realistic expectations. No over-promising.**

Now let's switch to the support team portal."

---

### Section 5: Support Team Portal (3:30 - 4:30)

**[Screen: Switch to admin portal tab]**

**Voiceover:**

"This is the admin portal where support specialists work escalated cases."

**[Action: Show case queue on the left]**

"On the left, you see the case queue. The case we just created — CS-1234 — appears immediately at the top. It's tagged as high priority and shows the customer name, category, and urgency."

**[Action: Click on the new case]**

"When I click on it, the case detail loads in the center column."

**[Action: Scroll through case detail]**

"Here's what the support specialist sees:

**Customer context:** Name, account plan, subscription status — everything they need to understand who they're helping.

**Full transcript:** The complete conversation, so they don't have to ask the customer to repeat themselves.

**AI activity timeline:** A summary of what the agent did — searched troubleshooting guides, recognized urgency, created the escalation.

**Escalation rationale:** A one-sentence explanation: *'Customer reports unresolved export failure with urgent deadline.'*

**AI handoff summary:** A concise, two-sentence summary of the issue.

**Recommended next steps:** Specific actions the specialist should consider, like checking export service logs or verifying the customer's file format.

**Suggested response draft:** A professional, empathetic reply the specialist can edit or send as-is."

**[Action: Show action buttons on the right]**

"In the right column, the specialist can:
- Resolve the case
- Mark it as a product bug for the engineering team
- Edit and send the drafted response
- Add internal notes

Everything they need to resolve this case **faster and with more context** than if they had received a generic 'customer needs help' notification."

**[Action: Click 'Resolve Case' button to show it works]**

"When they resolve the case, it moves to the resolved queue. Done."

---

### Section 6: Tradeoffs and What's Left Out (4:30 - 5:00)

**[Screen: Return to customer page or show both tabs side-by-side]**

**Voiceover:**

"So what's deliberately left out?

This is a **two-hour demo**. It focuses on proving one complete workflow: **safe automation and high-quality escalation.**

What's not here:
- **Omnichannel support** (email, SMS, phone) — this is web chat only
- **Real integrations** — no Salesforce, Zendesk, Stripe, or production APIs
- **Authentication** — it's an open demo
- **Vector search** — simple keyword matching is enough for five approved articles
- **Production observability** — no logging, monitoring, or alerting beyond console output

Before production, you'd add:
- Real CRM and helpdesk integrations
- Role-based access control for the admin portal
- Email and multi-channel support
- Semantic search over a full knowledge base
- SLA tracking and escalation policies
- Compliance controls and audit logs

But the **core product thesis** is proven: **safe, bounded automation with clean human handoff.**

**[Screen: Fade to thank you slide or end screen]**

"Thanks for watching. Questions welcome."

---

## Timing Breakdown

| Time Range | Section | Key Points |
|------------|---------|------------|
| 0:00 - 0:30 | Problem & Scope | Product thesis: safe automation + high-quality escalation |
| 0:30 - 1:00 | Product Decisions | Three workflows: how-to, activation, urgent errors |
| 1:00 - 1:30 | Architecture | Customer chat → agent + tools → support portal |
| 1:30 - 2:15 | Customer Demo 1 | How-to question resolved with approved knowledge |
| 2:15 - 3:30 | Customer Demo 2 | Urgent error escalated to support team |
| 3:30 - 4:30 | Admin Portal | Support specialist views case with full context |
| 4:30 - 5:00 | Tradeoffs | What's left out and what's needed for production |

---

## Visual Aids (Optional)

If using slides or graphics, include:

**Slide 1: Title**
- "NorthStar AI Support Agent"
- "Safe automation + high-quality escalation"

**Slide 2: Product Thesis**
- "Automate bounded, information-rich workflows"
- "Escalate when uncertain or risky"

**Slide 3: Architecture Diagram**
- Customer chat → Server agent → Tools → Case store → Admin portal

**Slide 4: Three Workflows**
- How-to (approved knowledge)
- Activation (account lookup)
- Urgent errors (escalation)

**Slide 5: What's Left Out**
- Omnichannel, integrations, auth, vector search, production ops

---

## Delivery Tips

### Tone and Pacing
- Speak clearly and confidently, like a Principal PM presenting to stakeholders
- Avoid filler words ("um", "like", "so yeah")
- Pause briefly between sections for mental breaks
- Don't rush — 5 minutes is enough time to be deliberate

### Emphasis Points
- **Product thesis:** Say it clearly in the intro and reference it in the conclusion
- **Safety over automation rate:** Emphasize "escalate rather than guess"
- **Handoff quality:** Highlight the rich context support specialists receive
- **Deliberate scope cuts:** Be proud of what you left out, not apologetic

### Screen Recording Best Practices
- Use a clean browser profile (no personal bookmarks visible)
- Hide browser extensions and toolbars
- Use a simple cursor highlighter if available
- Keep mouse movements smooth and intentional
- Zoom in on small text if needed (CMD+plus on Mac)

### Voice Recording
- Use a decent microphone (AirPods Pro or better)
- Record in a quiet room
- Sit up straight for better voice projection
- Smile while talking (it comes through in tone)
- Have water nearby for dry mouth

### Common Mistakes to Avoid
- ❌ Apologizing for demo limitations ("This is just a quick prototype...")
- ❌ Over-explaining technical details (keep it product-focused)
- ❌ Going over 5 minutes (practice to stay under time)
- ❌ Skipping the "what's left out" section (it shows product judgment)
- ❌ Reading verbatim from the script (adapt naturally)

---

## Backup Plans

### If Demo Breaks During Recording
- **Plan A:** Pause recording, fix issue, resume from last section
- **Plan B:** Restart recording from beginning (you have the script)
- **Plan C:** Use screen recording of a previous successful run with live voiceover

### If Time Runs Over
Cut these sections:
1. Architecture details (shorten to 30 seconds)
2. Second customer demo (skip activation scenario, show only escalation)
3. Admin portal walkthrough (show only case detail, skip actions)

The **must-keep** sections:
- Product thesis and scope (0:00 - 0:30)
- One customer escalation (2:15 - 3:30)
- Admin portal case view (3:30 - 4:15)
- Tradeoffs (4:30 - 5:00)

---

## Post-Recording Checklist

After recording:
- [ ] Watch the full recording
- [ ] Check audio quality (no background noise, clear voice)
- [ ] Verify screen is readable (text not too small)
- [ ] Confirm all demo flows worked correctly
- [ ] Check timing (ideally 4:30 - 5:00, max 5:30)
- [ ] Export video in high quality (1080p minimum)
- [ ] Add captions if required
- [ ] Upload to Loom, YouTube unlisted, or specified platform

Optional polish:
- [ ] Add intro/outro graphics
- [ ] Add timestamps in video description
- [ ] Add background music (subtle, low volume)

---

## Script Customization Notes

**If you're a PM candidate:**
- Emphasize product decisions, customer outcomes, and support efficiency
- Mention metrics you'd track (resolution rate, handoff quality, CSAT)
- Frame technical choices as supporting product goals

**If you're an engineering candidate:**
- Add brief technical details about tool calling, streaming, type safety
- Mention how you'd scale this (database, caching, rate limiting)
- Highlight code quality (TypeScript, Zod validation, error handling)

**If you're a design candidate:**
- Emphasize customer experience and support specialist UX
- Call out design decisions (activity states, escalation clarity, handoff quality)
- Mention accessibility and visual hierarchy

**If you're a founding PM/generalist:**
- Frame this as a product you'd ship, not just a demo
- Discuss go-to-market: which customers would use this first?
- Mention iteration plan: what would you test and learn next?

---

## Frequently Asked Questions (Prepare for Follow-Up)

**Q: Why two hours?**  
A: The constraint forces ruthless prioritization. It proves I can identify the critical path and ship a working system quickly. In a real setting, I'd take longer to add production-grade features.

**Q: Why Claude instead of GPT-4?**  
A: Claude 3.5 Sonnet has excellent tool use reliability and instruction following, which is critical for safe agent behavior. I also wanted to demonstrate knowledge of multiple LLM providers.

**Q: Would you use this in production?**  
A: Not as-is. Production needs auth, real integrations, observability, rate limiting, and iterative testing with real customer data. But the core workflow and safety model are production-ready concepts.

**Q: How would you measure success?**  
A: Primary metrics: self-service resolution rate, support specialist triage time saved, customer satisfaction (CSAT). Secondary: escalation precision, knowledge base coverage, repeat contact rate.

**Q: What would you build next?**  
A: First, validate the handoff quality with real support specialists. Then add email support, CRM integration, and semantic knowledge search. Long-term: multi-agent orchestration for complex cases.

**Q: How does this handle non-English speakers?**  
A: Currently English-only. I'd add language detection and multi-language knowledge articles, but keep escalation in the specialist's language for handoff clarity.

**Q: What if the AI hallucinates?**  
A: The agent is constrained to use only approved knowledge and tool-returned data. If it attempts to claim something unsupported, the system prompt instructs it to escalate. I'd add logging to detect and correct any hallucination patterns.

---

## Final Pre-Recording Checklist

30 seconds before hitting record:

- [ ] Deep breath
- [ ] Smile (sets positive tone)
- [ ] Check audio input is correct device
- [ ] Check screen recording is capturing correct window
- [ ] Browser tabs ready (customer page, admin portal)
- [ ] Demo messages pre-written and ready to paste
- [ ] Script visible on second monitor or printed
- [ ] Phone on Do Not Disturb
- [ ] Confident mindset: "I'm showing off work I'm proud of"

**You've got this. Ship it.**

---

*Demo script version 1.0 — Five-minute walkthrough for NorthStar AI Support Agent*
