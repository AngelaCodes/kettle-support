"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import type { AgentDef, GeneratedArtifact } from "@/lib/types";
import { SKILL_LIBRARY, getSkill } from "@/lib/data/skills-library";
import { SOURCE_LIBRARY, type SourceLibraryItem } from "@/lib/data/source-library";

type View = "list" | "create" | "building" | "review" | "detail";

const CAP_LABEL: Record<string, { name: string; icon: string }> = {
  journey: { name: "Journey generation", icon: "▤" },
  tool: { name: "Tool generation", icon: "⚙" },
  integration: { name: "Integration generation", icon: "◇" },
};

const BUILD_STEPS = [
  { key: "updating", label: "Updating agent" },
  { key: "researching", label: "Researching" },
  { key: "creating_tests", label: "Creating tests" },
  { key: "running_tests", label: "Running tests" },
] as const;

function ago(iso: string): string {
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export default function AgentsView() {
  const [agents, setAgents] = useState<AgentDef[]>([]);
  const [view, setView] = useState<View>("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/agents");
    const d = await r.json();
    setAgents(d.agents ?? []);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = useMemo(
    () => agents.find((a) => a.agentId === selectedId) ?? null,
    [agents, selectedId]
  );

  // ── List view ──────────────────────────────────────────────────────────
  if (view === "list") {
    const primary = agents.find((a) => a.isPrimary);
    const specialists = agents.filter((a) => !a.isPrimary);
    return (
      <div className="max-w-[1600px] mx-auto px-8 py-8 space-y-10 min-h-[calc(100vh-49px)]">
        <div className="flex items-end justify-between">
          <div>
            <span className="tag text-mute">support team agents</span>
            <h2 className="display text-5xl leading-tight mt-1">
              The <span className="display-i">agents</span> that work with us.
            </h2>
            <p className="text-mute mt-2 max-w-[560px]">
              Juno triages every conversation and routes to a specialist when one fits.
              Build new specialists from your call transcripts, SOPs, and recordings.
            </p>
          </div>
          <button
            onClick={() => setView("create")}
            className="hairline bg-ink text-paper px-4 py-3 tag shadow-hard hover:bg-blueprint"
          >
            + new agent
          </button>
        </div>

        {/* Primary agent on its own row */}
        {primary && (
          <section>
            <div className="tag text-mute mb-3">primary</div>
            <AgentCard
              a={primary}
              onOpen={() => {
                setSelectedId(primary.agentId);
                setView("detail");
              }}
            />
          </section>
        )}

        {/* Specialists grid */}
        {specialists.length > 0 && (
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <div className="tag text-mute">specialists · {specialists.length}</div>
              <span className="trace text-mute">
                each handles a narrow slice — Juno routes to them
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {specialists.map((a) => (
                <AgentCard
                  key={a.agentId}
                  a={a}
                  onOpen={() => {
                    setSelectedId(a.agentId);
                    setView("detail");
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* Skill library */}
        <SkillLibraryPanel />
      </div>
    );
  }

  // ── Detail view ────────────────────────────────────────────────────────
  if (view === "detail" && selected) {
    return (
      <AgentDetail
        a={selected}
        onBack={() => {
          setView("list");
          refresh();
        }}
      />
    );
  }

  // ── Create / Building / Review ────────────────────────────────────────
  return (
    <AgentBuilder
      mode={view}
      onCancel={() => setView("list")}
      goBuilding={() => setView("building")}
      goReview={() => setView("review")}
      onDeployed={async () => {
        await refresh();
        setView("list");
      }}
    />
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Status pill
// ───────────────────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: AgentDef["status"] }) {
  const map: Record<AgentDef["status"], { bg: string; text: string }> = {
    deployed: { bg: "bg-ok/20", text: "text-ok" },
    ready: { bg: "bg-blueprint/20", text: "text-blueprint" },
    building: { bg: "bg-amber/20", text: "text-amber" },
    draft: { bg: "bg-card", text: "text-mute" },
    archived: { bg: "bg-card", text: "text-mute" },
  };
  const s = map[status];
  return <span className={`tag px-1.5 py-0.5 hairline ${s.bg} ${s.text}`}>{status}</span>;
}

// ───────────────────────────────────────────────────────────────────────────
// Agent card — structured copy: name, description, handles, tools, handoff, skills
// ───────────────────────────────────────────────────────────────────────────
function AgentCard({ a, onOpen }: { a: AgentDef; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className={`text-left hairline bg-paper hover:bg-card transition-colors p-5 space-y-4 shadow-hard ${
        a.isPrimary ? "border-2 border-ink" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="trace text-mute">{a.agentId}</span>
        <div className="flex items-center gap-2">
          {a.isPrimary && <span className="tag text-blueprint">primary</span>}
          <StatusPill status={a.status} />
        </div>
      </div>

      <div>
        <h3 className="display text-3xl leading-tight">{a.name}</h3>
        <p className="text-mute text-sm mt-1">{a.role}</p>
      </div>

      {a.description && (
        <p className="text-[14px] leading-relaxed text-ink">{a.description}</p>
      )}

      {a.handles && a.handles.length > 0 && (
        <div className="rule pt-3">
          <div className="tag text-mute mb-2">handles</div>
          <ul className="space-y-1">
            {a.handles.map((h, i) => (
              <li key={i} className="text-[13px] leading-tight flex items-baseline gap-2">
                <span className="trace text-mute">·</span>
                <span className="display-i text-ink">"{h}"</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {a.toolsList && a.toolsList.length > 0 && (
        <div className="rule pt-3">
          <div className="tag text-mute mb-2">tools</div>
          <div className="flex flex-wrap gap-1.5">
            {a.toolsList.map((t, i) => (
              <span key={i} className="trace bg-card px-2 py-0.5 hairline">
                ⚙ {t.toLowerCase()}
              </span>
            ))}
          </div>
        </div>
      )}

      {a.handoff && (
        <div className="rule pt-3">
          <div className="tag text-mute mb-2">handoff</div>
          <p className="text-[13px] leading-relaxed text-ink">{a.handoff}</p>
        </div>
      )}

      {a.skills && a.skills.length > 0 && (
        <div className="rule pt-3">
          <div className="flex items-baseline justify-between mb-2">
            <span className="tag text-mute">skills · {a.skills.length}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {a.skills.slice(0, 8).map((sId) => {
              const skill = getSkill(sId);
              if (!skill) return null;
              return (
                <span
                  key={sId}
                  title={skill.whyItMatters}
                  className="trace text-blueprint hairline bg-paper px-1.5 py-0.5"
                >
                  {skill.name.toLowerCase()}
                </span>
              );
            })}
            {a.skills.length > 8 && (
              <span className="trace text-mute px-1.5 py-0.5">
                +{a.skills.length - 8} more
              </span>
            )}
          </div>
        </div>
      )}
    </button>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Skill library — explains the 14 reusable skills every agent composes from
// ───────────────────────────────────────────────────────────────────────────
function SkillLibraryPanel() {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="rule pt-8">
      <div className="flex items-baseline justify-between mb-4">
        <div>
          <div className="tag text-mute mb-1">skill library</div>
          <h3 className="display text-3xl leading-tight">
            The <span className="display-i">14 skills</span> agents are built from.
          </h3>
          <p className="text-mute text-sm mt-2 max-w-[560px]">
            Every agent declares which skills it uses. Skills are the reusable building
            blocks — when you build a new agent, you pick which apply.
          </p>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="tag text-mute hover:text-ink"
        >
          {expanded ? "collapse" : "expand all"}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-ink hairline">
        {SKILL_LIBRARY.map((s, i) => (
          <div key={s.id} className="bg-paper px-4 py-3 hover:bg-card transition-colors">
            <div className="flex items-baseline gap-3">
              <span className="trace text-mute w-6">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-[14px] font-medium">{s.name}</span>
            </div>
            <p className="trace text-mute mt-1 pl-9">{s.whyItMatters}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Detail view
// ───────────────────────────────────────────────────────────────────────────
function AgentDetail({ a, onBack }: { a: AgentDef; onBack: () => void }) {
  return (
    <div className="max-w-[1200px] mx-auto px-8 py-8 space-y-8 min-h-[calc(100vh-49px)]">
      <button onClick={onBack} className="tag text-mute hover:text-ink">
        ← back to agents
      </button>

      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="trace text-mute">{a.agentId}</span>
          <StatusPill status={a.status} />
          {a.isPrimary && <span className="tag text-blueprint">primary</span>}
        </div>
        <h1 className="display text-6xl leading-none">{a.name}</h1>
        <p className="text-lg text-mute">{a.role}</p>
        {a.description && (
          <p className="text-[15px] leading-relaxed max-w-[680px] pt-2">{a.description}</p>
        )}
      </header>

      {a.handles && a.handles.length > 0 && (
        <section>
          <div className="tag text-mute mb-3">handles</div>
          <ul className="space-y-1.5 max-w-[680px]">
            {a.handles.map((h, i) => (
              <li key={i} className="display-i text-2xl leading-tight">
                "{h}"
              </li>
            ))}
          </ul>
        </section>
      )}

      {a.toolsList && a.toolsList.length > 0 && (
        <section>
          <div className="tag text-mute mb-3">tools</div>
          <div className="flex flex-wrap gap-2">
            {a.toolsList.map((t, i) => (
              <span key={i} className="hairline bg-paper px-3 py-1.5 text-[14px]">
                ⚙ {t}
              </span>
            ))}
          </div>
        </section>
      )}

      {a.handoff && (
        <section>
          <div className="tag text-mute mb-3">handoff to humans when</div>
          <p className="text-[15px] leading-relaxed max-w-[680px]">{a.handoff}</p>
        </section>
      )}

      {a.skills && a.skills.length > 0 && (
        <section>
          <div className="tag text-mute mb-3">composed from {a.skills.length} skills</div>
          <div className="hairline bg-paper">
            {a.skills.map((sId, i) => {
              const skill = getSkill(sId);
              if (!skill) return null;
              return (
                <div
                  key={sId}
                  className={`px-4 py-3 ${i < a.skills!.length - 1 ? "rule-b" : ""}`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="trace text-mute w-6">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1">
                      <span className="text-[14px] font-medium">{skill.name}</span>
                      <p className="trace text-mute mt-0.5">{skill.whyItMatters}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="tag text-mute mb-3">capabilities</div>
        <div className="flex items-center gap-2 flex-wrap">
          {a.capabilities.map((c) => (
            <span key={c} className="hairline bg-paper px-2 py-1 tag">
              {CAP_LABEL[c]?.icon} {CAP_LABEL[c]?.name}
            </span>
          ))}
        </div>
      </section>

      {a.sources.length > 0 && (
        <section>
          <div className="tag text-mute mb-3">trained on</div>
          <div className="flex items-center gap-2 flex-wrap">
            {a.sources.map((s) => (
              <SourceChip key={s.id} name={s.name} kb={s.sizeKb} />
            ))}
          </div>
        </section>
      )}

      {a.artifacts.length > 0 && (
        <section>
          <div className="tag text-mute mb-3">what {a.name.toLowerCase()} can do</div>
          <ArtifactList items={a.artifacts} />
        </section>
      )}

      <section className="rule pt-6">
        <div className="grid grid-cols-3 gap-6">
          <Stat label="status" value={a.status} />
          <Stat label="created" value={ago(a.createdAt)} />
          <Stat label="updated" value={ago(a.updatedAt)} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="tag text-mute mb-1">{label}</div>
      <div className="text-[15px] capitalize">{value}</div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Builder (multi-step)
// ───────────────────────────────────────────────────────────────────────────
function AgentBuilder({
  mode,
  onCancel,
  goBuilding,
  goReview,
  onDeployed,
}: {
  mode: View;
  onCancel: () => void;
  goBuilding: () => void;
  goReview: () => void;
  onDeployed: () => void | Promise<void>;
}) {
  const [name, setName] = useState("Roast Club Concierge");
  const [role, setRole] = useState("Roast Club subscription specialist");
  const [description, setDescription] = useState(
    "Handles pause / skip / cadence / coffee-selection questions from Roast Club members."
  );
  // Selected source library IDs + any custom-uploaded sources
  const [selectedLibraryIds, setSelectedLibraryIds] = useState<Set<string>>(
    new Set(["src_subscription_spec", "src_subscription_calls"])
  );
  const [customSources, setCustomSources] = useState<
    { name: string; kind: string; sizeKb: number }[]
  >([]);
  // Skills the agent will compose from (default: a sensible base)
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(
    new Set([
      "intent_detection",
      "customer_context_lookup",
      "subscription_management",
      "knowledge_retrieval",
      "policy_interpretation",
      "clarifying_question",
      "safety_guardrails",
      "handoff_summary",
      "response_drafting",
      "live_conversation_sync",
      "case_creation_routing",
    ])
  );
  const [builtAgent, setBuiltAgent] = useState<AgentDef | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Combine library + custom into the flat source list sent to the build endpoint
  const mergedSources = useMemo(() => {
    const fromLibrary = SOURCE_LIBRARY.filter((s) => selectedLibraryIds.has(s.id)).map(
      (s) => ({ name: s.name, kind: s.kind, sizeKb: s.sizeKb })
    );
    return [...fromLibrary, ...customSources];
  }, [selectedLibraryIds, customSources]);

  const skillsArr = useMemo(() => Array.from(selectedSkills), [selectedSkills]);

  const canBuild =
    name.trim().length > 0 && mergedSources.length > 0 && selectedSkills.size > 0;

  // ── CREATE step ───────────────────────────────────────────────────────
  if (mode === "create") {
    return (
      <div className="max-w-[1100px] mx-auto px-8 py-10 space-y-10 min-h-[calc(100vh-49px)]">
        <button onClick={onCancel} className="tag text-mute hover:text-ink">
          ← back
        </button>

        <header>
          <div className="tag text-mute mb-1">new agent</div>
          <h1 className="display text-5xl leading-tight">
            Build a <span className="display-i">specialist</span> from your knowledge.
          </h1>
          <p className="text-mute mt-2 max-w-[640px]">
            Pick the sources Claude should learn from, choose the skills the agent
            needs, and we'll write its knowledge, tools, and integrations from there.
          </p>
        </header>

        {/* Identity */}
        <section className="hairline bg-paper p-5 space-y-4 shadow-hard">
          <div>
            <div className="tag text-mute mb-1">name</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="display text-3xl leading-tight bg-transparent border-none focus:outline-none w-full"
            />
          </div>
          <div className="rule pt-3">
            <div className="tag text-mute mb-1">role</div>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="text-[15px] bg-transparent w-full focus:outline-none"
            />
          </div>
          <div className="rule pt-3">
            <div className="tag text-mute mb-1">when juno should hand off to this agent</div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="text-[14px] leading-relaxed bg-transparent w-full focus:outline-none resize-none"
            />
          </div>
        </section>

        {/* Sources */}
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <div className="tag text-mute mb-1">sources</div>
              <h2 className="display text-3xl leading-tight">
                What should <span className="display-i">{name || "this agent"}</span> learn from?
              </h2>
            </div>
            <span className="tag text-mute">
              {selectedLibraryIds.size + customSources.length} selected
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SOURCE_LIBRARY.map((s) => (
              <SourceLibraryCard
                key={s.id}
                source={s}
                selected={selectedLibraryIds.has(s.id)}
                onToggle={() => {
                  const next = new Set(selectedLibraryIds);
                  if (next.has(s.id)) next.delete(s.id);
                  else next.add(s.id);
                  setSelectedLibraryIds(next);
                }}
              />
            ))}
          </div>

          {customSources.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="tag text-mute">custom uploads</div>
              {customSources.map((s, i) => (
                <SourceRow
                  key={i}
                  source={s}
                  onRemove={() =>
                    setCustomSources(customSources.filter((_, j) => j !== i))
                  }
                />
              ))}
            </div>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 w-full hairline bg-paper px-4 py-3 text-[13px] text-mute hover:bg-card hover:text-ink transition-colors"
          >
            + upload a custom file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              const additions = files.map((f) => ({
                name: f.name,
                kind: classifyFile(f.name),
                sizeKb: Math.round(f.size / 1024),
              }));
              setCustomSources([...customSources, ...additions]);
              e.target.value = "";
            }}
          />
        </section>

        {/* Skills */}
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <div className="tag text-mute mb-1">skills</div>
              <h2 className="display text-3xl leading-tight">
                Which <span className="display-i">skills</span> does this agent need?
              </h2>
              <p className="text-mute text-sm mt-1">
                Each skill is a reusable behavior. Pick the ones this specialist needs —
                the build pipeline runs only what's required.
              </p>
            </div>
            <span className="tag text-mute">{selectedSkills.size} of {SKILL_LIBRARY.length}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-ink hairline">
            {SKILL_LIBRARY.map((s, i) => {
              const on = selectedSkills.has(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    const next = new Set(selectedSkills);
                    if (next.has(s.id)) next.delete(s.id);
                    else next.add(s.id);
                    setSelectedSkills(next);
                  }}
                  className={`text-left px-4 py-3 transition-colors ${
                    on ? "bg-ink text-paper" : "bg-paper hover:bg-card"
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className={`trace w-6 ${on ? "text-paper opacity-70" : "text-mute"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1">
                      <span className="text-[14px] font-medium">{s.name}</span>
                      <p
                        className={`trace mt-0.5 ${
                          on ? "text-paper opacity-70" : "text-mute"
                        }`}
                      >
                        {s.whyItMatters}
                      </p>
                    </div>
                    <span className={`text-[14px] ${on ? "text-paper" : "text-mute"}`}>
                      {on ? "✓" : ""}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* CTAs */}
        <div className="flex items-center gap-3 rule pt-6">
          <button
            onClick={() => {
              setBuiltAgent(null);
              goBuilding();
            }}
            disabled={!canBuild}
            className="hairline bg-ink text-paper px-5 py-3 tag shadow-hard hover:bg-blueprint disabled:opacity-40 disabled:cursor-not-allowed"
          >
            build agent →
          </button>
          <button onClick={onCancel} className="tag text-mute hover:text-ink">
            cancel
          </button>
          {!canBuild && (
            <span className="trace text-signal ml-2">
              {mergedSources.length === 0
                ? "pick at least one source"
                : selectedSkills.size === 0
                ? "pick at least one skill"
                : ""}
            </span>
          )}
        </div>
      </div>
    );
  }

  // ── BUILDING step ─────────────────────────────────────────────────────
  if (mode === "building") {
    return (
      <BuildingAnimation
        name={name}
        role={role}
        description={description}
        sources={mergedSources}
        skills={skillsArr}
        onDone={(agent) => {
          setBuiltAgent(agent);
          goReview();
        }}
        onCancel={onCancel}
      />
    );
  }

  // ── REVIEW step ───────────────────────────────────────────────────────
  if (mode === "review" && builtAgent) {
    return (
      <ReviewScreen
        agent={builtAgent}
        onCancel={async () => {
          await fetch("/api/agents", {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              agentId: builtAgent.agentId,
              patch: { status: "archived" },
            }),
          });
          onCancel();
        }}
        onDeploy={async () => {
          await fetch("/api/agents", {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              agentId: builtAgent.agentId,
              patch: { status: "deployed" },
            }),
          });
          await onDeployed();
        }}
      />
    );
  }

  return null;
}

// ───────────────────────────────────────────────────────────────────────────
// Source library card — clickable selectable source
// ───────────────────────────────────────────────────────────────────────────
function SourceLibraryCard({
  source,
  selected,
  onToggle,
}: {
  source: SourceLibraryItem;
  selected: boolean;
  onToggle: () => void;
}) {
  const icon =
    source.kind === "audio"
      ? "◊))"
      : source.kind === "transcript"
      ? "▤"
      : source.kind === "spreadsheet"
      ? "▦"
      : "▢";
  return (
    <button
      onClick={onToggle}
      className={`text-left hairline px-4 py-3 transition-colors ${
        selected ? "bg-ink text-paper" : "bg-paper hover:bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`trace ${selected ? "text-paper opacity-70" : "text-mute"}`}
            >
              {icon}
            </span>
            <span className="text-[14px] font-medium">{source.name}</span>
            <span className={`trace ${selected ? "text-paper opacity-70" : "text-mute"}`}>
              {formatSize(source.sizeKb)}
            </span>
          </div>
          <p
            className={`trace leading-relaxed ${
              selected ? "text-paper opacity-80" : "text-mute"
            }`}
          >
            {source.description}
          </p>
          <div className="flex items-center gap-1 mt-2 flex-wrap">
            {source.tags.map((t) => (
              <span
                key={t}
                className={`trace text-[10px] uppercase tracking-widest ${
                  selected ? "text-paper opacity-60" : "text-mute"
                }`}
              >
                #{t}
              </span>
            ))}
          </div>
        </div>
        <span
          className={`text-[14px] mt-0.5 ${selected ? "text-paper" : "text-mute"}`}
        >
          {selected ? "✓" : "+"}
        </span>
      </div>
    </button>
  );
}

function classifyFile(name: string): string {
  const lower = name.toLowerCase();
  if (/\.(mp3|m4a|wav|ogg)$/.test(lower)) return "audio";
  if (/transcript|\.csv$|\.json$/.test(lower)) return "transcript";
  if (/\.(xlsx|xls)$/.test(lower)) return "spreadsheet";
  return "doc";
}

function SourceRow({
  source,
  onRemove,
}: {
  source: { name: string; kind: string; sizeKb: number };
  onRemove: () => void;
}) {
  const icon =
    source.kind === "audio"
      ? "◊))"
      : source.kind === "transcript"
      ? "▤"
      : source.kind === "spreadsheet"
      ? "▦"
      : "▢";
  return (
    <div className="hairline bg-paper px-3 py-2 flex items-center justify-between text-[13px]">
      <div className="flex items-center gap-3">
        <span className="trace text-mute">{icon}</span>
        <span>{source.name}</span>
        <span className="trace text-mute">{formatSize(source.sizeKb)}</span>
      </div>
      <button onClick={onRemove} className="tag text-mute hover:text-signal">
        remove ×
      </button>
    </div>
  );
}

function SourceChip({ name, kb }: { name: string; kb: number }) {
  return (
    <span className="hairline bg-paper px-3 py-1.5 text-[12px] flex items-center gap-2">
      <span className="trace text-mute">▢</span>
      <span>{name}</span>
      <span className="trace text-mute">{formatSize(kb)}</span>
    </span>
  );
}

function formatSize(kb: number) {
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

// ───────────────────────────────────────────────────────────────────────────
// Building — reads SSE from /api/agents/build, each step is a real Claude call
// ───────────────────────────────────────────────────────────────────────────
type StepKey = "updating" | "researching" | "creating_tests" | "running_tests";
type StepState = "pending" | "active" | "done" | "skipped" | "error";

function BuildingAnimation({
  name,
  role,
  description,
  sources,
  skills,
  onDone,
  onCancel,
}: {
  name: string;
  role: string;
  description: string;
  sources: { name: string; kind: string; sizeKb: number }[];
  skills: string[];
  onDone: (a: AgentDef) => void;
  onCancel: () => void;
}) {
  const [states, setStates] = useState<Record<StepKey, StepState>>({
    updating: "active",
    researching: "pending",
    creating_tests: "pending",
    running_tests: "pending",
  });
  const [agent, setAgent] = useState<AgentDef | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [liveArtifacts, setLiveArtifacts] = useState<GeneratedArtifact[]>([]);
  const [tests, setTests] = useState<
    { question: string; rationale: string; coveredByArticle: string | null; pass: boolean }[]
  >([]);

  useEffect(() => {
    const ctrl = new AbortController();

    const run = async () => {
      try {
        const res = await fetch("/api/agents/build", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, role, description, sources, skills }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`build failed: ${res.status}`);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";

        const advanceTo = (step: StepKey) => {
          setStates((s) => {
            const next = { ...s };
            // mark anything before active step as done
            const order: StepKey[] = ["updating", "researching", "creating_tests", "running_tests"];
            for (const k of order) {
              if (k === step) {
                next[k] = "active";
                break;
              }
              if (next[k] === "pending" || next[k] === "active") next[k] = "done";
            }
            return next;
          });
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const events = buf.split("\n\n");
          buf = events.pop() ?? "";
          for (const ev of events) {
            const dataLine = ev.split("\n").find((l) => l.startsWith("data: "));
            if (!dataLine) continue;
            const payload = JSON.parse(dataLine.slice(6));
            if (payload.type === "step") {
              const step = payload.step as StepKey;
              if (payload.status === "start") {
                advanceTo(step);
              } else if (payload.status === "done") {
                setStates((s) => ({ ...s, [step]: "done" }));
                if (payload.artifacts) {
                  setLiveArtifacts((prev) => [...prev, ...payload.artifacts]);
                }
                if (payload.tests) {
                  setTests(payload.tests);
                }
              } else if (payload.status === "skipped") {
                setStates((s) => ({ ...s, [step]: "skipped" }));
              } else if (payload.status === "error") {
                setStates((s) => ({ ...s, [step]: "error" }));
                setError(payload.error ?? "step failed");
              }
            } else if (payload.type === "complete") {
              setAgent(payload.agent);
            } else if (payload.type === "error") {
              setError(payload.error ?? "build failed");
            }
          }
        }
      } catch (err: any) {
        if (err.name === "AbortError") return;
        setError(err?.message ?? "build failed");
      }
    };
    run();
    return () => ctrl.abort();
  }, []);

  const ready = agent !== null && !error;
  const hasError = !!error;

  return (
    <div className="max-w-[680px] mx-auto px-8 py-12 min-h-[calc(100vh-49px)]">
      <div className="hairline bg-paper p-6 space-y-6 shadow-hard">
        {/* Source chips at the top */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="tag text-mute">building from</span>
          {sources.map((s, i) => (
            <SourceChip key={i} name={s.name} kb={s.sizeKb} />
          ))}
        </div>

        <p className="text-[15px] leading-relaxed">
          Composing{" "}
          {skills.slice(0, 4).map((sId, i) => {
            const skill = getSkill(sId);
            if (!skill) return null;
            const isLast = i === Math.min(3, skills.length - 1);
            return (
              <span key={sId}>
                <span className="text-blueprint underline underline-offset-4 decoration-1">
                  {skill.name.toLowerCase()}
                </span>
                {isLast ? "" : ", "}
                {i === Math.min(3, skills.length - 1) - 1 && skills.length <= 4 ? "and " : ""}
              </span>
            );
          })}
          {skills.length > 4 && (
            <span className="text-mute">, and {skills.length - 4} more</span>
          )}
          .
        </p>

        <p className="text-[15px] leading-relaxed text-mute">
          Claude is reading your sources and writing the agent's knowledge, tools, and
          integrations now. I'll also run a quick coverage check.
        </p>

        {/* Step checklist */}
        <ol className="space-y-3">
          {(
            [
              { key: "updating" as const, label: "Updating agent", hint: "Saving agent record" },
              { key: "researching" as const, label: "Researching", hint: "Claude is writing knowledge articles… (20–40s)" },
              { key: "creating_tests" as const, label: "Creating tests", hint: "Drafting tools and integrations…" },
              { key: "running_tests" as const, label: "Running tests", hint: "Checking coverage with sample questions…" },
            ]
          ).map((s) => {
            const state = states[s.key];
            return (
              <li key={s.key} className="space-y-1">
                <div className="flex items-center gap-3">
                  <Check state={state} />
                  <span
                    className={`text-[15px] ${
                      state === "pending" ? "text-mute" : "text-ink"
                    }`}
                  >
                    {s.label}
                    {state === "skipped" && (
                      <span className="ml-2 tag text-mute">skipped</span>
                    )}
                  </span>
                  {state === "done" && s.key === "updating" && (
                    <button className="tag text-blueprint hover:text-ink ml-1">
                      View changes
                    </button>
                  )}
                </div>
                {state === "active" && (
                  <div className="trace text-mute ml-8">{s.hint}</div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Inline artifact preview while building */}
        {liveArtifacts.length > 0 && (
          <div className="rule pt-4 space-y-2">
            <div className="tag text-mute">generated so far</div>
            <ul className="space-y-1">
              {liveArtifacts.map((a) => (
                <li key={a.id} className="trace text-ink flex items-baseline gap-2">
                  <span className="text-mute">
                    {a.kind === "knowledge" ? "▤" : a.kind === "tool" ? "⚙" : "◇"}
                  </span>
                  <span>{a.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tests.length > 0 && (
          <div className="rule pt-4 space-y-2">
            <div className="tag text-mute">coverage check</div>
            <ul className="space-y-1.5">
              {tests.map((t, i) => (
                <li key={i} className="trace flex items-baseline gap-2">
                  <span className={t.pass ? "text-ok" : "text-signal"}>
                    {t.pass ? "✓" : "✗"}
                  </span>
                  <span className="text-ink truncate">"{t.question}"</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasError && (
          <div className="rule pt-4">
            <div className="hairline bg-card px-3 py-2 trace text-signal">
              build failed: {error}
            </div>
          </div>
        )}

        {/* CTAs */}
        <div className="flex items-center gap-3 rule pt-6">
          <button
            disabled={!ready}
            onClick={() => agent && onDone(agent)}
            className={`px-5 py-3 tag transition-colors shadow-hard hairline ${
              ready
                ? "bg-ok text-paper hover:bg-blueprint"
                : "bg-card text-mute cursor-not-allowed"
            }`}
          >
            {ready ? "Review agent" : hasError ? "Build failed" : "Building…"}
          </button>
          <button onClick={onCancel} className="hairline bg-paper px-4 py-3 tag hover:bg-card">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function Check({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <span className="w-5 h-5 rounded-full bg-blueprint text-paper flex items-center justify-center text-[11px] font-bold">
        ✓
      </span>
    );
  }
  if (state === "skipped") {
    return (
      <span className="w-5 h-5 rounded-full hairline bg-card text-mute flex items-center justify-center text-[11px]">
        –
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="w-5 h-5 rounded-full bg-signal text-paper flex items-center justify-center text-[11px] font-bold">
        !
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="w-5 h-5 rounded-full border-2 border-blueprint border-t-transparent animate-spin" />
    );
  }
  return <span className="w-5 h-5 rounded-full hairline bg-paper" />;
}

// ───────────────────────────────────────────────────────────────────────────
// Review screen — shows generated artifacts before deploy
// ───────────────────────────────────────────────────────────────────────────
function ReviewScreen({
  agent,
  onDeploy,
  onCancel,
}: {
  agent: AgentDef;
  onDeploy: () => void | Promise<void>;
  onCancel: () => void | Promise<void>;
}) {
  return (
    <div className="max-w-[960px] mx-auto px-8 py-10 space-y-8 min-h-[calc(100vh-49px)]">
      <header className="space-y-2">
        <div className="tag text-mute">review · {agent.agentId}</div>
        <h1 className="display text-5xl leading-tight">
          Meet <span className="display-i">{agent.name}</span>.
        </h1>
        <p className="text-mute max-w-[560px]">{agent.role}</p>
      </header>

      <div className="hairline bg-paper p-5 space-y-4">
        <div className="tag text-mute">trained on</div>
        <div className="flex items-center gap-2 flex-wrap">
          {agent.sources.map((s) => (
            <SourceChip key={s.id} name={s.name} kb={s.sizeKb} />
          ))}
        </div>
      </div>

      <div>
        <div className="tag text-mute mb-3">what was generated</div>
        <ArtifactList items={agent.artifacts} />
      </div>

      <div className="flex items-center gap-3 rule pt-6">
        <button
          onClick={onDeploy}
          className="hairline bg-ink text-paper px-5 py-3 tag shadow-hard hover:bg-blueprint"
        >
          deploy {agent.name.toLowerCase()} →
        </button>
        <button onClick={onCancel} className="hairline bg-paper px-4 py-3 tag hover:bg-card">
          discard
        </button>
      </div>
    </div>
  );
}

function ArtifactList({ items }: { items: GeneratedArtifact[] }) {
  const grouped = useMemo(() => {
    return {
      knowledge: items.filter((i) => i.kind === "knowledge"),
      tool: items.filter((i) => i.kind === "tool"),
      integration: items.filter((i) => i.kind === "integration"),
    };
  }, [items]);
  return (
    <div className="space-y-6">
      {(["knowledge", "tool", "integration"] as const).map((kind) => {
        const arr = grouped[kind];
        if (arr.length === 0) return null;
        return (
          <div key={kind}>
            <div className="tag text-mute mb-2">
              {kind === "knowledge"
                ? "▤ journey / knowledge"
                : kind === "tool"
                ? "⚙ tools"
                : "◇ integrations"}
            </div>
            <div className="space-y-2">
              {arr.map((a) => (
                <details key={a.id} className="hairline bg-paper px-4 py-3 group">
                  <summary className="cursor-pointer flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[15px] leading-tight">{a.title}</div>
                      <div className="text-[13px] text-mute mt-1">{a.summary}</div>
                    </div>
                    <span className="tag text-mute group-open:hidden">expand</span>
                    <span className="tag text-mute hidden group-open:inline">collapse</span>
                  </summary>
                  {a.detail && (
                    <pre className="trace text-ink mt-3 rule pt-3 whitespace-pre-wrap font-mono">
                      {a.detail}
                    </pre>
                  )}
                </details>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
