import { NextRequest } from "next/server";
import { agentStore } from "@/lib/data/agent-store";
import { knowledgeStore } from "@/lib/data/knowledge-base";
import type { GeneratedArtifact, AgentDef, KnowledgeArticle } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({ agents: agentStore.list() });
}

// Deploy an agent: push its knowledge artifacts into Juno's approved KB
function deployAgent(agentId: string): AgentDef | null {
  const agent = agentStore.get(agentId);
  if (!agent) return null;
  const today = new Date().toISOString().slice(0, 10);

  for (const art of agent.artifacts) {
    if (art.kind !== "knowledge") continue;
    const meta = (art as any).meta ?? {};
    const article: KnowledgeArticle = {
      articleId: `KB-AG-${art.id.slice(-8)}`,
      title: art.title,
      category: (meta.category as any) ?? "other",
      status: "approved",
      source: "product_guide",
      lastReviewed: today,
      keywords: meta.keywords ?? [art.title.toLowerCase().split(" ").slice(0, 3).join(" ")],
      owner: `${agent.name} agent`,
      usageCount: 0,
      body: art.detail ?? art.summary,
    };
    knowledgeStore.add(article);
  }

  return agentStore.patch(agentId, { status: "deployed" });
}

export async function PATCH(req: NextRequest) {
  const { agentId, patch } = await req.json();
  if (!agentId) return Response.json({ error: "agentId required" }, { status: 400 });

  // Special-case: status → deployed triggers knowledge insertion
  if (patch?.status === "deployed") {
    const updated = deployAgent(agentId);
    if (!updated) return Response.json({ error: "not found" }, { status: 404 });
    return Response.json({ agent: updated });
  }

  const updated = agentStore.patch(agentId, patch as Partial<AgentDef>);
  if (!updated) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({ agent: updated });
}

// Keep POST so the old non-streaming flow doesn't 404 if called.
// The streaming flow lives at /api/agents/build.
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, role, description, capabilities, sources } = body;
  const created = agentStore.create({
    name,
    role,
    description,
    capabilities,
    sources: (sources ?? []).map((s: any, i: number) => ({
      id: `src_${i}_${Math.random().toString(36).slice(2, 6)}`,
      name: s.name,
      kind: s.kind ?? "doc",
      sizeKb: s.sizeKb ?? 0,
    })),
    artifacts: [],
    buildLog: [],
    status: "draft",
  });
  return Response.json({ agent: created });
}
