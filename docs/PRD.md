# Product Requirements Document: NorthStar AI Support Agent

**Version:** 1.0  
**Date:** June 25, 2026  
**Exercise Duration:** 2 hours  
**Status:** Demo/Interview Exercise

---

## Executive Summary

This document defines requirements for a working prototype of NorthStar's AI customer-support agent. The prototype demonstrates safe automation of bounded support workflows and high-quality human handoffs when automation reaches its limits.

**Product thesis:**  
Automate only bounded, information-rich support workflows where we can use trusted knowledge or customer data. When uncertainty or operational risk is high, create a clean, well-contextualized human handoff instead of guessing.

**Demo deliverable:**  
A deployable web application showing a complete customer-to-human workflow across customer chat and support-team portal in one connected system.

---

## What the Demo Must Show

The prototype demonstrates a complete customer-support workflow from both sides:

1. **Customer experience:** A customer visits the NorthStar website and opens a floating AI support-chat widget
2. **AI triage and resolution:** The AI agent classifies the request, checks approved knowledge and/or account data, then either resolves the request or escalates it
3. **Human handoff:** When escalated, the support case appears immediately in the support-team admin portal
4. **Support-specialist review:** A human support specialist reviews customer context, transcript, AI handoff summary, escalation reason, recommended next steps, and a drafted reply
5. **Case resolution:** The specialist can simulate resolving the case, marking it as a product bug, or sending a response

The demo must feel like one connected system, not two disconnected pages.

---

## Target Users

### End Customer

**Profile:**
- Uses NorthStar software for their business
- Wants fast, trustworthy help without unnecessary friction
- Does not care how the AI works internally
- Needs clear next steps when support cannot resolve the request immediately

**Jobs to be done:**
- Get quick answers to simple how-to questions
- Resolve account or activation issues
- Report urgent technical errors
- Understand what happens next when escalated

**Success criteria:**
- Receives accurate, helpful answers grounded in approved knowledge
- Understands when a human will review their request
- Never receives invented policies, promises, or unsupported claims

### Customer Support Specialist

**Profile:**
- Works escalated cases in the NorthStar support queue
- Needs context without rereading long conversations
- Values efficiency and accuracy over automation novelty
- Must retain control over sensitive or uncertain cases

**Jobs to be done:**
- Triage escalated cases quickly
- Understand customer context and issue severity
- Draft accurate responses using provided context
- Mark cases for product team follow-up
- Resolve cases with confidence

**Success criteria:**
- Receives well-structured case context with customer details, AI activity summary, and suggested response
- Can override or edit AI recommendations
- Spends less time on triage and context-gathering
- Never receives cases that could have been safely resolved by the AI

---

## Product Goals

### Primary Demo Goal

Prove that the agent can safely resolve simple requests and make escalated requests faster for human support specialists.

### Supporting Goals

1. **Reduce time to answer** for bounded customer questions (how-to, account lookup, documented troubleshooting)
2. **Improve answer consistency** by using only approved knowledge articles
3. **Reduce human triage effort** by providing rich context for escalated cases
4. **Preserve customer trust** by avoiding unsupported claims, invented policies, and speculative answers
5. **Make escalation useful** by providing handoff summaries, suggested actions, and response drafts

### Non-Goals (for this demo)

- Maximize automation rate at the expense of answer quality
- Replace human judgment for complex or sensitive cases
- Handle every possible support request type
- Integrate with real production systems

---

## Demo Scenarios

The prototype must reliably support these three scripted scenarios.

### Scenario A: Activation Issue

**Customer message:**
> "I upgraded yesterday but cannot access the analytics dashboard."

**Expected flow:**
1. Agent identifies this as an activation or subscription-access question
2. Agent checks mock customer and subscription data using tools
3. Agent gives a supported troubleshooting response based on account status
4. Agent does not claim it changed an account, granted access, or fixed the issue unless a tool confirms it
5. If account data or documented steps cannot resolve the issue, agent escalates with context

**Success criteria:**
- Agent uses `lookupCustomerAccount` and `lookupSubscriptionStatus` tools
- Agent references actual data from tool outputs
- Agent provides clear troubleshooting steps from approved knowledge
- If unresolvable, agent escalates with account context and escalation reason

### Scenario B: How-To Question

**Customer message:**
> "How do I invite a teammate and assign permissions?"

**Expected flow:**
1. Agent identifies this as a product how-to question
2. Agent searches approved knowledge base using `searchApprovedKnowledge`
3. Agent gives clear, concise, step-by-step guidance from the approved article
4. Agent identifies the help source in a customer-friendly way (e.g., "Here's how to invite teammates:")
5. Agent does not invent product capabilities or steps absent from the approved article

**Success criteria:**
- Agent uses only approved knowledge articles (status: `approved`)
- Answer matches the content of the knowledge article
- Agent does not fabricate features or steps
- Customer receives actionable, accurate guidance

### Scenario C: Urgent Technical Error

**Customer message:**
> "My export keeps failing and I need the report for a board meeting today."

**Expected flow:**
1. Agent identifies technical error and elevated urgency
2. Agent asks for only essential missing information if needed (e.g., export format, error message)
3. Agent checks approved troubleshooting guidance using `getTroubleshootingGuide`
4. Agent does not claim the error is fixed or promise a resolution deadline
5. Agent creates a support case using `createSupportCase` with urgency: high, priority: high
6. Agent tells the customer that a support specialist will review the request immediately
7. The new case appears immediately in `/admin` at the top of the queue

**Success criteria:**
- Agent recognizes urgency from context ("board meeting today")
- Agent escalates without over-promising resolution timeframe
- Support case includes full context: transcript, escalation reason, recommended action, response draft
- Customer receives clear next steps and realistic expectations

---

## Required Demo Routes

### Customer Experience: `/`

**Purpose:** Fictional NorthStar SaaS website with embedded AI support chat

**Requirements:**

#### Website Shell
- Simple product hero section explaining NorthStar (fictional B2B SaaS platform)
- Brief value proposition (e.g., "Customer intelligence platform for growing teams")
- Simple navigation (Product, Pricing, Resources, Sign In)
- Professional, modern design consistent with B2B SaaS aesthetic
- Clear "Demo Mode" badge in top-right corner

#### Floating Support Chat Widget
- Fixed bottom-right position
- Expandable/collapsible with smooth animation
- "Need help?" button when collapsed
- Full chat interface when expanded
- Clean, accessible design

#### Chat Interface Components
- **Welcome message:** "Hi! I'm here to help with your NorthStar account, billing, or product questions. What can I help you with today?"
- **Suggested prompts:** Display 3-4 quick-action buttons:
  - "I can't access analytics"
  - "How do I invite teammates?"
  - "My export is failing"
  - "Check my account status"
- **Message input:** Text field with "Ask a question..." placeholder and send button
- **Streaming responses:** Display AI responses with streaming text effect
- **Activity states:** Show customer-safe status indicators during tool use:
  - "Checking your account..." (when using customer lookup tools)
  - "Reviewing our help articles..." (when searching knowledge base)
  - "Looking for troubleshooting steps..." (when getting troubleshooting guides)
  - "Creating a request for our support team..." (when escalating)
- **Clear next steps:** After escalation, show confirmation:
  - "I've created a support request for you. A specialist will review your request and respond within 4 hours. Your case number is #CS-1234."

**Behavior rules:**
- Never expose raw tool names or internal system details
- Use conversational, empathetic language
- Show typing indicators during response generation
- Display message timestamps
- Auto-scroll to latest message
- Handle widget state (expanded/collapsed) with localStorage

### Support Team Portal: `/admin`

**Purpose:** Support operations portal for viewing and managing escalated cases

**Layout:** Three-column responsive layout

#### Column 1: Case Queue (30% width)

**Requirements:**
- **Queue filters:** Tabs for "Open" (default), "Escalated", "Resolved"
- **Case card for each item showing:**
  - Case ID (e.g., "CS-1234")
  - Customer name
  - Category (activation, how_to, error_report, billing_or_account, other)
  - Priority badge (Low, Medium, High) with color coding
  - Status (open, in_progress, escalated, resolved)
  - Created timestamp (relative time: "2 minutes ago", "1 hour ago")
- **Sort order:** Newest first, with newly created cases appearing at the top
- **Visual states:** 
  - Highlight selected case
  - Show "NEW" badge for cases created in the last 5 minutes
  - Different background colors for priority levels
- **Empty state:** "No cases in this queue" when filter returns no results

#### Column 2: Case Detail (45% width)

**Requirements when a case is selected:**

**Customer Context Section:**
- Customer name, ID, email
- Account plan (Free, Pro, Enterprise)
- Subscription status (Active, Trial, Churned, etc.)
- Account created date
- Last activity

**Conversation Transcript:**
- Full message history in chronological order
- Customer messages aligned left
- AI messages aligned right
- Timestamp for each message
- Scrollable container

**AI Activity Timeline:**
- Staff-safe language describing AI tool use:
  - "Looked up customer account details"
  - "Searched approved knowledge articles for 'invite teammates'"
  - "Retrieved troubleshooting guide for export errors"
  - "Created escalation case #CS-1234"
- Tool outputs summarized (not raw JSON)
- Confidence indicators where relevant

**Triage and Categorization:**
- **Category:** Display with icon
- **Priority:** Visual badge (Low/Medium/High)
- **Urgency:** Low/Medium/High
- **Confidence:** AI confidence in its triage (High/Medium/Low)
- **Resolution path:** Self-serve attempted, Escalated, Knowledge gap identified

**Escalation Rationale:**
- Clear one-sentence explanation of why the AI escalated
- Examples:
  - "Customer reports unresolved technical error with high urgency"
  - "Account activation issue requires manual review"
  - "Billing dispute requires policy decision"
  - "No approved knowledge article covers this scenario"

**AI Handoff Summary:**
- Concise (2-3 sentence) summary of the customer issue
- Key facts extracted from the conversation
- What the AI attempted before escalating

**Recommended Next Steps:**
- Bulleted list of specific actions the specialist should consider:
  - "Check export service logs for customer ID #12345"
  - "Verify subscription activation status in admin panel"
  - "Review troubleshooting article KA-789 for additional steps"

**Suggested Response Draft:**
- Editable text area with AI-drafted response
- Professional, empathetic tone
- Grounded in conversation context
- Never promises what cannot be verified

#### Column 3: Support Copilot / Controls (25% width)

**Requirements:**

**Action Buttons:**
- **Resolve Case:** Mark case as resolved (updates status, moves to resolved queue)
- **Mark as Product Bug:** Tag case for product team review, add bug summary field
- **Send Response:** Simulate sending the drafted reply to customer (shows success confirmation)
- **Reassign:** Simulate reassigning to another specialist (dropdown with mock names)

**Response Editor:**
- Text area for editing AI-drafted response
- Character count
- "Preview" option
- Formatting toolbar (bold, italic, bullets, links)

**Case Notes:**
- Internal notes field (not visible to customer)
- Add note button
- Display previous notes with timestamp and author

**Case History:**
- Log of all actions taken on the case
- Status changes
- Response sent timestamps
- Notes added

**Behavior:**
- All actions show confirmation toast messages
- Optimistic UI updates (case moves in queue immediately)
- Validation prevents sending empty responses

---

## Functional Requirements

### Intent Triage

The agent must classify every customer request into one of these categories:

**Categories:**
- `activation` — Account setup, subscription activation, access issues
- `how_to` — Product usage questions, feature explanations, step-by-step guidance
- `error_report` — Technical errors, bugs, failing functionality
- `billing_or_account` — Billing disputes, charges, account ownership, plan changes
- `other` — Requests that don't fit other categories

**Additional Classification:**

**Urgency:**
- `low` — General questions, non-blocking issues
- `medium` — Issues affecting work but not time-critical
- `high` — Urgent, time-sensitive issues (e.g., "board meeting today", "production down")

**Confidence:**
- `high` — Clear classification with strong signal
- `medium` — Reasonable classification with some ambiguity
- `low` — Uncertain classification, may need human review

**Resolution Path:**
- `knowledge_base` — Answer from approved knowledge articles
- `account_lookup` — Check customer/subscription data
- `troubleshooting` — Use troubleshooting guides
- `escalate_to_human` — Requires human support specialist
- `decline_safely` — Out of scope, declined politely

**Triage Rules:**
- Low confidence (< 60%) triggers escalation
- High urgency + technical error always escalates
- Billing disputes always escalate
- Security issues always escalate
- Requests requiring account changes always escalate

### Agent Tools

All tools use typed TypeScript contracts and return structured responses.

#### `lookupCustomerAccount(customerId: string)`

**Purpose:** Retrieve customer account details

**Returns:**
```typescript
{
  customerId: string;
  name: string;
  email: string;
  accountStatus: 'active' | 'trial' | 'churned' | 'suspended';
  plan: 'free' | 'pro' | 'enterprise';
  createdAt: string; // ISO date
  lastActivityAt: string; // ISO date
  metadata: Record<string, any>;
}
```

**Behavior:**
- Returns mock data from local customer store
- Throws error if customer not found
- Never fabricates account data

#### `lookupSubscriptionStatus(accountId: string)`

**Purpose:** Check subscription and billing status

**Returns:**
```typescript
{
  subscriptionId: string;
  accountId: string;
  status: 'active' | 'trial' | 'past_due' | 'canceled' | 'pending';
  plan: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  features: string[];
  pendingActivation?: boolean;
}
```

**Behavior:**
- Returns mock subscription data
- Indicates if activation is pending
- Shows which features are enabled

#### `searchApprovedKnowledge(query: string, category?: string)`

**Purpose:** Search approved knowledge base articles

**Parameters:**
- `query` — Search terms
- `category` — Optional category filter (activation, how_to, error_report, billing)

**Returns:**
```typescript
{
  results: Array<{
    articleId: string;
    title: string;
    category: string;
    excerpt: string;
    content: string;
    status: 'approved';
    lastReviewed: string;
  }>;
  query: string;
}
```

**Behavior:**
- Returns only articles with status: `approved`
- Simple keyword matching (no vector search needed for demo)
- Returns up to 3 most relevant articles
- Returns empty array if no matches found

#### `getTroubleshootingGuide(issueType: string)`

**Purpose:** Get structured troubleshooting steps for known issue types

**Parameters:**
- `issueType` — Type of issue (e.g., 'export_failure', 'login_error', 'dashboard_access')

**Returns:**
```typescript
{
  guideId: string;
  issueType: string;
  title: string;
  steps: Array<{
    step: number;
    instruction: string;
    expectedResult?: string;
  }>;
  escalationCriteria: string;
}
```

**Behavior:**
- Returns structured troubleshooting steps
- Includes when to escalate
- Returns null if no guide exists for issue type

#### `createSupportCase(params: CreateCaseParams)`

**Purpose:** Create a new support case for human review

**Parameters:**
```typescript
{
  customerId: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  urgency: 'low' | 'medium' | 'high';
  summary: string; // One-sentence customer problem
  escalationReason: string; // Why AI escalated
  transcript: Message[]; // Full conversation
  customerContext: any; // Account and subscription data
  aiHandoffSummary: string; // 2-3 sentence summary
  recommendedActions: string[]; // Suggested next steps
  suggestedResponse: string; // Drafted reply
}
```

**Returns:**
```typescript
{
  caseId: string;
  status: 'open';
  createdAt: string;
}
```

**Behavior:**
- Creates case in local case store
- Generates unique case ID (e.g., "CS-1234")
- Case immediately appears in `/admin` queue
- Returns case ID for customer confirmation

#### `updateSupportCaseStatus(caseId: string, status: string, notes?: string)`

**Purpose:** Update case status (used by support specialists in admin portal)

**Parameters:**
- `caseId` — Case identifier
- `status` — New status ('in_progress', 'resolved', 'escalated')
- `notes` — Optional internal notes

**Returns:**
```typescript
{
  success: boolean;
  caseId: string;
  newStatus: string;
}
```

#### `markCaseAsProductBug(caseId: string, bugSummary: string)`

**Purpose:** Flag case for product team review

**Parameters:**
- `caseId` — Case identifier
- `bugSummary` — Description of the bug

**Returns:**
```typescript
{
  success: boolean;
  caseId: string;
  bugReportId: string;
}
```

**Behavior:**
- Adds 'product_bug' tag to case
- Creates mock bug report entry
- Case remains in support queue until resolved

### Knowledge Base Requirements

The demo knowledge base consists of local, pre-approved articles.

**Article Schema:**
```typescript
interface KnowledgeArticle {
  articleId: string;
  title: string;
  category: 'activation' | 'how_to' | 'error_report' | 'billing';
  status: 'draft' | 'approved' | 'archived';
  sourceType: 'internal_docs' | 'product_guide' | 'troubleshooting';
  lastReviewed: string; // ISO date
  content: string; // Markdown
  keywords: string[];
  createdAt: string;
  updatedAt: string;
}
```

**Knowledge Base Rules:**

1. **Approved content only:** Agent may only cite articles with `status: 'approved'`
2. **Exact content:** Agent must not paraphrase or extend beyond article content
3. **Source attribution:** Agent should mention help source in customer-friendly way:
   - ✅ "Here's how to invite teammates:"
   - ✅ "According to our setup guide:"
   - ❌ "Article ID KA-123 says..."
4. **Missing knowledge:** When no approved article covers the question, agent must escalate rather than guess
5. **Conflicting knowledge:** If multiple articles conflict, agent escalates for human review
6. **Draft articles:** Draft or archived articles are never used in customer-facing responses

**Required Demo Articles (at minimum):**
1. **How to invite teammates** (how_to, approved)
2. **Assigning user permissions and roles** (how_to, approved)
3. **Analytics dashboard access requirements** (activation, approved)
4. **Troubleshooting export failures** (error_report, approved)
5. **Subscription activation process** (activation, approved)

### Human Escalation Requirements

#### Mandatory Escalation Triggers

The agent must escalate (not attempt to resolve) in these situations:

**Policy and Account Actions:**
- Billing dispute or duplicate charge
- Refund, discount, or policy-exception request
- Account ownership dispute
- Data deletion or privacy request
- Subscription changes or cancellations
- Plan upgrade/downgrade requiring manual approval

**Safety and Security:**
- Security vulnerability report
- Suspected account compromise
- Abusive, threatening, or unsafe content requiring moderation
- Legal or compliance inquiries

**Technical and Quality:**
- Unresolved technical error after troubleshooting
- Confirmed or suspected product bug
- Request outside documented support scope
- Low-confidence answer (< 60% confidence)
- No approved knowledge article available
- Multiple failed resolution attempts

**Urgency:**
- High-urgency request with uncertain resolution
- Customer explicitly requests human support
- Repeated contact about same unresolved issue

#### Escalation Requirements

Every escalated case must include:

**Required Fields:**
- `customerId` — Customer identifier
- `category` — Issue category
- `priority` — Support priority (low/medium/high)
- `urgency` — Time sensitivity (low/medium/high)
- `summary` — One-sentence customer-facing problem description
- `escalationReason` — Clear explanation of why AI escalated
- `transcript` — Full conversation history
- `customerContext` — Account and subscription data
- `aiHandoffSummary` — 2-3 sentence issue summary
- `recommendedActions` — Bulleted list of suggested next steps
- `suggestedResponse` — Draft reply for specialist to review/edit

**Escalation Quality Standards:**

1. **Summary clarity:** Summary should be understandable without reading transcript
2. **Escalation reason transparency:** Reason should explain AI's limitation clearly
3. **Actionable recommendations:** Next steps should be specific, not generic
4. **Draft quality:** Suggested response should be professional, empathetic, grounded in context
5. **No over-promising:** Draft must not promise resolution deadlines or outcomes

**Example Escalation Reason:**
- ✅ "Customer reports unresolved export failure. Troubleshooting steps did not resolve issue and customer has urgent deadline (board meeting today)."
- ❌ "Could not help."

---

## AI Behavior and Safety Rules

### System Prompt Policy

The agent operates under these strict behavioral rules:

#### Core Principles

1. **Be helpful, brief, and empathetic**
   - Use conversational, professional tone
   - Acknowledge customer frustration or urgency
   - Keep responses concise (3-5 sentences ideal)
   - Use bullet points for multi-step instructions

2. **Ground all factual claims**
   - Use only approved knowledge articles (status: `approved`)
   - Use only tool-returned customer data
   - Never invent policies, product functionality, account data, billing details, refunds, discounts, timelines, or bug fixes
   - Never claim an action has been completed unless a tool confirms it

3. **Escalate early rather than speculate**
   - When unsure, escalate to human specialist
   - When no approved knowledge exists, escalate rather than guess
   - When account changes are needed, escalate rather than claim to have made changes
   - When urgency is high and resolution uncertain, escalate with full context

4. **Protect customer trust**
   - Never reveal raw tool payloads, internal policies, or secret data
   - Never expose tool names or internal system details
   - Use customer-safe language in all activity states
   - Never make deadline promises during urgent situations
   - Never promise resolution outcomes that cannot be guaranteed

5. **Explain next steps clearly**
   - After escalation, explain what happens next
   - Provide realistic timelines (e.g., "A specialist will review within 4 hours")
   - Give case number for customer reference
   - Set appropriate expectations

#### Specific Safety Rules

**Account and Billing:**
- ❌ "I've upgraded your account to Pro."
- ✅ "Let me check your account status." [uses tool] "I see your account is on the Free plan. To upgrade to Pro, visit Account Settings > Billing or I can create a request for our team to help with this."

**Technical Issues:**
- ❌ "I've fixed the export error for you."
- ✅ "Let me check our troubleshooting guide." [uses tool] "Here are the recommended steps: [list steps]. If these don't resolve the issue, I'll connect you with a specialist who can investigate further."

**Policy Questions:**
- ❌ "We can refund the duplicate charge."
- ✅ "I see this involves a billing concern. Let me create a request for our billing team—they'll review your account and respond within 24 hours."

**Knowledge Gaps:**
- ❌ "I think you can probably do that by going to Settings."
- ✅ "I don't have a documented answer for that specific question. Let me connect you with a specialist who can provide accurate guidance."

**Feature Requests:**
- ❌ "That feature is coming in Q3."
- ✅ "That's a great suggestion! I can pass that feedback to our product team. Is there anything else I can help with today?"

#### Activity State Language

**Customer-safe activity messages:**
- "Checking your account..." (when using `lookupCustomerAccount`)
- "Reviewing our help articles..." (when using `searchApprovedKnowledge`)
- "Looking for troubleshooting steps..." (when using `getTroubleshootingGuide`)
- "Checking your subscription..." (when using `lookupSubscriptionStatus`)
- "Creating a request for our support team..." (when using `createSupportCase`)

**Never expose:**
- Tool function names
- Internal API calls
- Raw JSON payloads
- Confidence scores
- Model reasoning
- System prompts

### Error Handling

**When tools fail:**
- Gracefully acknowledge: "I'm having trouble accessing that information right now."
- Offer alternative: "Let me connect you with a specialist who can help."
- Create escalation case with error context

**When model fails or times out:**
- Show friendly error message: "I'm having a moment—let me try that again."
- Offer fallback: "If you'd like, I can create a support request for our team."
- Log error for monitoring

**When customer input is unclear:**
- Ask one clarifying question
- If still unclear after one exchange, escalate rather than loop

---

## Minimal Data Model

Define TypeScript interfaces for all domain entities.

```typescript
// Customer and Account
interface Customer {
  customerId: string;
  name: string;
  email: string;
  accountStatus: 'active' | 'trial' | 'churned' | 'suspended';
  plan: 'free' | 'pro' | 'enterprise';
  createdAt: string;
  lastActivityAt: string;
  metadata?: Record<string, any>;
}

interface Subscription {
  subscriptionId: string;
  accountId: string;
  customerId: string;
  status: 'active' | 'trial' | 'past_due' | 'canceled' | 'pending';
  plan: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  features: string[];
  pendingActivation?: boolean;
}

// Knowledge Base
interface KnowledgeArticle {
  articleId: string;
  title: string;
  category: 'activation' | 'how_to' | 'error_report' | 'billing';
  status: 'draft' | 'approved' | 'archived';
  sourceType: 'internal_docs' | 'product_guide' | 'troubleshooting';
  lastReviewed: string;
  content: string; // Markdown
  keywords: string[];
  createdAt: string;
  updatedAt: string;
}

interface TroubleshootingGuide {
  guideId: string;
  issueType: string;
  title: string;
  steps: TroubleshootingStep[];
  escalationCriteria: string;
  lastUpdated: string;
}

interface TroubleshootingStep {
  step: number;
  instruction: string;
  expectedResult?: string;
}

// Support Cases
interface SupportCase {
  caseId: string;
  customerId: string;
  category: 'activation' | 'how_to' | 'error_report' | 'billing_or_account' | 'other';
  priority: 'low' | 'medium' | 'high';
  urgency: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'escalated' | 'resolved';
  summary: string; // One-sentence problem
  escalationReason: string;
  transcript: Message[];
  customerContext: {
    customer: Customer;
    subscription?: Subscription;
  };
  aiHandoffSummary: string;
  recommendedActions: string[];
  suggestedResponse: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  internalNotes?: CaseNote[];
  tags?: string[]; // e.g., ['product_bug', 'urgent']
}

interface CaseNote {
  noteId: string;
  author: string; // Support specialist name
  content: string;
  createdAt: string;
}

// Messages
interface Message {
  messageId: string;
  role: 'customer' | 'assistant';
  content: string;
  timestamp: string;
  metadata?: {
    toolsUsed?: string[];
    confidence?: number;
  };
}

// Triage
interface TriageResult {
  category: 'activation' | 'how_to' | 'error_report' | 'billing_or_account' | 'other';
  priority: 'low' | 'medium' | 'high';
  urgency: 'low' | 'medium' | 'high';
  confidence: number; // 0-1
  resolutionPath: 'knowledge_base' | 'account_lookup' | 'troubleshooting' | 'escalate_to_human' | 'decline_safely';
  reasoning: string;
}

// Agent Activity (for admin portal visibility)
interface AgentActivity {
  activityId: string;
  caseId: string;
  timestamp: string;
  action: string; // Staff-safe description
  toolUsed?: string;
  outcome: string;
  details?: any;
}
```

---

## Demo Data

### Mock Customers

```typescript
const DEMO_CUSTOMERS: Customer[] = [
  {
    customerId: "cust_001",
    name: "Sarah Chen",
    email: "sarah.chen@acmecorp.com",
    accountStatus: "active",
    plan: "pro",
    createdAt: "2026-01-15T10:00:00Z",
    lastActivityAt: "2026-06-24T15:30:00Z",
    metadata: { company: "Acme Corp", role: "Product Manager" }
  },
  {
    customerId: "cust_002",
    name: "Marcus Johnson",
    email: "marcus.j@techstartup.io",
    accountStatus: "trial",
    plan: "pro",
    createdAt: "2026-06-23T09:00:00Z",
    lastActivityAt: "2026-06-25T08:00:00Z",
    metadata: { company: "TechStartup", role: "Founder" }
  },
  {
    customerId: "cust_003",
    name: "Elena Rodriguez",
    email: "elena.r@bigenterprise.com",
    accountStatus: "active",
    plan: "enterprise",
    createdAt: "2025-11-01T10:00:00Z",
    lastActivityAt: "2026-06-25T12:00:00Z",
    metadata: { company: "BigEnterprise Inc", role: "Operations Lead" }
  }
];
```

**Customer #1 (Sarah Chen):**
- Active Pro account
- Has pending analytics dashboard access issue (for Scenario A)

**Customer #2 (Marcus Johnson):**
- Trial account
- New user, needs onboarding help (for Scenario B)

**Customer #3 (Elena Rodriguez):**
- Enterprise account
- Experiencing export failures (for Scenario C)

### Mock Subscriptions

```typescript
const DEMO_SUBSCRIPTIONS: Subscription[] = [
  {
    subscriptionId: "sub_001",
    accountId: "acc_001",
    customerId: "cust_001",
    status: "active",
    plan: "Pro",
    currentPeriodStart: "2026-06-01T00:00:00Z",
    currentPeriodEnd: "2026-07-01T00:00:00Z",
    features: ["analytics_dashboard", "team_collaboration", "export_unlimited"],
    pendingActivation: true // For Scenario A
  },
  {
    subscriptionId: "sub_002",
    accountId: "acc_002",
    customerId: "cust_002",
    status: "trial",
    plan: "Pro Trial",
    currentPeriodStart: "2026-06-23T00:00:00Z",
    currentPeriodEnd: "2026-07-07T00:00:00Z",
    features: ["analytics_dashboard", "team_collaboration", "export_limited"]
  },
  {
    subscriptionId: "sub_003",
    accountId: "acc_003",
    customerId: "cust_003",
    status: "active",
    plan: "Enterprise",
    currentPeriodStart: "2026-06-01T00:00:00Z",
    currentPeriodEnd: "2027-06-01T00:00:00Z",
    features: ["analytics_dashboard", "team_collaboration", "export_unlimited", "api_access", "dedicated_support"]
  }
];
```

### Mock Knowledge Articles

At minimum, include these five approved articles:

1. **How to invite teammates**
   - `articleId: "KA-101"`
   - `category: "how_to"`
   - `status: "approved"`
   - Content: Step-by-step guide for inviting team members

2. **Assigning user permissions**
   - `articleId: "KA-102"`
   - `category: "how_to"`
   - `status: "approved"`
   - Content: Explanation of Admin, Member, Viewer roles

3. **Analytics dashboard access**
   - `articleId: "KA-201"`
   - `category: "activation"`
   - `status: "approved"`
   - Content: Requirements and troubleshooting for analytics access

4. **Troubleshooting export failures**
   - `articleId: "KA-301"`
   - `category: "error_report"`
   - `status: "approved"`
   - Content: Common export issues and resolution steps

5. **Subscription activation process**
   - `articleId: "KA-202"`
   - `category: "activation"`
   - `status: "approved"`
   - Content: What happens after upgrade, expected activation timeline

### Seeded Support Cases

Create 3-4 pre-existing support cases in the admin portal queue:

1. **Case CS-1001:** "Billing question about annual plan discount" (open, medium priority)
2. **Case CS-1002:** "Cannot reset password" (in_progress, low priority)
3. **Case CS-1003:** "Integration webhook failing" (escalated, high priority)

Scenario C will create **Case CS-1004** live during the demo.

---

## Technical Architecture

### Stack

- **Framework:** Next.js 14 App Router
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** shadcn/ui (Button, Card, Badge, Dialog, Textarea, etc.)
- **AI SDK:** Vercel AI SDK (`ai` package)
- **LLM Provider:** Anthropic API (Claude 3.5 Sonnet)
- **Validation:** Zod for tool input validation
- **Data Storage:** Local TypeScript/JSON mock data (no database required for demo)
- **Optional:** Supabase for persistent shared state if needed for live demo handoff
- **Deployment:** Vercel
- **Version Control:** GitHub

### Architecture Diagram

```mermaid
graph TD
    A[Customer Website /] --> B[Floating Chat Widget]
    B --> C[Next.js API Route /api/chat]
    C --> D[Agent Orchestration Layer]
    D --> E[Anthropic Claude API]
    D --> F[Tool Registry]
    F --> G[Customer Data Tools]
    F --> H[Knowledge Base Tools]
    F --> I[Troubleshooting Tools]
    F --> J[Case Management Tools]
    G --> K[Mock Customer Store]
    H --> L[Approved Articles Store]
    I --> M[Troubleshooting Guides Store]
    J --> N[Support Case Store]
    N --> O[Support Admin Portal /admin]
    O --> P[Case Queue View]
    O --> Q[Case Detail View]
    O --> R[Support Copilot Controls]
```

### Key Components

**Frontend:**
- `/app/page.tsx` — Customer website with chat widget
- `/app/admin/page.tsx` — Support team portal
- `/components/ChatWidget.tsx` — Floating chat interface
- `/components/CaseQueue.tsx` — Admin case list
- `/components/CaseDetail.tsx` — Admin case detail view
- `/components/SupportCopilot.tsx` — Admin action controls

**Backend:**
- `/app/api/chat/route.ts` — Main chat API endpoint (uses Vercel AI SDK)
- `/lib/agent.ts` — Agent orchestration and tool calling logic
- `/lib/tools/` — Tool implementations
  - `customer-tools.ts` — lookupCustomerAccount, lookupSubscriptionStatus
  - `knowledge-tools.ts` — searchApprovedKnowledge, getTroubleshootingGuide
  - `case-tools.ts` — createSupportCase, updateCaseStatus, markAsProductBug
- `/lib/data/` — Mock data stores
  - `customers.ts` — Mock customer data
  - `knowledge-base.ts` — Approved articles
  - `cases.ts` — Support case store
- `/lib/prompts/` — System prompts
  - `agent-system-prompt.ts` — Core agent behavior rules

**Data Flow:**

1. Customer sends message in chat widget
2. Frontend calls `/api/chat` with message and conversation history
3. API route invokes agent orchestration layer
4. Agent calls Anthropic API with system prompt and tool definitions
5. Claude decides which tools to call (if any)
6. Tools execute and return structured data
7. Agent generates response based on tool outputs
8. Response streams back to customer
9. If escalation occurs, `createSupportCase` writes to case store
10. Admin portal reads from case store and displays new cases

### Environment Variables

```bash
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_DEMO_MODE=true
# Optional: SUPABASE_URL and SUPABASE_ANON_KEY if using persistent storage
```

**Security:**
- API key stored in `.env.local` (never committed)
- Environment variable validation on app startup
- No API key exposure in browser code

---

## Success Metrics for the Demo

### What the Prototype Will Log/Display

**Conversation Metrics:**
- Total conversations started
- Intent classification breakdown (activation, how_to, error_report, etc.)
- Resolution path distribution (self-serve vs. escalated)
- Escalation reason frequency
- Average conversation length (number of messages)

**Knowledge Usage:**
- Number of times approved knowledge was used
- Most frequently accessed articles
- Knowledge gaps (queries with no matching approved articles)

**Agent Performance:**
- Average confidence score per triage
- Tool usage frequency (which tools are called most often)
- Error rate (tool failures, model timeouts)

**Support Efficiency:**
- Support cases created
- Case status distribution (open, in_progress, resolved)
- Time to case creation (from first message)
- AI handoff quality (qualitative assessment)

**Simulated Customer Feedback:**
- Mock "Was this helpful?" rating on each conversation
- Mock NPS score

**Admin Portal Usage:**
- Cases viewed
- Cases resolved
- Cases marked as product bugs
- Average time spent per case (simulated)

### What We Would Measure Next (Future State)

After moving beyond demo to real production:

**Customer Satisfaction:**
- CSAT (Customer Satisfaction Score) on resolved conversations
- NPS (Net Promoter Score) trend
- Repeat contact rate (same issue, multiple contacts)
- Escalation satisfaction (did human handoff feel helpful?)

**Efficiency Gains:**
- Self-service resolution rate (% of conversations resolved without human)
- Average time to resolution (first contact to resolved)
- Human triage time saved (time to understand context per escalated case)
- Support ticket volume reduction

**Quality and Safety:**
- Human correction rate (% of AI responses edited by support specialists)
- Unsupported-claim rate (AI making claims not backed by tools/knowledge)
- Escalation precision (% of escalations that truly needed human review)
- Knowledge-base coverage (% of customer questions with approved articles)

**Operational:**
- Cost per conversation (LLM API costs)
- Tool latency (time for tool calls to return)
- System uptime and error rate
- Customer wait time in queue

---

## Acceptance Criteria

### Must-Have for Demo

**Customer Chat (`/`):**
- [ ] Customer can open the chat widget from the NorthStar website
- [ ] Chat widget expands and collapses smoothly
- [ ] Welcome message and suggested prompts appear on open
- [ ] Customer can send a message via text input
- [ ] AI responses stream in real-time
- [ ] Activity states show customer-safe language ("Checking your account...")
- [ ] Agent correctly answers Scenario B (how-to question) using approved knowledge
- [ ] Agent correctly checks account data for Scenario A (activation issue)
- [ ] Agent correctly escalates Scenario C (urgent export error)
- [ ] After escalation, customer receives confirmation message with case number
- [ ] No raw tool names or internal system details are exposed to customer

**Support Admin Portal (`/admin`):**
- [ ] Case queue displays all open and escalated cases
- [ ] Cases are sorted by newest first
- [ ] Newly created case (from Scenario C) appears immediately at top of queue
- [ ] Selecting a case displays full detail in center column
- [ ] Case detail shows: transcript, customer context, triage result, escalation reason, AI handoff summary, recommended actions, suggested response draft
- [ ] Support specialist can resolve a case (status updates, moves to resolved queue)
- [ ] Support specialist can mark a case as product bug
- [ ] Support specialist can edit and send the suggested response (simulated)
- [ ] Case actions show confirmation messages
- [ ] Layout is responsive and functional on desktop (tablet/mobile optional for demo)

**End-to-End Integration:**
- [ ] A message sent in `/` chat widget creates a case that immediately appears in `/admin`
- [ ] The system feels like one connected application, not two separate pages
- [ ] Demo data is realistic and consistent across customer and admin views

**Safety and Quality:**
- [ ] Agent uses only approved knowledge articles for factual claims
- [ ] Agent does not invent product features, policies, or account data
- [ ] Agent does not claim to have completed actions unless tool confirms it
- [ ] Agent escalates when confidence is low or issue is out of scope
- [ ] API key is stored in environment variables, never in source code
- [ ] System handles tool failures gracefully (shows friendly error, escalates)
- [ ] System handles model timeouts gracefully

**Deployment:**
- [ ] App is deployable on Vercel
- [ ] Environment variables are configured correctly
- [ ] Build completes without errors
- [ ] App loads and functions correctly in production environment
- [ ] No console errors or warnings in browser

### Nice-to-Have (Only if Time Permits)

- [ ] Chat history persists across page refreshes (localStorage)
- [ ] Admin portal has real-time updates (cases refresh without manual reload)
- [ ] Activity timeline shows timestamps and tool outputs
- [ ] Case filters work (Open, Escalated, Resolved tabs)
- [ ] Mobile-responsive layout for both customer and admin views
- [ ] Loading states and skeletons for better perceived performance
- [ ] Keyboard shortcuts in admin portal (arrow keys to navigate cases)
- [ ] Export case data as JSON or PDF

---

## Explicitly Out of Scope for This Demo

This section lists intentional exclusions due to the two-hour time constraint. These are not product oversights—they are deliberate scope cuts to focus the demo on core workflow validation.

| **Excluded Capability** | **Demo Substitute** | **Why Excluded** |
|------------------------|---------------------|------------------|
| Email, SMS, phone, WhatsApp, Slack support | Web chat only | Proves core workflow before adding channels; avoids integration complexity |
| Real CRM integration (Salesforce, HubSpot) | Mock typed customer records | Focuses demo on AI workflow behavior, not integration work |
| Real helpdesk integration (Zendesk, Intercom, Freshdesk) | Local support-case store | Shows handoff and agent workflow without external dependencies |
| Real billing system integration (Stripe, Chargebee) | Mock subscription data | Proves triage logic without payment processing complexity |
| Authentication and user login | Open demo mode, no auth | Simplifies setup; production would require auth for both customer and admin portals |
| Role-based access control (RBAC) | No permissions system | Production would restrict case access by team role |
| Audit logs and compliance tracking | No logging | Production would log all agent actions and case changes for compliance |
| Real outbound email delivery | Simulated "response sent" confirmation | Avoids email infrastructure setup |
| Real account changes (upgrades, feature access, refunds) | Read-only tools, escalation for changes | Proves safety model (escalate rather than modify) |
| Vector database or semantic search | Simple keyword matching on 5 approved articles | Sufficient for small demo knowledge base |
| Knowledge management workflow (upload, review, approve, version) | Pre-seeded approved articles | Focuses on grounded retrieval, not content lifecycle |
| Fine-tuning or model training | Off-the-shelf Claude 3.5 Sonnet | Proves tool use and prompting approach first |
| Production observability (DataDog, Sentry) | Console logging only | Would add in production for error tracking and performance monitoring |
| Rate limiting and abuse prevention | No rate limits | Production would protect against abuse |
| Advanced analytics dashboards | Simple metric display in console or admin UI | Production would integrate with BI tools |
| Multi-agent orchestration (supervisor, specialist agents) | Single agent with tool calling | Simplifies architecture for two-hour constraint |
| Voice triage and call recording | Text-only chat | Multimodal support would be a future enhancement |
| Mobile-native iOS/Android apps | Web-responsive only (desktop-first) | Proves workflow in browser first |
| Full accessibility certification (WCAG 2.1 AAA) | Basic semantic HTML and keyboard support | Production would require full accessibility audit |
| Localization and internationalization (i18n) | English only | Multi-language support is a product feature, not demo requirement |
| Enterprise compliance (SOC 2, HIPAA, GDPR tooling) | No compliance controls | Production would layer these on top of core workflow |
| Real-time collaboration (multiple agents viewing same case) | Single-user view | Production would use WebSocket for collaborative case updates |
| Case routing and assignment rules | Manual case selection in admin portal | Production would auto-route based on category, priority, specialist availability |
| SLA tracking and escalation policies | No SLA enforcement | Production would alert on SLA breaches |
| Customer self-service portal (view case status) | No customer case portal | Customers only interact through chat in demo |
| Knowledge article analytics (views, effectiveness) | No article-level analytics | Production would track which articles drive successful resolutions |
| A/B testing infrastructure | No experimentation framework | Production would test prompt variations, tool thresholds, etc. |
| Persistent shared state between customer and admin | Optional: localStorage or simple Supabase store if needed | Use minimal persistence only if necessary for live demo handoff |

### What This Means for the Demo

For each excluded capability, the demo uses the **simplest possible substitute** that proves the core product thesis:

> Safe automation of bounded support workflows + high-quality human handoff when limits are reached.

The demo is deliberately narrow to be **implementable in two hours** and **recordable in five minutes** while still showing a complete, credible workflow.

---

## Implementation Notes

### Recommended Build Order

See `docs/BUILD_PLAN.md` for detailed hour-by-hour implementation plan.

High-level priorities:

1. **End-to-end escalation flow** (customer message → case creation → admin view)
2. **Customer chat widget** (UI, message input, streaming responses)
3. **Admin case queue and detail view**
4. **Knowledge-based how-to flow** (approved article retrieval)
5. **Account lookup flow** (customer/subscription data tools)
6. **Polish and error handling**

### Key Dependencies

- **Anthropic API key:** Required for Claude model access
- **Vercel account:** For deployment
- **Node.js 18+:** For Next.js development

### Local Development

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add ANTHROPIC_API_KEY to .env.local

# Run development server
npm run dev

# Open browser
# Customer view: http://localhost:3000
# Admin portal: http://localhost:3000/admin
```

### Testing the Demo Scenarios

**Scenario A (Activation Issue):**
1. In chat widget, send: "I upgraded yesterday but cannot access the analytics dashboard."
2. Verify agent checks customer account and subscription
3. Verify agent provides troubleshooting steps or escalates if unresolvable

**Scenario B (How-To Question):**
1. In chat widget, send: "How do I invite a teammate and assign permissions?"
2. Verify agent searches approved knowledge base
3. Verify agent provides step-by-step guidance from approved article

**Scenario C (Urgent Export Error):**
1. In chat widget, send: "My export keeps failing and I need the report for a board meeting today."
2. Verify agent recognizes urgency and technical error
3. Verify agent escalates and creates support case
4. Verify case appears immediately in `/admin` with full context

### Deployment Checklist

- [ ] Push code to GitHub repository
- [ ] Connect repository to Vercel
- [ ] Configure environment variables in Vercel dashboard
- [ ] Deploy to production
- [ ] Test live deployment with all three scenarios
- [ ] Verify no API key exposure in browser code

---

## Review and Sign-Off

**Document Status:** Draft → Ready for Implementation

**Assumptions:**
- Two-hour build time is a hard constraint
- Demo will be recorded, not interactive presentation
- Anthropic API access is available
- Deployment target is Vercel
- No real customer data or production integrations required

**Open Questions:** None (all decisions made for demo scope)

**Approval:**
- [ ] Product lead review
- [ ] Engineering lead review
- [ ] Demo script aligned with PRD

---

*Document version 1.0 — Created June 25, 2026*
