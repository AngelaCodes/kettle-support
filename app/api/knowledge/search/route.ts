import { NextRequest } from "next/server";
import { searchApprovedKnowledge } from "@/lib/data/knowledge-base";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const category = url.searchParams.get("category") ?? undefined;
  if (!q.trim()) return Response.json({ results: [] });
  const results = searchApprovedKnowledge(q, category);
  return Response.json({ results });
}
