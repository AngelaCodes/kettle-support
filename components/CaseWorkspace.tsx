"use client";

import { useEffect, useMemo, useState, useCallback, useRef, useDeferredValue } from "react";
import type {
  SupportCase,
  Conversation,
  ChatMessage,
  Customer,
  Subscription,
  Order,
  KnowledgeArticle,
  CustomerIdentityState,
} from "@/lib/types";

const CATEGORY_LABEL: Record<string, string> = {
  order_status: "order status",
  refund_request: "refund",
  payment_problem: "payment",
  login_issue: "login",
  subscription_cancellation: "subscription",
  account_suspension: "account",
  product_question: "product q",
  shipping_issue: "shipping",
  bug_report: "bug",
  other: "other",
};

const KB_CATEGORY_FILTERS = [
  { id: "all", label: "All" },
  { id: "shipping_issue", label: "Delivery" },
  { id: "subscription_cancellation", label: "Subscription" },
  { id: "payment_problem", label: "Billing" },
  { id: "product_question", label: "Coffee guidance" },
  { id: "refund_request", label: "Returns & quality" },
];

function timeHHMM(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function timeAgo(iso: string): string {
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function buildSuggestedKbQuery(c: SupportCase): string {
  // Pick the customer's most recent message for the query so the suggestion
  // tracks what they actually asked, not the case's machine-generated summary.
  const lastCustomer = [...c.transcript]
    .reverse()
    .find((m) => m.role === "customer");
  if (lastCustomer) return lastCustomer.content.slice(0, 80);
  return c.summary;
}

type CaseDetailPayload = {
  case: SupportCase;
  conversation: Conversation | null;
  customer: Customer | null;
  subscription: Subscription | null;
  orders: Order[];
  identity: CustomerIdentityState;
  priorCases: { caseId: string; category: string; status: string; summary: string; createdAt: string }[];
};

export default function CaseWorkspace({
  caseId,
  onCaseChange,
}: {
  caseId: string;
  onCaseChange?: () => void;
}) {
  const [payload, setPayload] = useState<CaseDetailPayload | null>(null);
  const [draft, setDraft] = useState("");
  const [draftMode, setDraftMode] = useState<"customer" | "internal">("customer");
  const [draftCitations, setDraftCitations] = useState<string[]>([]);
  const [draftEdited, setDraftEdited] = useState(false);
  const [savedDraft, setSavedDraft] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone?: "ok" | "warn"; undo?: () => void } | null>(
    null
  );
  const [composerError, setComposerError] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    const r = await fetch(`/api/cases/${caseId}`);
    if (!r.ok) return;
    const d: CaseDetailPayload = await r.json();
    setPayload(d);
  }, [caseId]);

  useEffect(() => {
    refresh();
    const i = setInterval(refresh, 1500);
    return () => clearInterval(i);
  }, [refresh]);

  // When the case changes, reset draft to the AI suggestion
  useEffect(() => {
    if (!payload) return;
    setDraft(payload.case.suggestedReply ?? "");
    setSavedDraft(payload.case.suggestedReply ?? "");
    setDraftEdited(false);
    setDraftCitations([]);
    setDraftMode("customer");
    setUnreadCount(0);
  }, [caseId, payload?.case.caseId]);

  // Track if user is scrolled near bottom of transcript to decide auto-scroll
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setAtBottom(distance < 80);
      if (distance < 80) setUnreadCount(0);
    };
    el.addEventListener("scroll", onScroll);
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [payload?.case.caseId]);

  // Combined transcript = case.transcript merged with conversation.messages (dedup by content+ts)
  const transcript: ChatMessage[] = useMemo(() => {
    if (!payload) return [];
    const conv = payload.conversation?.messages ?? [];
    const caseMsgs = payload.case.transcript ?? [];
    // Use conversation as source of truth if it exists; fall back to case transcript.
    if (conv.length > 0) {
      // Append any internal notes from case.transcript that aren't in conv
      const fromCase = caseMsgs.filter(
        (m) => m.role === "system" && m.content.startsWith("INTERNAL NOTE")
      );
      return [...conv, ...fromCase].sort(
        (a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()
      );
    }
    return caseMsgs;
  }, [payload]);

  const lastMsgKey = transcript[transcript.length - 1]?.id ?? "";
  const lastMsgKeyRef = useRef("");

  // Auto-scroll on new message if user is at bottom; otherwise increment unread counter
  useEffect(() => {
    if (!lastMsgKey || lastMsgKey === lastMsgKeyRef.current) return;
    const isFirst = lastMsgKeyRef.current === "";
    lastMsgKeyRef.current = lastMsgKey;
    if (isFirst || atBottom) {
      scrollerRef.current?.scrollTo({
        top: scrollerRef.current.scrollHeight,
        behavior: isFirst ? "auto" : "smooth",
      });
    } else if (transcript[transcript.length - 1].role !== "human_agent") {
      setUnreadCount((n) => n + 1);
    }
  }, [lastMsgKey, atBottom, transcript]);

  if (!payload) {
    return (
      <div className="flex-1 px-8 py-20 trace text-mute">loading case…</div>
    );
  }

  const { case: c, conversation, customer, subscription, orders, identity, priorCases } =
    payload;

  const isLive = conversation?.status === "live" || conversation?.status === "escalated";
  const isResolved = c.status === "resolved";

  const showToast = (msg: string, tone?: "ok" | "warn", undo?: () => void) => {
    setToast({ msg, tone, undo });
    setTimeout(() => setToast(null), undo ? 6000 : 2500);
  };

  const performAction = async (
    action: "send_reply" | "send_and_resolve" | "add_internal_note" | "update_reply" | "resolve" | "mark_product_bug",
    body?: { reply?: string }
  ) => {
    const res = await fetch("/api/cases", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        caseId: c.caseId,
        action,
        payload: { reply: body?.reply ?? draft, senderName: "Taylor from Kettle Support" },
      }),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      showToast(e.error ?? "action failed", "warn");
      return false;
    }
    await refresh();
    onCaseChange?.();
    return true;
  };

  const handleSend = async (alsoResolve = false) => {
    if (draftMode === "internal") {
      if (!draft.trim()) {
        setComposerError("Internal note is empty.");
        return;
      }
      const ok = await performAction("add_internal_note");
      if (ok) {
        setComposerError(null);
        setDraft("");
        setDraftCitations([]);
        setSavedDraft("");
        setDraftEdited(false);
        showToast("internal note added");
      }
      return;
    }
    if (!draft.trim()) {
      setComposerError("Reply is empty — type a message before sending.");
      return;
    }
    setComposerError(null);
    const ok = await performAction(alsoResolve ? "send_and_resolve" : "send_reply");
    if (ok) {
      setDraft("");
      setDraftCitations([]);
      setSavedDraft("");
      setDraftEdited(false);
      showToast(
        alsoResolve ? "reply sent · case resolved" : "reply sent to customer",
        "ok",
        alsoResolve ? () => undoResolve() : undefined
      );
    }
  };

  const undoResolve = async () => {
    await fetch("/api/cases", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ caseId: c.caseId, action: "update_reply", payload: { reply: c.suggestedReply } }),
    });
    // We can't truly undo a sent reply (it's already in transcript), but we can reopen the case.
    // For demo we just toast and refresh.
    showToast("undo isn't supported — the reply was already sent");
    await refresh();
  };

  const handleSaveDraft = async () => {
    const ok = await performAction("update_reply");
    if (ok) {
      setSavedDraft(draft);
      setDraftEdited(false);
      showToast("draft saved");
    }
  };

  const handleResolveOnly = async () => {
    const ok = await performAction("resolve");
    if (ok) showToast("case resolved", "ok");
  };

  const handleMarkBug = async () => {
    const ok = await performAction("mark_product_bug");
    if (ok) showToast("flagged as product bug");
  };

  const insertKbIntoReply = (a: KnowledgeArticle) => {
    // Pull a concise excerpt rather than the full body, so the specialist
    // stays in control of phrasing.
    const excerpt = (a.body.split("\n\n")[0] ?? a.body)
      .replace(/\s+/g, " ")
      .slice(0, 220)
      .trim();
    const insertion =
      (draft.trim() ? "\n\n" : "") +
      `Per our help center on ${a.title.toLowerCase()}:\n${excerpt}`;
    setDraft((d) => d + insertion);
    if (!draftCitations.includes(a.articleId)) {
      setDraftCitations((cs) => [...cs, a.articleId]);
    }
    setDraftEdited(true);
    showToast(`inserted citation ${a.articleId}`);
  };

  const removeCitation = (id: string) => {
    setDraftCitations((cs) => cs.filter((x) => x !== id));
  };

  return (
    <>
      {/* CENTER COLUMN: conversation + composer */}
      <section
        className="flex flex-col bg-paper"
        style={{ borderRight: "1px solid #0a0e14" }}
      >
        <ConversationHeader
          c={c}
          conversation={conversation}
          customerWaitingSeconds={
            isLive && conversation?.lastCustomerMessageAt
              ? Math.floor(
                  (Date.now() - new Date(conversation.lastCustomerMessageAt).getTime()) /
                    1000
                )
              : null
          }
          onResolveOnly={handleResolveOnly}
          onMarkBug={handleMarkBug}
        />

        {/* Transcript */}
        <div className="relative flex-1 overflow-hidden">
          <div
            ref={scrollerRef}
            className="absolute inset-0 overflow-y-auto px-8 py-5 space-y-3"
          >
            {transcript.length === 0 && (
              <div className="trace text-mute">no messages yet</div>
            )}
            {renderTranscript(transcript, c.customerName)}
            {isLive && transcript.length > 0 && (
              <div className="trace text-mute pt-2">
                live · last activity {timeAgo(conversation?.updatedAt ?? c.updatedAt)}
              </div>
            )}
          </div>
          {!atBottom && unreadCount > 0 && (
            <button
              onClick={() => {
                scrollerRef.current?.scrollTo({
                  top: scrollerRef.current.scrollHeight,
                  behavior: "smooth",
                });
                setUnreadCount(0);
              }}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 hairline bg-ink text-paper px-3 py-1.5 tag shadow-hard"
            >
              {unreadCount} new ↓
            </button>
          )}
        </div>

        {/* Composer */}
        <Composer
          draft={draft}
          setDraft={(v) => {
            setDraft(v);
            setDraftEdited(v !== savedDraft);
            if (composerError) setComposerError(null);
          }}
          draftMode={draftMode}
          setDraftMode={setDraftMode}
          draftCitations={draftCitations}
          removeCitation={removeCitation}
          isResolved={isResolved}
          composerError={composerError}
          draftEdited={draftEdited}
          aiAuthored={!!c.suggestedReply && savedDraft === c.suggestedReply && !draftEdited}
          onSend={() => handleSend(false)}
          onSendAndResolve={() => handleSend(true)}
          onSaveDraft={handleSaveDraft}
        />
      </section>

      {/* RIGHT COLUMN: customer context + facts + KB search */}
      <aside className="bg-card overflow-y-auto" style={{ maxHeight: "calc(100vh - 49px)" }}>
        <CustomerSnapshot
          identity={identity}
          customerName={c.customerName}
          customer={customer}
          subscription={subscription}
          orders={orders}
          priorCases={priorCases}
          onSearch={() => {
            /* mock — would search CRM in production */
            showToast("customer search isn't wired in this demo");
          }}
        />
        <CollapsibleSection title="Case facts" defaultOpen>
          <CaseFacts c={c} />
        </CollapsibleSection>
        <CollapsibleSection title="Juno handoff" defaultOpen>
          <JunoHandoff c={c} />
        </CollapsibleSection>
        <CollapsibleSection title="Juno activity" defaultOpen={false}>
          <JunoActivity c={c} />
        </CollapsibleSection>
        <KnowledgeSearchPanel
          caseId={c.caseId}
          initialQuery={buildSuggestedKbQuery(c)}
          onInsert={insertKbIntoReply}
          onCreateGap={async (query) => {
            const ok = await performAction("add_internal_note", {
              reply: `KNOWLEDGE GAP: No approved article found for "${query}". Flagged for KB owner review.`,
            });
            if (ok) showToast("knowledge gap noted in case");
          }}
        />
      </aside>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 hairline bg-ink text-paper px-4 py-2 tag shadow-hard z-50 flex items-center gap-3">
          <span>{toast.msg}</span>
          {toast.undo && (
            <button
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="tag text-paper opacity-70 hover:opacity-100 underline"
            >
              undo
            </button>
          )}
        </div>
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Conversation header
// ─────────────────────────────────────────────────────────────────────────
function ConversationHeader({
  c,
  conversation,
  customerWaitingSeconds,
  onResolveOnly,
  onMarkBug,
}: {
  c: SupportCase;
  conversation: Conversation | null;
  customerWaitingSeconds: number | null;
  onResolveOnly: () => void;
  onMarkBug: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const statusLabel =
    c.status === "resolved"
      ? "RESOLVED"
      : c.status === "escalated" || conversation?.status === "escalated"
      ? "ESCALATED"
      : c.status === "in_progress"
      ? "IN PROGRESS"
      : "OPEN";
  const isLive = conversation?.status === "live" || conversation?.status === "escalated";

  return (
    <div className="rule-b px-8 py-3 bg-paper flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-[20px] leading-tight font-medium">{c.customerName}</h1>
          <span className="tag text-mute">·</span>
          <span className="tag">{statusLabel}</span>
          <span className="tag text-mute">·</span>
          <span className="tag text-mute">web chat</span>
          {isLive && (
            <>
              <span className="tag text-mute">·</span>
              <span className="tag bg-ok/20 text-ok flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-ok rounded-full pulse-dot" />
                live
              </span>
            </>
          )}
          {c.tags?.includes("product_bug") && (
            <span className="tag bg-blueprint text-paper px-1.5 py-0.5">product bug</span>
          )}
        </div>
        <div className="flex items-center gap-3 trace text-mute">
          <span>{c.caseId}</span>
          <span>·</span>
          <span>Assigned to Taylor</span>
          {customerWaitingSeconds !== null && customerWaitingSeconds > 30 && isLive && (
            <>
              <span>·</span>
              <span className={customerWaitingSeconds > 180 ? "text-signal" : "text-amber"}>
                customer waiting {Math.floor(customerWaitingSeconds / 60)}m
                {customerWaitingSeconds % 60 > 0 ? ` ${customerWaitingSeconds % 60}s` : ""}
              </span>
            </>
          )}
        </div>
      </div>
      <div className="relative">
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="tag text-mute hover:text-ink hairline bg-paper px-2 py-1"
        >
          actions ⋯
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-full mt-1 hairline bg-paper shadow-hard z-20 min-w-[180px]"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <MenuItem onClick={() => { setMenuOpen(false); onResolveOnly(); }}>
              Close case
            </MenuItem>
            <MenuItem onClick={() => { setMenuOpen(false); onMarkBug(); }}>
              Mark as bug
            </MenuItem>
            <MenuItem disabled>Reassign…</MenuItem>
            <MenuItem disabled>Change priority…</MenuItem>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full text-left px-3 py-2 text-[13px] hover:bg-card disabled:opacity-40 disabled:cursor-not-allowed block"
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Transcript renderer (handles divider for human joining, internal notes, system events)
// ─────────────────────────────────────────────────────────────────────────
function renderTranscript(transcript: ChatMessage[], customerName: string) {
  const rows: React.ReactNode[] = [];
  let seenHumanAgent = false;

  for (let i = 0; i < transcript.length; i++) {
    const m = transcript[i];
    const isInternal =
      m.role === "system" && m.content.startsWith("INTERNAL NOTE");

    if (m.role === "human_agent" && !seenHumanAgent) {
      seenHumanAgent = true;
      rows.push(
        <div key={`div-${m.id}`} className="flex items-center gap-2 py-1">
          <div className="flex-1 h-px bg-ink/20" />
          <div className="trace text-mute px-2">
            {m.senderName ?? "A specialist"} joined the conversation · {timeHHMM(m.ts)}
          </div>
          <div className="flex-1 h-px bg-ink/20" />
        </div>
      );
    }

    if (isInternal) {
      rows.push(
        <div key={m.id} className="hairline bg-amber/10 px-3 py-2">
          <div className="tag text-amber mb-1">
            internal note · {m.senderName ?? "support"} · {timeHHMM(m.ts)}
          </div>
          <p className="text-[14px] leading-relaxed">
            {m.content.replace(/^INTERNAL NOTE\s*[—-]\s*/, "")}
          </p>
        </div>
      );
      continue;
    }

    if (m.role === "customer") {
      rows.push(
        <div key={m.id} className="max-w-[80%]">
          <div className="tag text-mute mb-1">
            {customerName.split(" ")[0].toLowerCase()} · {timeHHMM(m.ts)}
          </div>
          <div className="hairline bg-paper px-3 py-2 text-[14px] leading-relaxed">
            {m.content}
          </div>
        </div>
      );
    } else if (m.role === "assistant") {
      rows.push(
        <div key={m.id} className="max-w-[80%]">
          <div className="tag text-mute mb-1">juno · {timeHHMM(m.ts)}</div>
          <div className="text-[14px] leading-relaxed">{m.content}</div>
        </div>
      );
    } else if (m.role === "human_agent") {
      rows.push(
        <div key={m.id} className="max-w-[80%] ml-auto">
          <div className="tag text-mute mb-1 text-right">
            {(m.senderName ?? "support").toLowerCase()} · {timeHHMM(m.ts)}
          </div>
          <div className="hairline bg-card px-3 py-2 text-[14px] leading-relaxed">
            {m.content}
          </div>
        </div>
      );
    } else {
      rows.push(
        <div key={m.id} className="trace text-mute py-1">
          {m.content} · {timeHHMM(m.ts)}
        </div>
      );
    }
  }
  return rows;
}

// ─────────────────────────────────────────────────────────────────────────
// Composer
// ─────────────────────────────────────────────────────────────────────────
function Composer({
  draft,
  setDraft,
  draftMode,
  setDraftMode,
  draftCitations,
  removeCitation,
  isResolved,
  composerError,
  draftEdited,
  aiAuthored,
  onSend,
  onSendAndResolve,
  onSaveDraft,
}: {
  draft: string;
  setDraft: (v: string) => void;
  draftMode: "customer" | "internal";
  setDraftMode: (m: "customer" | "internal") => void;
  draftCitations: string[];
  removeCitation: (id: string) => void;
  isResolved: boolean;
  composerError: string | null;
  draftEdited: boolean;
  aiAuthored: boolean;
  onSend: () => void;
  onSendAndResolve: () => void;
  onSaveDraft: () => void;
}) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="rule-t bg-paper" style={{ borderTop: "1px solid #0a0e14" }}>
      {/* Mode toggle + state */}
      <div className="flex items-center justify-between px-8 pt-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setDraftMode("customer")}
            className={`tag px-3 py-1.5 ${
              draftMode === "customer" ? "bg-ink text-paper" : "text-mute hover:text-ink"
            }`}
          >
            reply to customer
          </button>
          <button
            onClick={() => setDraftMode("internal")}
            className={`tag px-3 py-1.5 ${
              draftMode === "internal" ? "bg-amber text-paper" : "text-mute hover:text-ink"
            }`}
          >
            internal note
          </button>
        </div>
        <div className="flex items-center gap-3 trace">
          {aiAuthored && !draftEdited && (
            <span className="text-blueprint">juno drafted this reply</span>
          )}
          {draftEdited && <span className="text-amber">edited · unsaved</span>}
          {!draftEdited && !aiAuthored && draft.length > 0 && (
            <span className="text-mute">edited by taylor</span>
          )}
        </div>
      </div>

      {/* Citation chips */}
      {draftCitations.length > 0 && draftMode === "customer" && (
        <div className="flex items-center gap-2 px-8 pt-2 flex-wrap">
          <span className="tag text-mute">cites</span>
          {draftCitations.map((id) => (
            <span
              key={id}
              className="hairline bg-card px-2 py-0.5 trace flex items-center gap-1"
            >
              {id}
              <button
                onClick={() => removeCitation(id)}
                className="text-mute hover:text-signal"
                aria-label={`remove ${id}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="px-8 pt-2 pb-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          rows={6}
          disabled={isResolved}
          placeholder={
            draftMode === "internal"
              ? "Write a private note for the support team…"
              : "Write a reply to send in the customer's Juno chat…"
          }
          className={`w-full hairline px-3 py-3 text-[14px] leading-relaxed focus:outline-none resize-none ${
            draftMode === "internal" ? "bg-amber/10" : "bg-paper"
          } ${isResolved ? "opacity-50" : ""}`}
        />
        <div className="flex items-center justify-between mt-1">
          <div className="trace text-mute">
            {draftMode === "customer"
              ? "Reply will appear in the customer's Juno chat"
              : "Internal note — not visible to the customer"}
            {composerError && (
              <span className="text-signal ml-2">· {composerError}</span>
            )}
          </div>
          <div className="trace text-mute">
            {draft.length} chars · ⌘↵ to send
          </div>
        </div>
      </div>

      <div className="rule-t px-8 py-3 flex items-center justify-between gap-2" style={{ borderTop: "1px solid #0a0e14" }}>
        <div className="flex items-center gap-2">
          {draftMode === "customer" ? (
            <>
              <button
                onClick={onSend}
                disabled={isResolved || !draft.trim()}
                className="hairline bg-ink text-paper px-4 py-2.5 tag shadow-hard hover:bg-blueprint transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                send reply →
              </button>
              <button
                onClick={onSendAndResolve}
                disabled={isResolved || !draft.trim()}
                className="hairline bg-ok text-paper px-4 py-2.5 tag shadow-hard hover:bg-blueprint transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                send & resolve
              </button>
            </>
          ) : (
            <button
              onClick={onSend}
              disabled={isResolved || !draft.trim()}
              className="hairline bg-amber text-paper px-4 py-2.5 tag shadow-hard hover:bg-blueprint transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              add internal note
            </button>
          )}
        </div>
        <button
          onClick={onSaveDraft}
          disabled={isResolved || !draftEdited}
          className="tag text-mute hover:text-ink hairline bg-paper px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          save draft
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Right-rail: Customer snapshot
// ─────────────────────────────────────────────────────────────────────────
function CustomerSnapshot({
  identity,
  customerName,
  customer,
  subscription,
  orders,
  priorCases,
  onSearch,
}: {
  identity: CustomerIdentityState;
  customerName: string;
  customer: Customer | null;
  subscription: Subscription | null;
  orders: Order[];
  priorCases: { caseId: string; status: string; summary: string; createdAt: string }[];
  onSearch: () => void;
}) {
  const recentOrder = orders[0];

  return (
    <section className="px-5 py-5 rule-b" style={{ borderBottom: "1px solid #0a0e14" }}>
      <div className="flex items-center justify-between mb-3">
        <div className="tag text-mute">customer</div>
        <IdentityPill state={identity} />
      </div>

      <div className="display text-2xl leading-tight">{customer?.name ?? customerName}</div>
      {identity === "authenticated" && customer && (
        <>
          <div className="trace text-mute mt-1">{customer.email}</div>
          <div className="trace text-mute">
            customer since {formatDate(customer.joinedAt)}
          </div>
          {customer.tier && (
            <div className="trace text-mute">
              {customer.tier} · {customer.totalOrders} orders
            </div>
          )}
        </>
      )}
      {identity === "guest" && (
        <div className="mt-2 hairline bg-paper px-3 py-2 space-y-1">
          <div className="trace text-mute">no account match yet</div>
          <button
            onClick={onSearch}
            className="tag text-blueprint hover:text-ink"
          >
            search by email or order →
          </button>
        </div>
      )}
      {identity === "match_pending" && (
        <div className="mt-2 hairline bg-paper px-3 py-2 space-y-1">
          <div className="trace text-mute">match pending · review profile</div>
          <button
            onClick={onSearch}
            className="tag text-blueprint hover:text-ink"
          >
            confirm customer →
          </button>
        </div>
      )}

      {subscription && identity === "authenticated" && (
        <div className="mt-4 space-y-1">
          <div className="tag text-mute">subscription</div>
          <div className="text-[14px]">{subscription.planName}</div>
          <div className="trace text-mute">
            {subscription.roastLevel ?? "—"} roast · {subscription.format === "ground" ? (subscription.grindSize ?? "ground") : "whole bean"}
          </div>
          <div className="trace text-mute">
            {subscription.bagSizeOz ?? "—"} oz · every{" "}
            {subscription.cadence === "weekly"
              ? "week"
              : subscription.cadence === "biweekly"
              ? "two weeks"
              : "month"}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <SubStatusPill status={subscription.status} />
            {subscription.pendingActivation && (
              <span className="tag text-amber">activation pending</span>
            )}
          </div>
          {subscription.nextRoastAt && (
            <div className="rule pt-2 mt-2 grid grid-cols-2 gap-2 trace">
              <div>
                <div className="text-mute">next roast</div>
                <div className="text-ink text-[13px]">{shortDate(subscription.nextRoastAt)}</div>
              </div>
              {subscription.nextShipmentAt && (
                <div>
                  <div className="text-mute">next ship</div>
                  <div className="text-ink text-[13px]">
                    {shortDate(subscription.nextShipmentAt)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {recentOrder && identity === "authenticated" && (
        <div className="mt-4">
          <div className="tag text-mute">recent order</div>
          <div className="text-[14px] mt-0.5">{recentOrder.orderId}</div>
          <div className="trace text-mute">
            {recentOrder.status} ·{" "}
            {recentOrder.deliveredDate
              ? `delivered ${shortDate(recentOrder.deliveredDate)}`
              : recentOrder.shipDate
              ? `shipped ${shortDate(recentOrder.shipDate)}`
              : shortDate(recentOrder.placedAt)}
          </div>
        </div>
      )}

      {priorCases.length > 0 && (
        <div className="mt-4">
          <div className="tag text-mute">prior cases · {priorCases.length}</div>
          <ul className="trace text-mute mt-1 space-y-0.5">
            {priorCases.slice(0, 2).map((p) => (
              <li key={p.caseId}>
                {p.caseId} · {p.status}
              </li>
            ))}
            {priorCases.length > 2 && <li>+ {priorCases.length - 2} more</li>}
          </ul>
        </div>
      )}
    </section>
  );
}

function IdentityPill({ state }: { state: CustomerIdentityState }) {
  const map: Record<CustomerIdentityState, { bg: string; text: string; label: string }> = {
    authenticated: { bg: "bg-ok/20", text: "text-ok", label: "signed in" },
    guest: { bg: "bg-card", text: "text-mute", label: "guest" },
    match_pending: { bg: "bg-amber/20", text: "text-amber", label: "match pending" },
  };
  const s = map[state];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{s.label}</span>;
}

function SubStatusPill({ status }: { status: Subscription["status"] }) {
  const map: Record<Subscription["status"], { bg: string; text: string }> = {
    active: { bg: "bg-ok/20", text: "text-ok" },
    trial: { bg: "bg-blueprint/20", text: "text-blueprint" },
    paused: { bg: "bg-amber/20", text: "text-amber" },
    canceled: { bg: "bg-card", text: "text-mute" },
    past_due: { bg: "bg-signal", text: "text-paper" },
  };
  const s = map[status];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{status}</span>;
}

// ─────────────────────────────────────────────────────────────────────────
// Collapsible section
// ─────────────────────────────────────────────────────────────────────────
function CollapsibleSection({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <section className="rule-b" style={{ borderBottom: "1px solid #0a0e14" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-3 flex items-center justify-between hover:bg-paper/50 transition-colors"
      >
        <span className="tag text-mute">{title}</span>
        <span className="trace text-mute">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="px-5 pb-4 space-y-2">{children}</div>}
    </section>
  );
}

function CaseFacts({ c }: { c: SupportCase }) {
  return (
    <dl className="grid grid-cols-2 gap-y-1.5 text-[13px]">
      <dt className="trace text-mute">category</dt>
      <dd className="capitalize">{CATEGORY_LABEL[c.category] ?? c.category}</dd>
      <dt className="trace text-mute">priority</dt>
      <dd className="capitalize">{c.priority}</dd>
      <dt className="trace text-mute">urgency</dt>
      <dd className="capitalize">{c.urgency}</dd>
      <dt className="trace text-mute">status</dt>
      <dd className="capitalize">{c.status.replace("_", " ")}</dd>
      <dt className="trace text-mute">created</dt>
      <dd>{timeAgo(c.createdAt)}</dd>
      <dt className="trace text-mute">assigned</dt>
      <dd>Taylor</dd>
    </dl>
  );
}

function JunoHandoff({ c }: { c: SupportCase }) {
  return (
    <div className="space-y-3">
      <div>
        <div className="trace text-mute mb-1">summary</div>
        <p className="text-[13px] leading-relaxed">{c.aiHandoffSummary || c.summary}</p>
      </div>
      <div>
        <div className="trace text-mute mb-1">why juno escalated</div>
        <p className="text-[13px] leading-relaxed">{c.escalationReason}</p>
      </div>
      {c.recommendedActions.length > 0 && (
        <div>
          <div className="trace text-mute mb-1">next steps</div>
          <ol className="space-y-1 text-[13px]">
            {c.recommendedActions.map((a, i) => (
              <li key={i} className="grid grid-cols-[18px_1fr] gap-2">
                <span className="trace text-mute">{i + 1}.</span>
                <span>{a}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function JunoActivity({ c }: { c: SupportCase }) {
  const [showDetail, setShowDetail] = useState(false);
  if (c.activity.length === 0) {
    return <p className="trace text-mute">no activity recorded</p>;
  }
  return (
    <div className="space-y-1">
      {c.activity.map((a) => (
        <div key={a.id} className="trace flex items-baseline gap-2">
          <span className="text-mute">{timeHHMM(a.ts)}</span>
          <span>→</span>
          <span>{showDetail ? a.staffLabel : a.customerLabel}</span>
          <span className={a.ok ? "text-ok ml-auto" : "text-signal ml-auto"}>
            {a.ok ? "✓" : "!"}
          </span>
        </div>
      ))}
      <button
        onClick={() => setShowDetail((s) => !s)}
        className="tag text-blueprint hover:text-ink mt-2"
      >
        {showDetail ? "hide detail" : "view detail"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Knowledge search
// ─────────────────────────────────────────────────────────────────────────
function KnowledgeSearchPanel({
  caseId,
  initialQuery,
  onInsert,
  onCreateGap,
}: {
  caseId: string;
  initialQuery: string;
  onInsert: (a: KnowledgeArticle) => void;
  onCreateGap: (query: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<KnowledgeArticle[]>([]);
  const [preview, setPreview] = useState<KnowledgeArticle | null>(null);
  const deferredQuery = useDeferredValue(query);

  // Reset query when case changes
  useEffect(() => {
    setQuery(initialQuery);
    setFilter("all");
    setPreview(null);
  }, [caseId, initialQuery]);

  // Search live as the user types (debounced via useDeferredValue)
  useEffect(() => {
    let cancelled = false;
    const search = async () => {
      const url = new URL("/api/knowledge/search", window.location.origin);
      url.searchParams.set("q", deferredQuery);
      if (filter !== "all") url.searchParams.set("category", filter);
      try {
        const r = await fetch(url.toString());
        if (!r.ok) return;
        const d = await r.json();
        if (!cancelled) setResults(d.results ?? []);
      } catch {}
    };
    if (deferredQuery.trim().length > 1) search();
    else setResults([]);
    return () => {
      cancelled = true;
    };
  }, [deferredQuery, filter]);

  return (
    <section className="px-5 py-5">
      <div className="tag text-mute mb-2">search approved knowledge</div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search policy, coffee guidance, delivery, billing…"
        className="w-full hairline bg-paper px-3 py-2 text-[13px] focus:outline-none focus:border-blueprint"
      />
      <div className="flex items-center gap-1 mt-2 flex-wrap">
        {KB_CATEGORY_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`tag px-2 py-1 ${
              filter === f.id ? "bg-ink text-paper" : "text-mute hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        {results.length === 0 && deferredQuery.trim().length > 1 && (
          <div className="hairline bg-paper px-3 py-3 space-y-2">
            <p className="text-[13px]">No approved knowledge found for this question.</p>
            <button
              onClick={() => onCreateGap(deferredQuery)}
              className="tag text-blueprint hover:text-ink"
            >
              create knowledge gap →
            </button>
          </div>
        )}
        {results.slice(0, 3).map((a) => (
          <article key={a.articleId} className="hairline bg-paper px-3 py-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="trace text-mute">{a.articleId}</span>
              <span className="tag text-ok">approved</span>
            </div>
            <div className="text-[13px] font-medium leading-tight">{a.title}</div>
            <div className="trace text-mute">
              {CATEGORY_LABEL[a.category] ?? a.category} · reviewed{" "}
              {shortDate(a.lastReviewed)}
            </div>
            <p className="text-[12px] leading-relaxed text-mute line-clamp-2">
              {(a.body.split("\n\n")[0] ?? a.body).slice(0, 140)}…
            </p>
            <div className="flex items-center gap-1 pt-1">
              <button
                onClick={() => setPreview(a)}
                className="tag text-mute hover:text-ink"
              >
                preview
              </button>
              <button
                onClick={() => onInsert(a)}
                className="tag bg-ink text-paper px-2 py-1 hover:bg-blueprint"
              >
                insert →
              </button>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `${window.location.origin}/admin#${a.articleId}`
                  );
                }}
                className="tag text-mute hover:text-ink"
              >
                copy link
              </button>
            </div>
          </article>
        ))}
      </div>

      {preview && (
        <div
          className="fixed inset-0 bg-ink/40 z-40 flex items-center justify-center px-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="hairline bg-paper max-w-[600px] w-full max-h-[80vh] overflow-y-auto p-6 shadow-hard"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="trace text-mute">{preview.articleId} · approved</span>
              <button
                onClick={() => setPreview(null)}
                className="tag text-mute hover:text-ink"
              >
                close ×
              </button>
            </div>
            <h3 className="display text-3xl leading-tight mb-2">{preview.title}</h3>
            <div className="trace text-mute mb-4">
              {CATEGORY_LABEL[preview.category] ?? preview.category} · reviewed{" "}
              {shortDate(preview.lastReviewed)}
            </div>
            <div className="text-[14px] leading-relaxed whitespace-pre-wrap">
              {preview.body}
            </div>
            <div className="rule mt-4 pt-3">
              <button
                onClick={() => {
                  onInsert(preview);
                  setPreview(null);
                }}
                className="hairline bg-ink text-paper px-4 py-2 tag hover:bg-blueprint"
              >
                insert into reply →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
