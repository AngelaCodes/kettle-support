"use client";

import { useChat } from "ai/react";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import type { AgentActivity, Conversation, ChatMessage } from "@/lib/types";

const SUGGESTED_PROMPTS = [
  "When is my next shipment?",
  "Skip my next delivery",
  "Track my coffee order",
  "How should I store my beans?",
];

const TIMEOUT_TOTAL_MS = 3 * 60_000; // 3 minutes
const TIMEOUT_WARN_AT_MS = 2 * 60_000 + 30_000; // 2:30 warning

function timeLabel(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

function nowHHMMSS() {
  return timeLabel(new Date().toISOString());
}

function freshConversationId(): string {
  return `c_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  // Fresh ID per page load. No localStorage — refresh = new session.
  const [conversationId, setConversationId] = useState<string>("");
  const [activity, setActivity] = useState<AgentActivity[]>([]);
  const [serverConv, setServerConv] = useState<Conversation | null>(null);
  const [humanInput, setHumanInput] = useState("");
  const [sendingHuman, setSendingHuman] = useState(false);
  const [secondsSinceWrapup, setSecondsSinceWrapup] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConversationId(freshConversationId());
  }, []);

  const sessionId = conversationId;
  const isResolved = serverConv?.status === "resolved";

  const { messages, input, handleInputChange, handleSubmit, isLoading, append, setInput } =
    useChat({
      api: "/api/chat",
      body: { sessionId, conversationId },
    });

  // Live poll server conversation for human_agent messages, awaitingConfirmation, and resolution
  const refreshConv = useCallback(async () => {
    if (!conversationId) return;
    try {
      const r = await fetch(`/api/conversations?id=${conversationId}`);
      if (!r.ok) return;
      const d = await r.json();
      setServerConv(d.conversation);
    } catch {}
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    refreshConv();
    const interval = setInterval(refreshConv, 1200);
    return () => clearInterval(interval);
  }, [conversationId, refreshConv]);

  // Activity log polling (only while Juno is mid-turn)
  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/chat?sessionId=${sessionId}`);
        const data = await res.json();
        setActivity(data.activity ?? []);
      } catch {}
    }, 350);
    return () => clearInterval(interval);
  }, [isLoading, sessionId]);

  useEffect(() => {
    if (isLoading || !sessionId) return;
    fetch(`/api/chat?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((d) => setActivity(d.activity ?? []))
      .catch(() => {});
  }, [isLoading, sessionId, messages.length]);

  // ── 3-min timeout while awaiting confirmation ────────────────────────
  useEffect(() => {
    if (!serverConv?.awaitingConfirmation || !serverConv.wrapupAskedAt) {
      setSecondsSinceWrapup(null);
      return;
    }
    const wrapupTs = new Date(serverConv.wrapupAskedAt).getTime();
    const tick = () => {
      const ms = Date.now() - wrapupTs;
      setSecondsSinceWrapup(Math.floor(ms / 1000));
      if (ms >= TIMEOUT_TOTAL_MS && !isResolved) {
        // Auto-resolve via timeout
        fetch("/api/conversations", {
          method: "POST",
          headers: { "content-type": "application/json", "x-resolved-by": "timeout" },
          body: JSON.stringify({ conversationId, action: "confirm_resolved" }),
        }).then(refreshConv);
      }
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [serverConv?.awaitingConfirmation, serverConv?.wrapupAskedAt, conversationId, isResolved, refreshConv]);

  // Merge useChat's local stream with server thread
  const mergedMessages: ChatMessage[] = useMemo(() => {
    const serverMsgs = serverConv?.messages ?? [];
    if (serverMsgs.length === 0) {
      return messages.map<ChatMessage>((m) => ({
        id: m.id,
        role: m.role === "user" ? "customer" : "assistant",
        content: m.content,
        ts: new Date().toISOString(),
      }));
    }
    const localLast = messages[messages.length - 1];
    const merged = [...serverMsgs];
    if (
      isLoading &&
      localLast &&
      localLast.role === "assistant" &&
      !serverMsgs.some((s) => s.role === "assistant" && s.content === localLast.content)
    ) {
      merged.push({
        id: localLast.id,
        role: "assistant",
        content: localLast.content,
        ts: new Date().toISOString(),
      });
    }
    return merged;
  }, [serverConv, messages, isLoading]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [mergedMessages, isLoading, activity, secondsSinceWrapup]);

  // Mode
  const isEscalated = serverConv?.status === "escalated";
  const hasHumanAgent = mergedMessages.some((m) => m.role === "human_agent");
  const lastAssistantEscalation = activity.some((a) => a.tool === "createSupportCase");
  const awaitingHuman =
    isEscalated && !hasHumanAgent && lastAssistantEscalation && !isLoading;
  const mode: "ai" | "awaiting_human" | "human" | "resolved" = isResolved
    ? "resolved"
    : hasHumanAgent
    ? "human"
    : awaitingHuman
    ? "awaiting_human"
    : "ai";

  const sendToHuman = async () => {
    if (!humanInput.trim() || !conversationId) return;
    setSendingHuman(true);
    try {
      await fetch("/api/conversations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          conversationId,
          content: humanInput.trim(),
          role: "customer",
        }),
      });
      setHumanInput("");
      await refreshConv();
    } finally {
      setSendingHuman(false);
    }
  };

  const confirmResolved = async () => {
    await fetch("/api/conversations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ conversationId, action: "confirm_resolved" }),
    });
    await refreshConv();
  };

  const continueSession = async () => {
    await fetch("/api/conversations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ conversationId, action: "continue_session" }),
    });
    await refreshConv();
  };

  const startNewSession = () => {
    setConversationId(freshConversationId());
    setServerConv(null);
    setActivity([]);
    setHumanInput("");
    setInput("");
    // useChat doesn't expose a reset; the new conversationId effectively starts fresh server-side
    window.location.reload();
  };

  // ── Visual session boundaries: compute where dividers go ─────────────
  // We render a divider above the first message of each new "phase":
  // - First Juno message
  // - First human_agent message (handoff)
  // - First message after resolution
  const renderedRows = useMemo(() => {
    const rows: Array<
      | { kind: "divider"; key: string; label: string; sub?: string; ts?: string }
      | { kind: "message"; key: string; msg: ChatMessage; index: number }
    > = [];

    let prevRole: ChatMessage["role"] | null = null;
    let seenAssistant = false;
    let seenHumanAgent = false;

    mergedMessages.forEach((m, i) => {
      const isFirstAssistant = m.role === "assistant" && !seenAssistant;
      const isFirstHumanAgent = m.role === "human_agent" && !seenHumanAgent;

      if (isFirstAssistant) {
        rows.push({
          kind: "divider",
          key: `div-juno-${i}`,
          label: "Juno is on it",
          sub: "AI support",
          ts: m.ts,
        });
        seenAssistant = true;
      }
      if (isFirstHumanAgent) {
        rows.push({
          kind: "divider",
          key: `div-human-${i}`,
          label: `${m.senderName ?? "A specialist"} joined`,
          sub: "Human support",
          ts: m.ts,
        });
        seenHumanAgent = true;
      }

      rows.push({ kind: "message", key: m.id, msg: m, index: i });
      prevRole = m.role;
    });

    return rows;
  }, [mergedMessages]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 hairline bg-ink text-paper px-5 py-3 hover:bg-blueprint transition-colors flex items-center gap-3 shadow-hard"
        aria-label="Open Juno chat"
      >
        <span className="tag text-paper opacity-70">support</span>
        <span className="display-i text-xl leading-none">Juno</span>
        <span className="w-2 h-2 bg-ok pulse-dot" />
      </button>
    );
  }

  // Header adapts to mode
  const headerName =
    mode === "resolved"
      ? "Conversation ended"
      : mode === "human"
      ? "Kettle support"
      : mode === "awaiting_human"
      ? "Bringing in support"
      : "Juno";
  const headerSub =
    mode === "resolved"
      ? serverConv?.resolvedBy === "timeout"
        ? "auto-closed"
        : "marked resolved"
      : mode === "human"
      ? "with a specialist"
      : mode === "awaiting_human"
      ? "a specialist is joining…"
      : "kettle support · demo";

  const showWarning =
    serverConv?.awaitingConfirmation &&
    secondsSinceWrapup !== null &&
    secondsSinceWrapup * 1000 >= TIMEOUT_WARN_AT_MS &&
    !isResolved;
  const secondsLeft =
    secondsSinceWrapup === null ? null : Math.max(0, Math.ceil((TIMEOUT_TOTAL_MS - secondsSinceWrapup * 1000) / 1000));

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[400px] max-w-[calc(100vw-2rem)] h-[640px] max-h-[calc(100vh-3rem)] hairline bg-paper flex flex-col shadow-hard">
      {/* Header */}
      <div className="rule-b px-5 py-3 flex items-center justify-between bg-paper">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="display-i text-2xl leading-none truncate">{headerName}</span>
          <span className="tag text-mute truncate">{headerSub}</span>
        </div>
        <div className="flex items-center gap-2">
          {(mode === "resolved" || serverConv) && (
            <button
              onClick={startNewSession}
              className="tag text-mute hover:text-ink"
              title="Start a new conversation"
            >
              new
            </button>
          )}
          <button
            onClick={() => setOpen(false)}
            className="tag text-mute hover:text-ink"
            aria-label="Close chat"
          >
            close ×
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollerRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {mergedMessages.length === 0 && (
          <>
            <div className="space-y-1">
              <div className="tag text-mute">juno · {nowHHMMSS()}</div>
              <p className="text-[15px] leading-relaxed">
                Hi — I'm Juno. I can check your orders, walk you through returns, or hand
                you to a specialist if your question needs one. What's going on?
              </p>
            </div>
            <div className="space-y-2 pt-2">
              <div className="tag text-mute">try</div>
              <div className="grid grid-cols-1 gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => append({ role: "user", content: p })}
                    className="text-left hairline bg-paper px-3 py-2 text-[13px] hover:bg-card transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {renderedRows.map((row) => {
          if (row.kind === "divider") {
            return <SessionDivider key={row.key} label={row.label} sub={row.sub} ts={row.ts} />;
          }
          const m = row.msg;
          const isLast = row.index === mergedMessages.length - 1;
          const showActivityTrace = isLast && m.role === "assistant" && activity.length > 0;
          return (
            <div key={row.key} className="space-y-2">
              {showActivityTrace && <ActivityTrace items={activity} />}
              <div className="space-y-1">
                <div className="tag text-mute">
                  {m.role === "customer"
                    ? "you"
                    : m.role === "assistant"
                    ? "juno"
                    : (m.senderName ?? "support").toLowerCase()}{" "}
                  · {timeLabel(m.ts) || nowHHMMSS()}
                </div>
                <div
                  className={
                    m.role === "human_agent"
                      ? "text-[15px] leading-relaxed text-ink bg-card hairline px-3 py-2"
                      : "text-[15px] leading-relaxed text-ink"
                  }
                >
                  {m.content}
                </div>
              </div>
            </div>
          );
        })}

        {/* Juno still streaming */}
        {isLoading && (
          <div className="space-y-2">
            {activity.length > 0 &&
              renderedRows.length > 0 &&
              renderedRows[renderedRows.length - 1].kind === "message" &&
              (renderedRows[renderedRows.length - 1] as any).msg.role !== "assistant" && (
                <ActivityTrace items={activity} live />
              )}
            <div className="flex items-center gap-2 text-mute">
              <span className="w-1.5 h-1.5 bg-ink pulse-dot" />
              <span className="trace">juno is thinking</span>
            </div>
          </div>
        )}

        {/* Awaiting handoff pulse */}
        {mode === "awaiting_human" && (
          <div className="hairline bg-card px-3 py-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-blueprint pulse-dot rounded-full" />
              <span className="trace text-ink">a specialist is being notified…</span>
            </div>
            <div className="trace text-mute pl-3.5">
              this conversation is now visible to kettle support · they'll join shortly
            </div>
          </div>
        )}

        {/* Wrap-up confirmation prompt */}
        {serverConv?.awaitingConfirmation && !isResolved && (
          <div className="hairline bg-paper px-3 py-3 space-y-2 border-2 border-ink">
            <div className="tag text-mute">are we done here?</div>
            <p className="text-[14px] leading-relaxed">
              {(serverConv.messages[serverConv.messages.length - 1]?.senderName ?? "A specialist")
                .split(" ")[0]}{" "}
              asked if you need anything else. If you're all set, we'll close this chat.
            </p>
            {showWarning && (
              <div className="trace text-signal">
                closing in {secondsLeft}s due to inactivity…
              </div>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={confirmResolved}
                className="hairline bg-ink text-paper px-3 py-2 tag hover:bg-ok transition-colors"
              >
                yes, all set →
              </button>
              <button
                onClick={continueSession}
                className="hairline bg-paper px-3 py-2 tag hover:bg-card transition-colors"
              >
                still need help
              </button>
            </div>
          </div>
        )}

        {/* Resolved divider + wrap-up */}
        {isResolved && (
          <>
            <SessionDivider
              label={
                serverConv?.resolvedBy === "timeout"
                  ? "Closed due to inactivity"
                  : serverConv?.resolvedBy === "specialist"
                  ? "Specialist closed the conversation"
                  : "Marked resolved"
              }
              sub="end of session"
              ts={serverConv?.resolvedAt}
              terminal
            />
            <div className="hairline bg-card px-3 py-3 space-y-2">
              <p className="text-[14px] leading-relaxed">
                Thanks — this chat is now closed. If something else comes up, we're a
                click away.
              </p>
              <button
                onClick={startNewSession}
                className="hairline bg-ink text-paper px-3 py-2 tag hover:bg-blueprint"
              >
                start a new conversation →
              </button>
            </div>
          </>
        )}
      </div>

      {/* Input area — changes by mode */}
      {isResolved ? (
        <div className="rule px-5 py-3 bg-paper">
          <div className="trace text-mute text-center">session ended</div>
        </div>
      ) : mode === "human" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendToHuman();
          }}
          className="rule px-5 py-3 bg-paper"
        >
          <div className="flex items-center gap-2">
            <input
              value={humanInput}
              onChange={(e) => setHumanInput(e.target.value)}
              placeholder="Reply to support…"
              className="flex-1 bg-transparent text-[15px] placeholder:text-mute focus:outline-none"
              disabled={sendingHuman}
            />
            <button
              type="submit"
              disabled={!humanInput.trim() || sendingHuman}
              className="tag bg-ink text-paper px-3 py-1.5 disabled:opacity-40 hover:bg-blueprint transition-colors"
            >
              send →
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="rule px-5 py-3 bg-paper">
          <div className="flex items-center gap-2">
            <input
              value={input}
              onChange={handleInputChange}
              placeholder={mode === "awaiting_human" ? "Waiting for a specialist…" : "Type a message…"}
              className="flex-1 bg-transparent text-[15px] placeholder:text-mute focus:outline-none"
              disabled={isLoading || mode === "awaiting_human"}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading || mode === "awaiting_human"}
              className="tag bg-ink text-paper px-3 py-1.5 disabled:opacity-40 hover:bg-blueprint transition-colors"
            >
              send →
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Session divider — the visual handoff marker between phases
// ─────────────────────────────────────────────────────────────────────────
function SessionDivider({
  label,
  sub,
  ts,
  terminal,
}: {
  label: string;
  sub?: string;
  ts?: string;
  terminal?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 py-2">
      <div className={`flex-1 h-px ${terminal ? "bg-ink" : "bg-ink/30"}`} />
      <div className="text-center px-2">
        <div className={`tag ${terminal ? "text-ink" : "text-mute"}`}>{label}</div>
        {sub && <div className="trace text-mute mt-0.5">{sub}{ts ? ` · ${timeLabel(ts)}` : ""}</div>}
      </div>
      <div className={`flex-1 h-px ${terminal ? "bg-ink" : "bg-ink/30"}`} />
    </div>
  );
}

function ActivityTrace({ items, live }: { items: AgentActivity[]; live?: boolean }) {
  return (
    <div className="hairline bg-card px-3 py-2 space-y-1">
      <div className="tag text-mute mb-1">activity</div>
      {items.map((a) => {
        const time = new Date(a.ts).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        });
        return (
          <div key={a.id} className="trace text-ink flex items-baseline gap-2">
            <span className="text-mute">{time}</span>
            <span>→</span>
            <span>{a.customerLabel.toLowerCase()}</span>
            <span className={a.ok ? "text-ok" : "text-signal"}>{a.ok ? "✓" : "!"}</span>
          </div>
        );
      })}
      {live && (
        <div className="trace text-mute flex items-baseline gap-2">
          <span className="pulse-dot">…</span>
        </div>
      )}
    </div>
  );
}
