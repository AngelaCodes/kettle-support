import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToCoreMessages } from "ai";
import { NextRequest } from "next/server";
import { JUNO_SYSTEM_PROMPT } from "@/lib/prompts";
import { buildTools, activityLog } from "@/lib/tools";
import { conversationStore } from "@/lib/data/conversation-store";
import { getCustomer, DEFAULT_CUSTOMER_ID } from "@/lib/data/customers";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const { messages, sessionId, conversationId } = await req.json();
  const sid: string = sessionId ?? "anon";
  const convId: string = conversationId ?? sid;

  const customer = getCustomer(DEFAULT_CUSTOMER_ID);
  const conv = conversationStore.ensure(
    convId,
    customer?.customerId ?? DEFAULT_CUSTOMER_ID,
    customer?.name ?? "Customer"
  );

  // Append the latest user message to the shared conversation
  const last = messages[messages.length - 1];
  if (last && last.role === "user") {
    const exists = conv.messages.some(
      (m) => m.role === "customer" && m.content === last.content && Date.now() - new Date(m.ts).getTime() < 5000
    );
    if (!exists) {
      conversationStore.appendMessage(convId, {
        id: last.id ?? Math.random().toString(36).slice(2, 9),
        role: "customer",
        content: typeof last.content === "string" ? last.content : JSON.stringify(last.content),
        ts: new Date().toISOString(),
      });
    }
  }

  const transcript: ChatMessage[] = messages.map((m: any) => ({
    id: m.id ?? Math.random().toString(36).slice(2, 9),
    role: m.role === "user" ? "customer" : m.role === "assistant" ? "assistant" : "system",
    content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
    ts: new Date().toISOString(),
  }));

  const tools = buildTools(sid, transcript, convId);

  const result = streamText({
    model: anthropic("claude-sonnet-4-5-20250929"),
    system: JUNO_SYSTEM_PROMPT,
    messages: convertToCoreMessages(messages),
    tools,
    maxSteps: 8,
    temperature: 0.3,
    onFinish: async ({ text, toolCalls }) => {
      // Append final assistant message to the shared conversation
      if (text && text.trim().length > 0) {
        conversationStore.appendMessage(convId, {
          id: Math.random().toString(36).slice(2, 9),
          role: "assistant",
          content: text,
          ts: new Date().toISOString(),
          senderName: "Juno",
        });
      }
      // Mirror activity log into the conversation so admin can see it
      conversationStore.setActivity(convId, activityLog.get(sid));
    },
  });

  return result.toDataStreamResponse();
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const sid = url.searchParams.get("sessionId") ?? "anon";
  return Response.json({ activity: activityLog.get(sid) });
}
