import { NextRequest } from "next/server";
import { conversationStore } from "@/lib/data/conversation-store";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (id) {
    const conv = conversationStore.get(id);
    if (!conv) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ conversation: conv });
  }
  return Response.json({ conversations: conversationStore.list() });
}

// Append a message to an existing conversation OR perform a session action.
// Supported actions: request_wrapup, confirm_resolved, continue_session.
// Supported roles for plain messages: human_agent (specialist reply), customer (customer follow-up after human has joined).
export async function POST(req: NextRequest) {
  const { conversationId, content, senderName, role, action } = await req.json();

  if (!conversationId) {
    return Response.json({ error: "conversationId required" }, { status: 400 });
  }
  const conv = conversationStore.get(conversationId);
  if (!conv) return Response.json({ error: "Conversation not found" }, { status: 404 });

  // ── Session lifecycle actions ────────────────────────────────────────
  if (action === "request_wrapup") {
    // Maya clicks "ask: anything else?". We post a system-style message in her voice and start the timer.
    const msg = {
      id: Math.random().toString(36).slice(2, 9),
      role: "human_agent" as const,
      content: "Is there anything else I can help you with?",
      ts: new Date().toISOString(),
      senderName: senderName ?? "Maya from Kettle Support",
    };
    conversationStore.appendMessage(conversationId, msg);
    conversationStore.setAwaitingConfirmation(conversationId);
    return Response.json({ conversation: conversationStore.get(conversationId) });
  }

  if (action === "confirm_resolved") {
    // Customer hit "Yes, all set" — or the 3-minute timer expired.
    const resolvedBy: "customer" | "timeout" =
      (req.headers.get("x-resolved-by") as any) === "timeout" ? "timeout" : "customer";
    conversationStore.resolve(conversationId, resolvedBy);
    return Response.json({ conversation: conversationStore.get(conversationId) });
  }

  if (action === "continue_session") {
    // Customer hit "Still need help" — clear the awaiting flag, conversation stays open.
    conversationStore.clearAwaitingConfirmation(conversationId);
    return Response.json({ conversation: conversationStore.get(conversationId) });
  }

  // ── Plain message append ─────────────────────────────────────────────
  if (!content) {
    return Response.json({ error: "content required" }, { status: 400 });
  }

  const msgRole: "human_agent" | "customer" = role === "customer" ? "customer" : "human_agent";

  const msg = {
    id: Math.random().toString(36).slice(2, 9),
    role: msgRole,
    content,
    ts: new Date().toISOString(),
    senderName:
      msgRole === "human_agent" ? senderName ?? "Maya from Kettle Support" : senderName,
  };
  conversationStore.appendMessage(conversationId, msg);

  // If the customer typed a message while awaiting confirmation, clear the flag
  // so they don't see the wrap-up prompt anymore — they're actively engaging again.
  if (msgRole === "customer" && conv.awaitingConfirmation) {
    conversationStore.clearAwaitingConfirmation(conversationId);
  }

  return Response.json({ conversation: conversationStore.get(conversationId) });
}
