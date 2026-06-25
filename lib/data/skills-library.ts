// The 14 skills that compose every agent's behavior.
// Each agent declares which subset it needs; the runtime would wire them in.
// For the demo, these are reference data that explains *how* an agent works.

export interface AgentSkill {
  id: string;
  name: string;
  whyItMatters: string;
}

export const SKILL_LIBRARY: AgentSkill[] = [
  {
    id: "intent_detection",
    name: "Intent detection",
    whyItMatters: "Routes the question to the right specialist",
  },
  {
    id: "customer_context_lookup",
    name: "Customer identity and context lookup",
    whyItMatters: "Finds subscription, order, address, and prior-case details",
  },
  {
    id: "order_shipment_lookup",
    name: "Order and shipment lookup",
    whyItMatters: "Supports delivery, freshness, and missing-package questions",
  },
  {
    id: "subscription_management",
    name: "Subscription management",
    whyItMatters: "Checks frequency, next roast date, cutoff date, and status",
  },
  {
    id: "knowledge_retrieval",
    name: "Knowledge retrieval",
    whyItMatters: "Ensures answers come from approved support and product content",
  },
  {
    id: "policy_interpretation",
    name: "Policy interpretation",
    whyItMatters: "Applies return, cancellation, shipping, and replacement rules consistently",
  },
  {
    id: "clarifying_question",
    name: "Clarifying-question skill",
    whyItMatters: "Asks only for missing information, not a long intake form",
  },
  {
    id: "case_creation_routing",
    name: "Case creation and routing",
    whyItMatters: "Sends complex cases to the right human queue",
  },
  {
    id: "handoff_summary",
    name: "Human-handoff summary",
    whyItMatters: "Converts a long chat into a useful case summary",
  },
  {
    id: "response_drafting",
    name: "Response drafting",
    whyItMatters: "Gives agents an editable, customer-ready reply",
  },
  {
    id: "evidence_collection",
    name: "Evidence collection",
    whyItMatters: "Requests photo, order ID, delivery details, or product-lot information",
  },
  {
    id: "safety_guardrails",
    name: "Safety and escalation guardrails",
    whyItMatters: "Stops AI from authorizing refunds, replacements, or safety decisions",
  },
  {
    id: "live_conversation_sync",
    name: "Live conversation sync",
    whyItMatters: "Lets a human join the same thread without forcing the customer to repeat themselves",
  },
  {
    id: "feedback_capture",
    name: "Feedback capture",
    whyItMatters: "Captures \"Was this helpful?\" and resolution outcome to improve the system",
  },
];

export function getSkill(id: string): AgentSkill | null {
  return SKILL_LIBRARY.find((s) => s.id === id) ?? null;
}
