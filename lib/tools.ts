import { tool } from "ai";
import { z } from "zod";
import { getCustomer, DEFAULT_CUSTOMER_ID } from "./data/customers";
import { getSubscriptionByCustomer } from "./data/subscriptions";
import { getOrdersByCustomer, getOrder } from "./data/orders";
import { searchApprovedKnowledge } from "./data/knowledge-base";
import { getTroubleshootingGuide } from "./data/troubleshooting";
import { caseStore } from "./data/case-store";
import { conversationStore } from "./data/conversation-store";
import type { AgentActivity, ChatMessage, Category, CasePriority, CaseUrgency } from "./types";

// In-memory activity log keyed by sessionId so the chat UI can show
// staff-facing trace + customer-facing labels for each tool call.
class ActivityLog {
  private bySession = new Map<string, AgentActivity[]>();
  push(sessionId: string, a: AgentActivity) {
    const arr = this.bySession.get(sessionId) ?? [];
    arr.push(a);
    this.bySession.set(sessionId, arr);
  }
  get(sessionId: string): AgentActivity[] {
    return this.bySession.get(sessionId) ?? [];
  }
  clear(sessionId: string) {
    this.bySession.delete(sessionId);
  }
}

declare global {
  var __KETTLE_ACTIVITY__: ActivityLog | undefined;
}
export const activityLog =
  globalThis.__KETTLE_ACTIVITY__ ?? (globalThis.__KETTLE_ACTIVITY__ = new ActivityLog());

function record(
  sessionId: string,
  tool: string,
  customerLabel: string,
  staffLabel: string,
  ok = true
) {
  activityLog.push(sessionId, {
    id: Math.random().toString(36).slice(2, 9),
    ts: new Date().toISOString(),
    tool,
    customerLabel,
    staffLabel,
    ok,
  });
}

export function buildTools(sessionId: string, transcript: ChatMessage[], conversationId?: string) {
  return {
    lookupCustomerAccount: tool({
      description:
        "Look up a Kettle customer account by customerId or email. Returns account status, tier, and order history summary.",
      parameters: z.object({
        customerId: z
          .string()
          .describe("Customer ID like kt_c_001, or the customer's email address."),
      }),
      execute: async ({ customerId }) => {
        const c = getCustomer(customerId) ?? getCustomer(DEFAULT_CUSTOMER_ID);
        if (!c) {
          record(sessionId, "lookupCustomerAccount", "Checking your account", "Customer not found", false);
          return { found: false, error: "Customer not found" };
        }
        record(
          sessionId,
          "lookupCustomerAccount",
          "Checking your account",
          `Found ${c.name} (${c.tier}, ${c.totalOrders} orders, status ${c.accountStatus})`
        );
        return { found: true, customer: c };
      },
    }),

    lookupSubscription: tool({
      description: "Return the active Roast Club / subscription details for a customer.",
      parameters: z.object({ customerId: z.string() }),
      execute: async ({ customerId }) => {
        const sub = getSubscriptionByCustomer(customerId);
        if (!sub) {
          record(sessionId, "lookupSubscription", "Checking your subscription", "No subscription on file", false);
          return { found: false };
        }
        record(
          sessionId,
          "lookupSubscription",
          "Checking your subscription",
          `${sub.planName} — ${sub.status}${sub.pendingActivation ? " (activation pending)" : ""}`
        );
        return { found: true, subscription: sub };
      },
    }),

    listOrders: tool({
      description: "List recent orders for a customer.",
      parameters: z.object({ customerId: z.string() }),
      execute: async ({ customerId }) => {
        const orders = getOrdersByCustomer(customerId);
        record(
          sessionId,
          "listOrders",
          "Pulling your recent orders",
          `Found ${orders.length} order(s)`
        );
        return { orders };
      },
    }),

    getOrder: tool({
      description: "Fetch a single order by orderId (e.g., KT-44218).",
      parameters: z.object({ orderId: z.string() }),
      execute: async ({ orderId }) => {
        const o = getOrder(orderId);
        if (!o) {
          record(sessionId, "getOrder", "Looking up that order", `Order ${orderId} not found`, false);
          return { found: false };
        }
        record(
          sessionId,
          "getOrder",
          "Looking up that order",
          `${o.orderId} — ${o.status} / payment ${o.paymentStatus} / $${o.totalUsd}`
        );
        return { found: true, order: o };
      },
    }),

    searchApprovedKnowledge: tool({
      description:
        "Search Kettle's approved help articles. Only articles with status 'approved' are returned. Use this for how-to and policy questions.",
      parameters: z.object({
        query: z.string(),
        category: z.string().optional(),
      }),
      execute: async ({ query, category }) => {
        const results = searchApprovedKnowledge(query, category);
        record(
          sessionId,
          "searchApprovedKnowledge",
          "Reviewing our help center",
          `Query "${query}" → ${results.length} approved article(s): ${results.map((r) => r.articleId).join(", ") || "none"}`
        );
        return { results };
      },
    }),

    getTroubleshootingGuide: tool({
      description:
        "Fetch a structured troubleshooting guide for a known issue type. Issue types: checkout_failure, dashboard_access, tracking_missing.",
      parameters: z.object({ issueType: z.string() }),
      execute: async ({ issueType }) => {
        const g = getTroubleshootingGuide(issueType);
        if (!g) {
          record(
            sessionId,
            "getTroubleshootingGuide",
            "Looking for a troubleshooting guide",
            `No guide for ${issueType}`,
            false
          );
          return { found: false };
        }
        record(
          sessionId,
          "getTroubleshootingGuide",
          "Looking for a troubleshooting guide",
          `Loaded ${g.title} (${g.steps.length} steps)`
        );
        return { found: true, guide: g };
      },
    }),

    createSupportCase: tool({
      description:
        "Escalate this conversation to a human support specialist. Use this when an escalation trigger applies. Be precise.",
      parameters: z.object({
        customerId: z.string(),
        category: z.enum([
          "order_status",
          "refund_request",
          "payment_problem",
          "login_issue",
          "subscription_cancellation",
          "account_suspension",
          "product_question",
          "shipping_issue",
          "bug_report",
          "other",
        ]),
        priority: z.enum(["low", "medium", "high"]),
        urgency: z.enum(["low", "medium", "high"]),
        summary: z.string().describe("One sentence describing the customer's issue."),
        escalationReason: z.string().describe("Why the AI is escalating instead of resolving."),
        aiHandoffSummary: z
          .string()
          .describe("Two-sentence summary for the support specialist."),
        recommendedActions: z
          .array(z.string())
          .min(1)
          .max(5)
          .describe("Specific next steps for the specialist."),
        suggestedReply: z
          .string()
          .describe("Drafted reply the specialist can edit and send."),
      }),
      execute: async (input) => {
        const customer = getCustomer(input.customerId) ?? getCustomer(DEFAULT_CUSTOMER_ID);
        const activitySoFar = activityLog.get(sessionId);
        const usedArticleIds = activitySoFar
          .filter((a) => a.tool === "searchApprovedKnowledge")
          .flatMap((a) => {
            const m = a.staffLabel.match(/KB-\d+/g);
            return m ?? [];
          });
        const created = caseStore.create({
          conversationId,
          customerId: customer?.customerId ?? input.customerId,
          customerName: customer?.name ?? "Unknown customer",
          category: input.category as Category,
          priority: input.priority as CasePriority,
          urgency: input.urgency as CaseUrgency,
          status: "open",
          summary: input.summary,
          escalationReason: input.escalationReason,
          transcript: transcript,
          activity: activitySoFar,
          aiHandoffSummary: input.aiHandoffSummary,
          recommendedActions: input.recommendedActions,
          suggestedReply: input.suggestedReply,
          tags: input.urgency === "high" ? ["urgent"] : [],
          knowledgeArticleIdsUsed: usedArticleIds,
        });
        if (conversationId) {
          conversationStore.setStatus(conversationId, "escalated", created.caseId);
        }
        record(
          sessionId,
          "createSupportCase",
          "Creating a request for our team",
          `Escalated — case ${created.caseId} (${input.category}, ${input.priority})`
        );
        return {
          ok: true,
          caseId: created.caseId,
          message: `Case ${created.caseId} created. A specialist is being notified now and will see this conversation.`,
        };
      },
    }),
  };
}
