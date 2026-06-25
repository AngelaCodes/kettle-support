import type { AgentDef } from "../types";
import { loadRestore, schedulePersist } from "./persistence";

function ago(min: number) {
  return new Date(Date.now() - min * 60_000).toISOString();
}

// All five specialists share Juno's safety guardrails, handoff, knowledge retrieval, and live sync.
// Skill arrays use IDs from skills-library.ts so the UI can look up the human-readable name.
const baseSkills = [
  "knowledge_retrieval",
  "policy_interpretation",
  "clarifying_question",
  "safety_guardrails",
  "handoff_summary",
  "response_drafting",
  "live_conversation_sync",
];

const seedAgents: AgentDef[] = [
  {
    agentId: "ag_juno",
    name: "Juno",
    role: "Primary support agent · routes to specialists",
    status: "deployed",
    capabilities: ["journey", "tool", "integration"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 30),
    updatedAt: ago(60 * 2),
    description:
      "First-line support for Kettle customers. Triages every conversation, answers in-scope questions directly, and hands off to specialists or humans when the question doesn't fit.",
    isPrimary: true,
    handles: [
      "First message in every conversation",
      "Triages to the right specialist",
      "Handles general questions when no specialist fits",
    ],
    toolsList: ["Intent classifier", "Specialist router", "Case creator"],
    handoff: "Anything outside the specialists' scope, or when a customer explicitly asks for a human",
    skills: ["intent_detection", "customer_context_lookup", ...baseSkills, "feedback_capture", "case_creation_routing"],
  },
  {
    agentId: "ag_delivery",
    name: "Delivery Concierge",
    role: "Tracking, roast-status, and delivery support",
    status: "deployed",
    capabilities: ["journey", "tool", "integration"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 14),
    updatedAt: ago(60 * 5),
    description: "Tracking, roast-status, and delivery support for Kettle coffee orders.",
    handles: [
      "Where is my coffee?",
      "When will it ship?",
      "Marked delivered, but missing",
    ],
    toolsList: ["Order lookup", "Carrier tracking", "Delivery policy"],
    handoff: "Missing package, delivery exception, replacement request",
    skills: [
      "intent_detection",
      "order_shipment_lookup",
      "customer_context_lookup",
      ...baseSkills,
      "case_creation_routing",
    ],
  },
  {
    agentId: "ag_subscription",
    name: "Subscription Concierge",
    role: "Cadence, pauses, skips, and cancellations",
    status: "deployed",
    capabilities: ["journey", "tool", "integration"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 12),
    updatedAt: ago(60 * 8),
    description:
      "Helps subscribers manage cadence, coffee preferences, pauses, skips, and cancellations.",
    handles: [
      "Skip next shipment",
      "Switch to monthly",
      "Change my roast",
    ],
    toolsList: ["Subscription lookup", "Shipment cutoff", "Subscription policy"],
    handoff: "Changes after cutoff, policy exceptions, cancellation dispute",
    skills: [
      "intent_detection",
      "subscription_management",
      "customer_context_lookup",
      ...baseSkills,
      "case_creation_routing",
    ],
  },
  {
    agentId: "ag_barista",
    name: "Personal Barista",
    role: "Coffee recommendations and brew guidance",
    status: "deployed",
    capabilities: ["journey"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 10),
    updatedAt: ago(60 * 1),
    description:
      "Coffee recommendations and brew guidance based on taste, equipment, and routine.",
    handles: [
      "Best coffee for espresso?",
      "What grind for French press?",
      "How should I store beans?",
    ],
    toolsList: ["Coffee catalog", "Brew guides", "Freshness guidance"],
    handoff: "Allergens, food safety, medical or ingredient claims",
    skills: [
      "intent_detection",
      "knowledge_retrieval",
      "policy_interpretation",
      "clarifying_question",
      "safety_guardrails",
      "handoff_summary",
      "response_drafting",
      "live_conversation_sync",
      "feedback_capture",
    ],
  },
  {
    agentId: "ag_billing",
    name: "Billing & Payment Guard",
    role: "Charges, declines, and renewals",
    status: "deployed",
    capabilities: ["journey", "tool", "integration"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 8),
    updatedAt: ago(60 * 3),
    description:
      "Explains subscription charges and helps customers recover from payment failures.",
    handles: [
      "Why was I charged?",
      "My card was declined",
      "When does renewal happen?",
    ],
    toolsList: ["Subscription status", "Billing timeline", "Payment policy"],
    handoff: "Duplicate charge, disputed charge, fraud, refund request",
    skills: [
      "intent_detection",
      "subscription_management",
      "customer_context_lookup",
      ...baseSkills,
      "case_creation_routing",
    ],
  },
  {
    agentId: "ag_returns",
    name: "Coffee Quality Triage",
    role: "Product-quality concerns and case prep",
    status: "deployed",
    capabilities: ["journey", "tool", "integration"],
    sources: [],
    artifacts: [],
    buildLog: [],
    createdAt: ago(60 * 24 * 6),
    updatedAt: ago(60 * 4),
    description:
      "Captures product-quality concerns and prepares a complete case for review.",
    handles: [
      "My beans taste stale",
      "The bag was damaged",
      "I received the wrong coffee",
    ],
    toolsList: ["Order history", "Roast batch data", "Quality policy", "Photo upload"],
    handoff: "Refund, replacement, contamination, safety issue",
    skills: [
      "intent_detection",
      "order_shipment_lookup",
      "evidence_collection",
      "customer_context_lookup",
      ...baseSkills,
      "case_creation_routing",
    ],
  },
];

class AgentStore {
  private agents: AgentDef[];
  _counter = 100;
  constructor() {
    const restore = loadRestore();
    if (restore?.agents && Array.isArray(restore.agents) && restore.agents.length > 0) {
      this.agents = restore.agents as AgentDef[];
      this._counter = typeof restore.agentCounter === "number" ? restore.agentCounter : 100;
    } else {
      this.agents = seedAgents.map((a) => ({ ...a }));
    }
  }
  list(): AgentDef[] {
    // Pin Juno (primary) first, then specialists by updatedAt desc.
    const primary = this.agents.filter((a) => a.isPrimary);
    const rest = this.agents
      .filter((a) => !a.isPrimary)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return [...primary, ...rest];
  }
  get(id: string): AgentDef | null {
    return this.agents.find((a) => a.agentId === id) ?? null;
  }
  create(input: Omit<AgentDef, "agentId" | "createdAt" | "updatedAt">): AgentDef {
    const now = new Date().toISOString();
    const a: AgentDef = {
      ...input,
      agentId: `ag_${(this._counter++).toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.agents.unshift(a);
    schedulePersist();
    return a;
  }
  patch(id: string, p: Partial<AgentDef>): AgentDef | null {
    const idx = this.agents.findIndex((a) => a.agentId === id);
    if (idx < 0) return null;
    this.agents[idx] = {
      ...this.agents[idx],
      ...p,
      updatedAt: new Date().toISOString(),
    };
    schedulePersist();
    return this.agents[idx];
  }
}

declare global {
  var __KETTLE_AGENTS__: AgentStore | undefined;
}

export const agentStore =
  globalThis.__KETTLE_AGENTS__ ?? (globalThis.__KETTLE_AGENTS__ = new AgentStore());
