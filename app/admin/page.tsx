"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import type { SupportCase, Conversation, KnowledgeArticle } from "@/lib/types";
import AgentsView from "@/components/AgentsView";
import CaseWorkspace from "@/components/CaseWorkspace";

type Tab = "cases" | "live" | "knowledge" | "agents";
type CaseFilter = "open" | "all" | "resolved";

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

function timeAgo(iso: string): string {
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function timeHHMMSS(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("cases");

  return (
    <main className="min-h-screen">
      <header className="rule-b bg-paper sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-baseline gap-4">
            <Link href="/" className="display-i text-2xl">
              kettle<span className="not-italic">.</span>
            </Link>
            <span className="tag text-mute">support ops · demo</span>
          </div>
          <nav className="flex items-center gap-1">
            {(["cases", "live", "knowledge", "agents"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`tag px-3 py-1.5 ${
                  tab === t ? "bg-ink text-paper" : "text-mute hover:text-ink"
                }`}
              >
                {t}
              </button>
            ))}
          </nav>
          <span className="tag text-mute">signed in as · taylor @ kettle</span>
        </div>
      </header>

      {tab === "cases" && <CasesView />}
      {tab === "live" && <LiveView />}
      {tab === "knowledge" && <KnowledgeView />}
      {tab === "agents" && <AgentsView />}
    </main>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// CASES VIEW — three-column workspace: queue / conversation+composer / context
// ─────────────────────────────────────────────────────────────────────────

function CasesView() {
  const [cases, setCases] = useState<SupportCase[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CaseFilter>("open");

  const refresh = useCallback(async () => {
    const res = await fetch("/api/cases");
    const data = await res.json();
    setCases(data.cases ?? []);
  }, []);

  useEffect(() => {
    refresh();
    const i = setInterval(refresh, 3000);
    return () => clearInterval(i);
  }, [refresh]);

  const filtered = useMemo(() => {
    if (filter === "all") return cases;
    if (filter === "resolved") return cases.filter((c) => c.status === "resolved");
    return cases.filter((c) => c.status !== "resolved");
  }, [cases, filter]);

  const selectedCaseId = useMemo(() => {
    if (selectedId && filtered.some((c) => c.caseId === selectedId)) return selectedId;
    return filtered[0]?.caseId ?? null;
  }, [filtered, selectedId]);

  return (
    <div
      className="grid mx-auto"
      style={{
        gridTemplateColumns: "300px minmax(560px, 1fr) 360px",
        maxWidth: "1600px",
        minHeight: "calc(100vh - 49px)",
      }}
    >
      {/* LEFT: queue */}
      <section style={{ borderRight: "1px solid #0a0e14" }} className="bg-paper flex flex-col">
        <div className="px-5 py-4 rule-b sticky top-[49px] bg-paper z-[5]">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="display text-2xl">Queue</h2>
            <span className="tag text-mute">{filtered.length}</span>
          </div>
          <div className="flex items-center gap-1">
            {(["open", "all", "resolved"] as CaseFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`tag px-2 py-1 ${
                  filter === f ? "bg-ink text-paper" : "text-mute hover:text-ink"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-ink flex-1 overflow-y-auto">
          {filtered.length === 0 && (
            <div className="px-5 py-8 trace text-mute">queue empty</div>
          )}
          {filtered.map((c) => (
            <QueueCard
              key={c.caseId}
              c={c}
              selected={selectedCaseId === c.caseId}
              onClick={() => setSelectedId(c.caseId)}
            />
          ))}
        </div>
      </section>

      {/* CENTER + RIGHT: workspace */}
      {selectedCaseId ? (
        <CaseWorkspace caseId={selectedCaseId} onCaseChange={refresh} />
      ) : (
        <>
          <section className="px-8 py-20 trace text-mute" style={{ borderRight: "1px solid #0a0e14" }}>
            select a case to begin
          </section>
          <aside className="bg-card px-5 py-20 trace text-mute">no case selected</aside>
        </>
      )}
    </div>
  );
}

const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 5 * 60_000;
const isRecentlyActive = (iso?: string) =>
  iso ? Date.now() - new Date(iso).getTime() < 2 * 60_000 : false;

function QueueCard({
  c,
  selected,
  onClick,
}: {
  c: SupportCase;
  selected: boolean;
  onClick: () => void;
}) {
  const isLive = isRecentlyActive(c.updatedAt) && c.status !== "resolved";
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-5 py-4 hover:bg-card transition-colors block ${
        selected ? "bg-card" : "bg-paper"
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="trace text-mute">{c.caseId}</span>
        <div className="flex items-center gap-1.5">
          {isNew(c.createdAt) && (
            <span className="tag bg-signal text-paper px-1.5 py-0.5">new</span>
          )}
          {isLive && (
            <span className="tag bg-ok/20 text-ok px-1.5 py-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-ok rounded-full pulse-dot" />
              live
            </span>
          )}
        </div>
      </div>
      <div className="text-[14px] leading-tight mb-1">{c.customerName}</div>
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <PriorityBadge priority={c.priority} />
        <span className="tag text-mute">{CATEGORY_LABEL[c.category] ?? c.category}</span>
      </div>
      <div className="trace text-mute">
        {timeAgo(c.createdAt)} ago · {c.source === "live" ? "signed in" : "guest"}
      </div>
    </button>
  );
}

function PriorityBadge({ priority }: { priority: SupportCase["priority"] }) {
  const map = {
    high: { bg: "bg-signal", text: "text-paper" },
    medium: { bg: "bg-amber/20", text: "text-amber" },
    low: { bg: "bg-card", text: "text-mute" },
  };
  const s = map[priority];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{priority}</span>;
}

// ─────────────────────────────────────────────────────────────────────────
// LIVE CONVERSATIONS VIEW — admin sees ongoing chats and can reply
// ─────────────────────────────────────────────────────────────────────────

function LiveView() {
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/conversations");
    const d = await r.json();
    setConvs(d.conversations ?? []);
  }, []);

  useEffect(() => {
    refresh();
    const i = setInterval(refresh, 2500);
    return () => clearInterval(i);
  }, [refresh]);

  const selected = useMemo(
    () => convs.find((c) => c.conversationId === selectedId) ?? convs[0] ?? null,
    [convs, selectedId]
  );

  const send = async () => {
    if (!selected || !reply.trim()) return;
    const r = await fetch("/api/conversations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conversationId: selected.conversationId,
        content: reply,
        senderName: "Maya from Kettle Support",
      }),
    });
    if (r.ok) {
      setReply("");
      await refresh();
      setToast("reply sent — visible in customer chat");
      setTimeout(() => setToast(null), 2500);
    }
  };

  const askWrapup = async () => {
    if (!selected) return;
    const r = await fetch("/api/conversations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conversationId: selected.conversationId,
        action: "request_wrapup",
        senderName: "Maya from Kettle Support",
      }),
    });
    if (r.ok) {
      await refresh();
      setToast("wrap-up question sent · 3-min timer started");
      setTimeout(() => setToast(null), 2500);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto grid grid-cols-12 min-h-[calc(100vh-49px)]">
      {/* Queue */}
      <section className="col-span-3" style={{ borderRight: "1px solid #0a0e14" }}>
        <div className="px-5 py-4 rule-b sticky top-[49px] bg-paper z-[5]">
          <div className="flex items-baseline justify-between">
            <h2 className="display text-2xl">Live</h2>
            <span className="tag text-mute">{convs.length}</span>
          </div>
          <p className="text-xs text-mute mt-1">In-progress chat threads, mirrored from the customer widget.</p>
        </div>
        <div className="divide-y divide-ink">
          {convs.length === 0 && (
            <div className="px-5 py-8 trace text-mute">no live conversations</div>
          )}
          {convs.map((c) => {
            const isSelected = selected?.conversationId === c.conversationId;
            const lastMsg = c.messages[c.messages.length - 1];
            return (
              <button
                key={c.conversationId}
                onClick={() => setSelectedId(c.conversationId)}
                className={`w-full text-left px-5 py-4 hover:bg-card transition-colors ${
                  isSelected ? "bg-card" : "bg-paper"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="trace text-mute">{c.conversationId.slice(0, 12)}</span>
                  <StatusBadge status={c.status} />
                </div>
                <div className="text-[15px] leading-tight mb-1">{c.customerName}</div>
                {lastMsg && (
                  <div className="text-xs text-mute line-clamp-2 mb-1">
                    {lastMsg.role === "customer"
                      ? `${c.customerName.split(" ")[0]}: `
                      : lastMsg.role === "assistant"
                      ? "juno: "
                      : `${lastMsg.senderName ?? "support"}: `}
                    {lastMsg.content}
                  </div>
                )}
                <div className="trace text-mute">{timeAgo(c.updatedAt)}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Conversation viewer */}
      <section className="col-span-6" style={{ borderRight: "1px solid #0a0e14" }}>
        {!selected ? (
          <div className="px-8 py-20 trace text-mute">select a conversation</div>
        ) : (
          <div className="px-8 py-6 space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="trace text-mute">{selected.conversationId}</span>
                <span className="tag text-mute">·</span>
                <StatusBadge status={selected.status} />
                {selected.caseId && (
                  <span className="tag text-mute">→ {selected.caseId}</span>
                )}
              </div>
              <h1 className="display text-4xl leading-tight">{selected.customerName}</h1>
            </div>

            {selected.activity.length > 0 && (
              <div>
                <div className="tag text-mute mb-3">juno's activity</div>
                <div className="hairline bg-paper px-4 py-3 space-y-1">
                  {selected.activity.map((a) => (
                    <div key={a.id} className="trace flex items-baseline gap-3">
                      <span className="text-mute">{timeHHMMSS(a.ts)}</span>
                      <span>→</span>
                      <span>{a.staffLabel}</span>
                      <span className={a.ok ? "text-ok ml-auto" : "text-signal ml-auto"}>
                        {a.ok ? "✓" : "!"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="tag text-mute mb-3">conversation</div>
              <div className="hairline bg-paper">
                {selected.messages.map((m, i) => {
                  const tone =
                    m.role === "human_agent"
                      ? "bg-card"
                      : m.role === "assistant"
                      ? "bg-paper"
                      : "bg-paper";
                  return (
                    <div
                      key={m.id}
                      className={`px-4 py-3 ${tone} ${
                        i < selected.messages.length - 1 ? "rule-b" : ""
                      }`}
                    >
                      <div className="tag text-mute mb-1">
                        {m.role === "customer"
                          ? selected.customerName.toLowerCase()
                          : m.role === "assistant"
                          ? "juno"
                          : (m.senderName ?? "support").toLowerCase()}{" "}
                        · {timeHHMMSS(m.ts)}
                      </div>
                      <p className="text-[15px] leading-relaxed">{m.content}</p>
                    </div>
                  );
                })}
                {selected.messages.length === 0 && (
                  <div className="px-4 py-6 trace text-mute">no messages yet</div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Reply composer */}
      <section className="col-span-3 bg-card">
        {!selected ? (
          <div className="px-5 py-20 trace text-mute">no conversation selected</div>
        ) : (
          <div className="px-5 py-6 space-y-4">
            <div>
              <div className="tag text-mute mb-2">join as human</div>
              <p className="display text-2xl leading-tight">
                Reply as <span className="display-i">Maya</span>.
              </p>
              <p className="text-xs text-mute mt-2">
                Your reply appears in the customer's Juno chat with a "Maya joined the conversation"
                banner.
              </p>
            </div>

            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={8}
              placeholder="Type your reply…"
              className="w-full hairline bg-paper px-3 py-3 text-[14px] leading-relaxed focus:outline-none focus:border-blueprint resize-none"
              disabled={selected.status === "resolved"}
            />

            <button
              onClick={send}
              disabled={!reply.trim() || selected.status === "resolved"}
              className="w-full hairline bg-ink text-paper px-4 py-3 tag hover:bg-blueprint transition-colors shadow-hard disabled:opacity-40 disabled:cursor-not-allowed"
            >
              send to customer →
            </button>

            {/* One-click wrap-up — Maya keeps control of the moment */}
            <button
              onClick={askWrapup}
              disabled={
                selected.status === "resolved" ||
                selected.awaitingConfirmation ||
                !selected.messages.some((m) => m.role === "human_agent")
              }
              className="w-full hairline bg-paper px-4 py-2 tag hover:bg-card transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={
                selected.awaitingConfirmation
                  ? "Already asked — waiting on customer"
                  : "Send 'Is there anything else I can help you with?' and start the 3-min timer"
              }
            >
              {selected.awaitingConfirmation
                ? "wrap-up sent · awaiting customer"
                : "ask: anything else? →"}
            </button>

            <div className="rule pt-4">
              <div className="tag text-mute mb-2">thread</div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-mute">id</span>
                  <span className="trace">{selected.conversationId.slice(0, 14)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mute">status</span>
                  <span className="capitalize">{selected.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mute">messages</span>
                  <span>{selected.messages.length}</span>
                </div>
                {selected.resolvedBy && (
                  <div className="flex justify-between">
                    <span className="text-mute">closed by</span>
                    <span>{selected.resolvedBy}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 hairline bg-ink text-paper px-4 py-2 tag shadow-hard z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: Conversation["status"] }) {
  const map: Record<Conversation["status"], { bg: string; text: string }> = {
    live: { bg: "bg-ok/20", text: "text-ok" },
    escalated: { bg: "bg-signal", text: "text-paper" },
    resolved: { bg: "bg-card", text: "text-mute" },
  };
  const s = map[status];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{status}</span>;
}

// ─────────────────────────────────────────────────────────────────────────
// KNOWLEDGE VIEW — list, edit, status toggle + gap signal
// ─────────────────────────────────────────────────────────────────────────

function KnowledgeView() {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [gaps, setGaps] = useState<{ topic: string; count: number; examples: string[] }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Partial<KnowledgeArticle>>({});
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/knowledge");
    const d = await r.json();
    setArticles(d.articles ?? []);
    setGaps(d.gaps ?? []);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = useMemo(
    () => articles.find((a) => a.articleId === selectedId) ?? articles[0] ?? null,
    [articles, selectedId]
  );

  useEffect(() => {
    if (selected) setEdit({ ...selected });
  }, [selected?.articleId]);

  const save = async (statusOverride?: KnowledgeArticle["status"]) => {
    if (!selected) return;
    const r = await fetch("/api/knowledge", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        articleId: selected.articleId,
        patch: { ...edit, status: statusOverride ?? edit.status },
      }),
    });
    if (r.ok) {
      await refresh();
      setToast(
        statusOverride === "approved"
          ? "article approved — juno can use it"
          : statusOverride === "archived"
          ? "article archived"
          : statusOverride === "draft"
          ? "moved to draft"
          : "saved"
      );
      setTimeout(() => setToast(null), 2200);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto grid grid-cols-12 min-h-[calc(100vh-49px)]">
      <section className="col-span-3" style={{ borderRight: "1px solid #0a0e14" }}>
        <div className="px-5 py-4 rule-b">
          <h2 className="display text-2xl">Knowledge</h2>
          <p className="text-xs text-mute mt-1">{articles.length} articles · only approved are used.</p>
        </div>
        <div className="divide-y divide-ink">
          {articles.map((a) => {
            const isSelected = selected?.articleId === a.articleId;
            return (
              <button
                key={a.articleId}
                onClick={() => setSelectedId(a.articleId)}
                className={`w-full text-left px-5 py-4 hover:bg-card transition-colors ${
                  isSelected ? "bg-card" : "bg-paper"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="trace text-mute">{a.articleId}</span>
                  <ArticleStatusBadge status={a.status} />
                </div>
                <div className="text-[14px] leading-tight mb-1">{a.title}</div>
                <div className="trace text-mute">
                  {CATEGORY_LABEL[a.category] ?? a.category} · {a.usageCount ?? 0} uses
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-4 rule-b mt-2">
          <div className="tag text-mute mb-2">knowledge gaps</div>
          <p className="text-xs text-mute mb-3">
            Topics where Juno escalated without a useful article.
          </p>
          <div className="space-y-2">
            {gaps.length === 0 && (
              <div className="trace text-mute">no gaps detected</div>
            )}
            {gaps.map((g) => (
              <div key={g.topic} className="hairline bg-paper px-3 py-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] capitalize">{g.topic.replace("_", " ")}</span>
                  <span className="trace text-signal">{g.count}</span>
                </div>
                {g.examples[0] && (
                  <div className="trace text-mute mt-1 line-clamp-1">{g.examples[0]}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="col-span-9 px-8 py-6 space-y-6">
        {!selected ? (
          <div className="trace text-mute">select an article</div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="trace text-mute">{selected.articleId}</span>
                  <span className="tag text-mute">·</span>
                  <ArticleStatusBadge status={edit.status ?? selected.status} />
                  <span className="tag text-mute">·</span>
                  <span className="tag text-mute">
                    last reviewed {edit.lastReviewed ?? selected.lastReviewed}
                  </span>
                </div>
                <input
                  className="display text-4xl leading-tight bg-transparent border-none focus:outline-none w-full max-w-[640px]"
                  value={edit.title ?? selected.title}
                  onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => save("draft")}
                  className="hairline bg-paper px-3 py-2 tag hover:bg-card"
                >
                  save draft
                </button>
                <button
                  onClick={() => save("approved")}
                  disabled={(edit.status ?? selected.status) === "approved"}
                  className="hairline bg-ink text-paper px-3 py-2 tag hover:bg-blueprint disabled:opacity-40"
                >
                  approve
                </button>
                <button
                  onClick={() => save("archived")}
                  className="hairline bg-paper px-3 py-2 tag hover:bg-card"
                >
                  archive
                </button>
              </div>
            </div>

            <div className="hairline bg-paper grid grid-cols-4 divide-x divide-ink">
              <KbField
                label="category"
                value={edit.category ?? selected.category}
                onChange={(v) => setEdit({ ...edit, category: v as any })}
              />
              <KbField
                label="source"
                value={edit.source ?? selected.source}
                onChange={(v) => setEdit({ ...edit, source: v as any })}
              />
              <KbField
                label="owner"
                value={edit.owner ?? selected.owner ?? ""}
                onChange={(v) => setEdit({ ...edit, owner: v })}
              />
              <KbField
                label="last reviewed"
                value={edit.lastReviewed ?? selected.lastReviewed}
                onChange={(v) => setEdit({ ...edit, lastReviewed: v })}
              />
            </div>

            <div>
              <div className="tag text-mute mb-2">body</div>
              <textarea
                rows={18}
                value={edit.body ?? selected.body}
                onChange={(e) => setEdit({ ...edit, body: e.target.value })}
                className="w-full hairline bg-paper px-4 py-3 text-[14px] leading-relaxed font-mono focus:outline-none focus:border-blueprint resize-none"
              />
            </div>

            <div>
              <div className="tag text-mute mb-2">keywords</div>
              <input
                value={(edit.keywords ?? selected.keywords).join(", ")}
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    keywords: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full hairline bg-paper px-3 py-2 text-[14px] focus:outline-none focus:border-blueprint"
              />
            </div>
          </>
        )}
      </section>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 hairline bg-ink text-paper px-4 py-2 tag shadow-hard z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

function KbField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="px-4 py-3">
      <div className="tag text-mute mb-1">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-[14px] bg-transparent w-full focus:outline-none"
      />
    </div>
  );
}

function ArticleStatusBadge({ status }: { status: KnowledgeArticle["status"] }) {
  const map: Record<KnowledgeArticle["status"], { bg: string; text: string }> = {
    approved: { bg: "bg-ok/20", text: "text-ok" },
    draft: { bg: "bg-amber/20", text: "text-amber" },
    archived: { bg: "bg-card", text: "text-mute" },
  };
  const s = map[status];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{status}</span>;
}
