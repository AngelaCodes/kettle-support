import type { SupportCase, ChatMessage } from "../types";

function ago(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function tx(role: "customer" | "assistant", content: string, minutesAgo: number): ChatMessage {
  return {
    id: Math.random().toString(36).slice(2, 9),
    role,
    content,
    ts: ago(minutesAgo),
  };
}

export const seededCases: SupportCase[] = [
  {
    caseId: "KT-CS-1001",
    customerId: "kt_c_seed_01",
    customerName: "Joseph Brown",
    category: "payment_problem",
    priority: "high",
    urgency: "high",
    status: "open",
    summary: "Card was charged but the order shows 'failed' in their account.",
    escalationReason:
      "Payment captured by Stripe but order status is 'failed'. Customer cannot self-resolve and is owed clarification within 24h.",
    transcript: [
      tx("customer", "Hi, I was charged $42 but my order shows as failed. What happened?", 92),
      tx(
        "assistant",
        "I'm sorry — I see a charge on your account but no shipped order. Let me create a case so a specialist can verify with our payment processor and either refund or resend the order.",
        91
      ),
    ],
    activity: [
      {
        id: "a1",
        ts: ago(91),
        tool: "lookupCustomerAccount",
        customerLabel: "Checking your account",
        staffLabel: "Verified customer account (Joseph Brown, member, 9 orders)",
        ok: true,
      },
      {
        id: "a2",
        ts: ago(91),
        tool: "getOrder",
        customerLabel: "Pulling order details",
        staffLabel: "Found order KT-44011 — payment_status: captured, order_status: failed",
        ok: true,
      },
      {
        id: "a3",
        ts: ago(90),
        tool: "createSupportCase",
        customerLabel: "Creating a request for our team",
        staffLabel: "Case created — escalated, payment captured but order failed",
        ok: true,
      },
    ],
    aiHandoffSummary:
      "Joseph's $42 charge captured cleanly, but the order is marked failed in our system. Likely Stripe webhook race or inventory hold. Verify in Stripe, then either resend or refund.",
    recommendedActions: [
      "Look up payment intent for order KT-44011 in Stripe dashboard.",
      "If captured and inventory is in stock, force-place the order and email tracking.",
      "If inventory issue, refund and offer 15% credit per the goodwill policy.",
    ],
    suggestedReply:
      "Hi Joseph — thank you for flagging this. I confirmed your card was charged but the order didn't make it into our shipping queue. I'm placing it manually right now and you'll get tracking within the hour. If anything looks off, just reply here.",
    createdAt: ago(90),
    updatedAt: ago(90),
    tags: ["urgent"],
    source: "seeded",
  },
  {
    caseId: "KT-CS-1002",
    customerId: "kt_c_seed_02",
    customerName: "Mary Taylor",
    category: "subscription_cancellation",
    priority: "medium",
    urgency: "medium",
    status: "open",
    summary: "Roast Club subscription canceled without their request — wants clarification.",
    escalationReason:
      "Customer reports an unauthorized cancellation. Account ownership / billing dispute requires human review.",
    transcript: [
      tx("customer", "My Roast Club subscription was cancelled and I didn't do it. Why?", 220),
      tx(
        "assistant",
        "That's not OK — I'm escalating this to a specialist who can review the cancellation event and your account history.",
        219
      ),
    ],
    activity: [
      {
        id: "b1",
        ts: ago(220),
        tool: "lookupCustomerAccount",
        customerLabel: "Checking your account",
        staffLabel: "Account active; subscription canceled 2026-06-22 via web session from a new device",
        ok: true,
      },
      {
        id: "b2",
        ts: ago(219),
        tool: "createSupportCase",
        customerLabel: "Creating a request for our team",
        staffLabel: "Escalated — possible unauthorized cancellation",
        ok: true,
      },
    ],
    aiHandoffSummary:
      "Mary's Roast Club subscription was canceled from a new device on 2026-06-22. She did not initiate it. Could be shared household, account compromise, or our UI confusion.",
    recommendedActions: [
      "Pull session log for cancellation event (IP, device, geo).",
      "Reach out to confirm Mary's identity before reactivating.",
      "If unauthorized, reset password and force re-auth on all sessions.",
    ],
    suggestedReply:
      "Hi Mary — I'm sorry, that shouldn't happen. I can see the cancellation came from a device we haven't seen before. Can you confirm whether anyone else has access to your account? Either way I'll reactivate your subscription and secure your account.",
    createdAt: ago(220),
    updatedAt: ago(220),
    source: "seeded",
  },
  {
    caseId: "KT-CS-1003",
    customerId: "kt_c_seed_03",
    customerName: "Linda Moore",
    category: "refund_request",
    priority: "low",
    urgency: "low",
    status: "in_progress",
    summary: "Wants a refund for coffee that arrived stale.",
    escalationReason:
      "Refund decision involves a goodwill exception (coffee was 35 days old at delivery — outside roast freshness window).",
    transcript: [
      tx("customer", "The beans I got last week taste stale. Can I get a refund?", 880),
      tx(
        "assistant",
        "I'm sorry to hear that — let me start a refund request and flag it for a specialist who can verify the roast date.",
        879
      ),
    ],
    activity: [
      {
        id: "c1",
        ts: ago(880),
        tool: "searchApprovedKnowledge",
        customerLabel: "Reviewing our return policy",
        staffLabel: "Cited KB-102 (returns within 14 days for opened coffee)",
        ok: true,
      },
      {
        id: "c2",
        ts: ago(879),
        tool: "createSupportCase",
        customerLabel: "Creating a request for our team",
        staffLabel: "Escalated — outside standard freshness window, needs goodwill decision",
        ok: true,
      },
    ],
    aiHandoffSummary:
      "Linda's last order shipped 35 days after roast date (outside our 21-day freshness target). She wants a refund. Specialist should decide whether to refund or re-ship.",
    recommendedActions: [
      "Confirm roast date in inventory log for order KT-43788.",
      "If verified stale, refund and ship a fresh bag at no charge.",
    ],
    suggestedReply:
      "Hi Linda — thank you for flagging this. Coffee that old shouldn't have shipped. I'm refunding the bag and sending a fresh one out today. You don't need to send the old one back.",
    createdAt: ago(880),
    updatedAt: ago(45),
    source: "seeded",
  },
  {
    caseId: "KT-CS-1004",
    customerId: "kt_c_seed_04",
    customerName: "Thomas Miller",
    category: "account_suspension",
    priority: "high",
    urgency: "medium",
    status: "escalated",
    summary: "Account locked — customer says they did nothing wrong.",
    escalationReason:
      "Automated fraud flag triggered. Specialist must review and unlock or confirm.",
    transcript: [
      tx("customer", "My account is locked and I can't even log in. I haven't done anything weird.", 1400),
      tx(
        "assistant",
        "I see your account is flagged. I'm escalating to our trust team — they'll review within a few hours.",
        1399
      ),
    ],
    activity: [
      {
        id: "d1",
        ts: ago(1400),
        tool: "lookupCustomerAccount",
        customerLabel: "Checking your account",
        staffLabel: "Account suspended 2026-06-23 — fraud rule: address mismatch on 3 consecutive orders",
        ok: true,
      },
      {
        id: "d2",
        ts: ago(1399),
        tool: "createSupportCase",
        customerLabel: "Creating a request for our team",
        staffLabel: "Escalated to trust team",
        ok: true,
      },
    ],
    aiHandoffSummary:
      "Thomas's account was auto-suspended by the fraud rules engine after 3 orders with mismatched billing/shipping. Could be a gift sender or legitimate move.",
    recommendedActions: [
      "Pull the 3 flagged orders and verify card details + shipping address pattern.",
      "If gifts, whitelist customer and unlock account.",
    ],
    suggestedReply:
      "Hi Thomas — our system flagged some unusual address patterns on your recent orders. This is usually a false alarm when someone is sending gifts. I'm reviewing now and will get back to you within a few hours.",
    createdAt: ago(1400),
    updatedAt: ago(1399),
    source: "seeded",
  },
  {
    caseId: "KT-CS-1005",
    customerId: "kt_c_seed_05",
    customerName: "Karen Jones",
    category: "shipping_issue",
    priority: "medium",
    urgency: "low",
    status: "resolved",
    summary: "Package marked delivered but customer didn't receive it.",
    escalationReason:
      "USPS shows delivered but customer reports missing. Specialist filed claim.",
    transcript: [
      tx("customer", "Tracking says delivered but I never got the package.", 4000),
      tx(
        "assistant",
        "Sorry to hear that. I'm filing a missing-package case so we can resend or refund.",
        3999
      ),
    ],
    activity: [
      {
        id: "e1",
        ts: ago(3999),
        tool: "createSupportCase",
        customerLabel: "Creating a request for our team",
        staffLabel: "Escalated — missing package claim",
        ok: true,
      },
    ],
    aiHandoffSummary:
      "Karen's package was scanned as delivered to her address but she never received it. Filed USPS claim and reshipped — resolved.",
    recommendedActions: [],
    suggestedReply: "Hi Karen — your replacement is on its way, tracking is in your email. Sorry for the trouble!",
    createdAt: ago(4000),
    updatedAt: ago(1200),
    resolvedAt: ago(1200),
    source: "seeded",
  },
];
