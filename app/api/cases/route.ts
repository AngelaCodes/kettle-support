import { NextRequest } from "next/server";
import { caseStore } from "@/lib/data/case-store";
import { conversationStore } from "@/lib/data/conversation-store";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ cases: caseStore.list() });
}

export async function PATCH(req: NextRequest) {
  const { caseId, action, payload } = await req.json();
  const existing = caseStore.get(caseId);
  if (!existing) return Response.json({ error: "Case not found" }, { status: 404 });

  if (action === "resolve") {
    const updated = caseStore.update(caseId, {
      status: "resolved",
      resolvedAt: new Date().toISOString(),
    });
    return Response.json({ case: updated });
  }
  if (action === "mark_product_bug") {
    const tags = Array.from(new Set([...(existing.tags ?? []), "product_bug"]));
    const updated = caseStore.update(caseId, {
      tags,
      status: "in_progress",
    });
    return Response.json({ case: updated });
  }
  if (action === "send_reply" || action === "send_and_resolve") {
    const reply = (payload?.reply ?? existing.suggestedReply).trim();
    if (!reply) {
      return Response.json({ error: "reply is empty" }, { status: 400 });
    }
    const sender = payload?.senderName ?? "Taylor from Kettle Support";

    // Mirror into live conversation so customer's widget picks it up.
    if (existing.conversationId) {
      conversationStore.appendMessage(existing.conversationId, {
        id: Math.random().toString(36).slice(2, 9),
        role: "human_agent",
        content: reply,
        ts: new Date().toISOString(),
        senderName: sender,
      });
      if (action === "send_and_resolve") {
        conversationStore.resolve(existing.conversationId, "specialist");
      }
    }

    // Append to case transcript as well so the case view always reflects what was sent.
    const next = [
      ...existing.transcript,
      {
        id: Math.random().toString(36).slice(2, 9),
        role: "human_agent" as const,
        content: reply,
        ts: new Date().toISOString(),
        senderName: sender,
      },
    ];

    const updated = caseStore.update(caseId, {
      transcript: next,
      suggestedReply: reply,
      status: action === "send_and_resolve" ? "resolved" : "in_progress",
      resolvedAt:
        action === "send_and_resolve" ? new Date().toISOString() : existing.resolvedAt,
    });
    return Response.json({ case: updated });
  }
  if (action === "add_internal_note") {
    const note = (payload?.reply ?? "").trim();
    if (!note) return Response.json({ error: "note is empty" }, { status: 400 });
    const author = payload?.senderName ?? "Taylor from Kettle Support";
    const next = [
      ...existing.transcript,
      {
        id: Math.random().toString(36).slice(2, 9),
        role: "system" as const,
        content: `INTERNAL NOTE — ${note}`,
        ts: new Date().toISOString(),
        senderName: author,
      },
    ];
    const updated = caseStore.update(caseId, { transcript: next });
    return Response.json({ case: updated });
  }
  if (action === "update_reply") {
    const updated = caseStore.update(caseId, {
      suggestedReply: payload?.reply ?? existing.suggestedReply,
    });
    return Response.json({ case: updated });
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
}
