import { NextRequest } from "next/server";
import { caseStore } from "@/lib/data/case-store";
import { conversationStore } from "@/lib/data/conversation-store";
import { getCustomer } from "@/lib/data/customers";
import { getSubscriptionByCustomer } from "@/lib/data/subscriptions";
import { getOrdersByCustomer } from "@/lib/data/orders";
import type { CustomerIdentityState } from "@/lib/types";

export const runtime = "nodejs";

// Returns the case plus everything the admin workspace needs to make decisions
// without a flurry of follow-up requests.
export async function GET(
  _req: NextRequest,
  { params }: { params: { caseId: string } }
) {
  const c = caseStore.get(params.caseId);
  if (!c) return Response.json({ error: "Case not found" }, { status: 404 });

  const customer = getCustomer(c.customerId);
  const subscription = customer ? getSubscriptionByCustomer(customer.customerId) : null;
  const orders = customer ? getOrdersByCustomer(customer.customerId) : [];

  // If the case has a live conversationId, get the latest conversation state
  // (newer messages may exist beyond the snapshot stored in case.transcript).
  const conversation = c.conversationId
    ? conversationStore.get(c.conversationId)
    : null;

  // Derive identity state heuristically. Real product would key this off auth.
  let identity: CustomerIdentityState = "guest";
  if (customer) {
    identity = "authenticated";
  } else if (c.customerName && c.customerName !== "Unknown customer") {
    identity = "match_pending";
  }

  const priorCases = caseStore
    .list()
    .filter((other) => other.customerId === c.customerId && other.caseId !== c.caseId);

  return Response.json({
    case: c,
    conversation,
    customer,
    subscription,
    orders,
    identity,
    priorCases: priorCases.map((p) => ({
      caseId: p.caseId,
      category: p.category,
      status: p.status,
      summary: p.summary,
      createdAt: p.createdAt,
    })),
  });
}
