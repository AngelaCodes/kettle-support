import { NextRequest } from "next/server";
import { knowledgeStore } from "@/lib/data/knowledge-base";
import { caseStore } from "@/lib/data/case-store";

export const runtime = "nodejs";

// Compute a lightweight "knowledge gap" signal:
// for each escalated case where searchApprovedKnowledge was called but
// returned 0 approved articles, or where category has no approved article,
// bucket by category and surface the top topics.
function computeGaps() {
  const cases = caseStore.list();
  const counter = new Map<string, { count: number; examples: string[] }>();

  for (const c of cases) {
    const usedAnyArticle = (c.knowledgeArticleIdsUsed?.length ?? 0) > 0;
    if (usedAnyArticle) continue;
    const noKbHit = c.activity.some(
      (a) =>
        a.tool === "searchApprovedKnowledge" &&
        /→ 0 approved/.test(a.staffLabel)
    );
    const looksLikeGap = noKbHit || c.category === "other";
    if (!looksLikeGap) continue;
    const slot = counter.get(c.category) ?? { count: 0, examples: [] };
    slot.count += 1;
    if (slot.examples.length < 2) slot.examples.push(c.summary);
    counter.set(c.category, slot);
  }

  return Array.from(counter.entries())
    .map(([topic, v]) => ({ topic, ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export async function GET() {
  return Response.json({
    articles: knowledgeStore.list(),
    gaps: computeGaps(),
  });
}

export async function PATCH(req: NextRequest) {
  const { articleId, patch } = await req.json();
  if (!articleId) return Response.json({ error: "articleId required" }, { status: 400 });
  const updated = knowledgeStore.patch(articleId, {
    ...patch,
    lastReviewed:
      patch?.status === "approved"
        ? new Date().toISOString().slice(0, 10)
        : patch?.lastReviewed,
  });
  if (!updated) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({ article: updated });
}
