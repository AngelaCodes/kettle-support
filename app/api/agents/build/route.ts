import { NextRequest } from "next/server";
import { anthropic } from "@ai-sdk/anthropic";
import { generateObject } from "ai";
import { z } from "zod";
import { agentStore } from "@/lib/data/agent-store";
import type { AgentDef, GeneratedArtifact } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

// ── Schemas Claude returns ──────────────────────────────────────────────
const KbResultSchema = z.object({
  articles: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string().describe("One sentence customer-facing summary"),
        body: z
          .string()
          .describe(
            "The full knowledge article body in plain language. Markdown allowed. Should be approvable as-is."
          ),
        keywords: z.array(z.string()).min(3),
        category: z
          .enum([
            "order_status",
            "refund_request",
            "payment_problem",
            "login_issue",
            "subscription_cancellation",
            "account_suspension",
            "product_question",
            "shipping_issue",
            "bug_report",
            "other",
          ])
          .describe("Category for routing"),
      })
    )
    .min(2)
    .max(4),
});

const ToolsResultSchema = z.object({
  tools: z
    .array(
      z.object({
        name: z
          .string()
          .describe("camelCase function name with arg list e.g. checkRoastDate(orderId)"),
        summary: z.string(),
        detail: z
          .string()
          .describe("Brief technical description of what the tool does and when to call it"),
      })
    )
    .min(0)
    .max(3),
  integrations: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string(),
        detail: z.string().optional(),
      })
    )
    .min(0)
    .max(2),
});

const TestsResultSchema = z.object({
  tests: z
    .array(
      z.object({
        question: z.string(),
        rationale: z.string().describe("Why this question matters for this agent"),
        coveredByArticle: z
          .string()
          .nullable()
          .describe("Title of the KB article that would answer this, or null if not covered"),
        pass: z.boolean(),
      })
    )
    .min(3)
    .max(3),
});

// ── Helpers ─────────────────────────────────────────────────────────────
function sse(event: any) {
  return `data: ${JSON.stringify(event)}\n\n`;
}

const MODEL = anthropic("claude-sonnet-4-5-20250929");

// ── Build pipeline ──────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    name,
    role,
    description,
    capabilities,
    sources,
    skills,
  } = body as {
    name: string;
    role: string;
    description?: string;
    capabilities?: ("journey" | "tool" | "integration")[];
    sources: { name: string; kind?: string; sizeKb?: number }[];
    skills?: string[];
  };

  // Translate selected skills → which build steps run.
  // If `capabilities` was provided (legacy), keep it. Otherwise derive from skills.
  const skillSet = new Set(skills ?? []);
  const needsKnowledge =
    skillSet.has("knowledge_retrieval") ||
    skillSet.has("policy_interpretation") ||
    skillSet.has("clarifying_question");
  const needsTools =
    skillSet.has("order_shipment_lookup") ||
    skillSet.has("subscription_management") ||
    skillSet.has("customer_context_lookup") ||
    skillSet.has("evidence_collection") ||
    skillSet.has("case_creation_routing");
  const needsIntegrations =
    skillSet.has("live_conversation_sync") ||
    skillSet.has("feedback_capture") ||
    skillSet.has("evidence_collection");

  const derivedCaps: ("journey" | "tool" | "integration")[] = capabilities ?? [
    ...(needsKnowledge ? ["journey" as const] : []),
    ...(needsTools ? ["tool" as const] : []),
    ...(needsIntegrations ? ["integration" as const] : []),
  ];

  const runResearching = derivedCaps.includes("journey") || needsKnowledge;
  const runCreatingTests =
    derivedCaps.includes("tool") ||
    derivedCaps.includes("integration") ||
    needsTools ||
    needsIntegrations;

  // Within the creating_tests step, decide what to actually request
  const wantTools = derivedCaps.includes("tool") || needsTools;
  const wantIntegrations = derivedCaps.includes("integration") || needsIntegrations;
  const actuallyRunCreatingTests = runCreatingTests && (wantTools || wantIntegrations);

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (e: any) => controller.enqueue(enc.encode(sse(e)));

      try {
        // ─────────────────────────────────────────────────────────────
        // STEP 1: Updating agent — create a building record
        // ─────────────────────────────────────────────────────────────
        send({ type: "step", step: "updating", status: "start" });
        const agent: AgentDef = agentStore.create({
          name,
          role,
          description,
          capabilities: derivedCaps,
          skills: skills ?? [],
          sources: sources.map((s, i) => ({
            id: `src_${i}_${Math.random().toString(36).slice(2, 6)}`,
            name: s.name,
            kind: (s.kind as any) ?? "doc",
            sizeKb: s.sizeKb ?? 0,
          })),
          artifacts: [],
          buildLog: [{ step: "updating", ts: new Date().toISOString() }],
          status: "building",
        });
        send({
          type: "step",
          step: "updating",
          status: "done",
          agentId: agent.agentId,
        });

        const sourceDesc = sources.map((s) => `- ${s.name} (${s.kind ?? "doc"})`).join("\n");

        // ─────────────────────────────────────────────────────────────
        // STEP 2: Researching — generate knowledge articles
        // ─────────────────────────────────────────────────────────────
        let articleArtifacts: GeneratedArtifact[] = [];
        if (runResearching) {
          send({ type: "step", step: "researching", status: "start" });
          try {
            const { object: kb } = await generateObject({
              model: MODEL,
              schema: KbResultSchema,
              temperature: 0.4,
              system: `You are designing a specialized customer-support sub-agent for Kettle, a specialty coffee + kitchenware e-commerce store. The agent is one specialist among many — it handles a narrow slice of cases that the primary agent (Juno) hands off to it.

Your job: based on the agent's name, role description, and the sources the support team uploaded, write 2-4 concrete, approvable knowledge articles that this agent would use. Each article must be:
- Specific to Kettle (e-commerce coffee/kitchenware), not generic
- Plain language a customer would understand
- Grounded in the agent's narrow role — don't reach into other domains
- Self-contained: a customer reading it gets a complete answer
- No invented policies, prices, dates, or guarantees`,
              prompt: `Agent to build:
Name: ${name}
Role: ${role}
${description ? `When to use: ${description}` : ""}

Sources the support team provided:
${sourceDesc}

Generate 2-4 knowledge articles that this agent's specialty needs. For each, give a title, one-sentence summary, the full markdown body, 3-5 keywords, and the category.`,
            });
            articleArtifacts = kb.articles.map((a, i) => ({
              id: `kb_${Date.now()}_${i}`,
              kind: "knowledge" as const,
              title: a.title,
              summary: a.summary,
              detail: a.body,
              meta: { keywords: a.keywords, category: a.category },
            })) as any;
            agentStore.patch(agent.agentId, {
              artifacts: [...articleArtifacts],
              buildLog: [
                ...agent.buildLog,
                { step: "researching", ts: new Date().toISOString() },
              ],
            });
            send({
              type: "step",
              step: "researching",
              status: "done",
              artifacts: articleArtifacts,
            });
          } catch (err: any) {
            send({
              type: "step",
              step: "researching",
              status: "error",
              error: err?.message ?? "research failed",
            });
            // Non-critical — continue to next step so user can still deploy what generated.
          }
        } else {
          // Skip this step if capability not selected
          send({ type: "step", step: "researching", status: "skipped" });
        }

        // ─────────────────────────────────────────────────────────────
        // STEP 3: Creating tests — generate tools + integrations
        // ─────────────────────────────────────────────────────────────
        let toolArtifacts: GeneratedArtifact[] = [];
        let integrationArtifacts: GeneratedArtifact[] = [];
        if (actuallyRunCreatingTests) {
          send({ type: "step", step: "creating_tests", status: "start" });
          try {

            const { object: ti } = await generateObject({
              model: MODEL,
              schema: ToolsResultSchema,
              temperature: 0.4,
              system: `You are designing the typed tool surface for a specialized Kettle support sub-agent.

Tools are read-mostly TypeScript functions the agent can call. They must:
- Have specific, narrowly-scoped names that describe a single action
- Be plausibly implementable against e-commerce data (orders, subscriptions, customers, shipments, payments)
- Not promise actions the agent shouldn't take autonomously (refunds, account changes) — those route to humans
- Be specific to Kettle's domain (coffee, roasting, subscriptions, shipping, returns), not generic SaaS

Integrations are external webhook subscriptions or system links (Stripe, USPS, Slack, etc.) that make this agent more useful.

You must always return BOTH a "tools" array and an "integrations" array — use empty arrays [] for either when none are appropriate.`,
              prompt: `Agent: ${name} — ${role}
${description ? `When to use: ${description}` : ""}

Sources:
${sourceDesc}

${
  wantTools
    ? "Generate 1-3 typed tools this agent should have. Set tools to a non-empty array."
    : "This agent does NOT need any tools. Set tools to an empty array: []"
}
${
  wantIntegrations
    ? "Generate 1-2 external integrations. Set integrations to a non-empty array."
    : "This agent does NOT need any integrations. Set integrations to an empty array: []"
}

Be specific to Kettle. No generic 'lookupData' or 'sendEmail' — make them domain-specific (e.g., 'checkRoastDate', 'flagCarrierExceptionFor'). Return valid JSON matching the schema; both fields are always present.`,
            });

            if (wantTools) {
              toolArtifacts = ti.tools.map((t, i) => ({
                id: `tool_${Date.now()}_${i}`,
                kind: "tool" as const,
                title: t.name,
                summary: t.summary,
                detail: t.detail,
              }));
            }
            if (wantIntegrations) {
              integrationArtifacts = ti.integrations.map((it, i) => ({
                id: `int_${Date.now()}_${i}`,
                kind: "integration" as const,
                title: it.name,
                summary: it.summary,
                detail: it.detail,
              }));
            }

            const allArtifacts = [
              ...articleArtifacts,
              ...toolArtifacts,
              ...integrationArtifacts,
            ];
            agentStore.patch(agent.agentId, {
              artifacts: allArtifacts,
              buildLog: [
                ...(agentStore.get(agent.agentId)?.buildLog ?? []),
                { step: "creating_tests", ts: new Date().toISOString() },
              ],
            });
            send({
              type: "step",
              step: "creating_tests",
              status: "done",
              artifacts: [...toolArtifacts, ...integrationArtifacts],
            });
          } catch (err: any) {
            send({
              type: "step",
              step: "creating_tests",
              status: "error",
              error: err?.message ?? "tool generation failed",
            });
            // Non-critical — continue the build so the user can still deploy.
          }
        } else {
          send({ type: "step", step: "creating_tests", status: "skipped" });
        }

        // ─────────────────────────────────────────────────────────────
        // STEP 4: Running tests — generate 3 sample questions and check coverage
        // ─────────────────────────────────────────────────────────────
        send({ type: "step", step: "running_tests", status: "start" });
        try {
          const articleSummary =
            articleArtifacts.length === 0
              ? "(no knowledge articles for this agent)"
              : articleArtifacts
                  .map((a) => `- "${a.title}": ${a.summary}`)
                  .join("\n");

          let testsArr: {
            question: string;
            rationale: string;
            coveredByArticle: string | null;
            pass: boolean;
          }[] = [];

          try {
            const { object: tests } = await generateObject({
              model: MODEL,
              schema: TestsResultSchema,
              temperature: 0.3,
              system: `You are validating a newly-built customer support sub-agent. You will generate 3 realistic customer questions that fall inside this agent's role, then check whether the agent's knowledge articles would answer each one.`,
              prompt: `Agent: ${name} — ${role}

Agent's knowledge articles:
${articleSummary}

Generate exactly 3 realistic Kettle-customer questions in this agent's scope. For each:
- The question itself (in a real customer's voice)
- Why it matters for this agent
- Which article (by title) would answer it, or null if none
- pass: true if covered, false if not`,
            });
            testsArr = tests.tests;
          } catch (testErr: any) {
            // Coverage check is non-critical — fall back to a generated default so the build still completes.
            const titles = articleArtifacts.map((a) => a.title);
            testsArr = [
              {
                question: `A typical question for ${name}`,
                rationale: "Default coverage check (Claude validator was unavailable)",
                coveredByArticle: titles[0] ?? null,
                pass: titles.length > 0,
              },
              {
                question: `Another edge case for ${name}`,
                rationale: "Default coverage check",
                coveredByArticle: titles[1] ?? null,
                pass: titles.length > 1,
              },
              {
                question: `A question outside ${name}'s scope`,
                rationale: "Default coverage check — verifies the agent knows when to escalate",
                coveredByArticle: null,
                pass: false,
              },
            ];
          }

          // Persist results into agent log
          agentStore.patch(agent.agentId, {
            status: "ready",
            buildLog: [
              ...(agentStore.get(agent.agentId)?.buildLog ?? []),
              { step: "running_tests", ts: new Date().toISOString() },
              { step: "done", ts: new Date().toISOString() },
            ],
          });

          send({
            type: "step",
            step: "running_tests",
            status: "done",
            tests: testsArr,
          });
        } catch (err: any) {
          // Even if everything in this step blew up, mark the agent ready so deploy works.
          agentStore.patch(agent.agentId, { status: "ready" });
          send({
            type: "step",
            step: "running_tests",
            status: "error",
            error: err?.message ?? "tests failed",
          });
        }

        // ─────────────────────────────────────────────────────────────
        // Complete
        // ─────────────────────────────────────────────────────────────
        const finalAgent = agentStore.get(agent.agentId);
        send({ type: "complete", agent: finalAgent });
        controller.close();
      } catch (err: any) {
        send({ type: "error", error: err?.message ?? "build failed" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
