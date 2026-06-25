import type { Conversation, ChatMessage, AgentActivity, ConversationStatus } from "../types";
import { loadRestore, schedulePersist } from "./persistence";

class ConversationStore {
  private conversations = new Map<string, Conversation>();

  constructor() {
    const restore = loadRestore();
    if (restore?.conversations && Array.isArray(restore.conversations)) {
      for (const c of restore.conversations as Conversation[]) {
        if (c?.conversationId) this.conversations.set(c.conversationId, c);
      }
    }
  }

  list(): Conversation[] {
    return Array.from(this.conversations.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  get(id: string): Conversation | null {
    return this.conversations.get(id) ?? null;
  }

  ensure(conversationId: string, customerId: string, customerName: string): Conversation {
    const existing = this.conversations.get(conversationId);
    if (existing) return existing;
    const now = new Date().toISOString();
    const conv: Conversation = {
      conversationId,
      customerId,
      customerName,
      status: "live",
      messages: [],
      activity: [],
      createdAt: now,
      updatedAt: now,
    };
    this.conversations.set(conversationId, conv);
    schedulePersist();
    return conv;
  }

  appendMessage(conversationId: string, msg: ChatMessage): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    conv.messages.push(msg);
    conv.updatedAt = msg.ts;
    if (msg.role === "customer") conv.lastCustomerMessageAt = msg.ts;
    if (msg.role === "assistant" || msg.role === "human_agent") conv.lastAgentMessageAt = msg.ts;
    schedulePersist();
    return conv;
  }

  setActivity(conversationId: string, activity: AgentActivity[]): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    conv.activity = activity;
    conv.updatedAt = new Date().toISOString();
    schedulePersist();
    return conv;
  }

  setStatus(
    conversationId: string,
    status: ConversationStatus,
    caseId?: string
  ): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    conv.status = status;
    if (caseId) conv.caseId = caseId;
    conv.updatedAt = new Date().toISOString();
    schedulePersist();
    return conv;
  }

  setAwaitingConfirmation(conversationId: string): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    const now = new Date().toISOString();
    conv.awaitingConfirmation = true;
    conv.wrapupAskedAt = now;
    conv.updatedAt = now;
    schedulePersist();
    return conv;
  }

  clearAwaitingConfirmation(conversationId: string): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    conv.awaitingConfirmation = false;
    conv.wrapupAskedAt = undefined;
    conv.updatedAt = new Date().toISOString();
    schedulePersist();
    return conv;
  }

  resolve(
    conversationId: string,
    resolvedBy: "customer" | "timeout" | "specialist"
  ): Conversation | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;
    const now = new Date().toISOString();
    conv.status = "resolved";
    conv.resolvedAt = now;
    conv.resolvedBy = resolvedBy;
    conv.awaitingConfirmation = false;
    conv.updatedAt = now;
    schedulePersist();
    return conv;
  }
}

declare global {
  var __KETTLE_CONVERSATIONS__: ConversationStore | undefined;
}

export const conversationStore =
  globalThis.__KETTLE_CONVERSATIONS__ ??
  (globalThis.__KETTLE_CONVERSATIONS__ = new ConversationStore());
