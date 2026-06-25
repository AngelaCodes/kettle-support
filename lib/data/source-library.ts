// A curated library of source artifacts a support team would plausibly
// have on hand to build agents from. Used by the agent builder UI as
// selectable cards (in addition to letting users upload custom files).

export interface SourceLibraryItem {
  id: string;
  name: string;
  kind: "transcript" | "doc" | "audio" | "spreadsheet" | "other";
  sizeKb: number;
  description: string;
  tags: string[];
}

export const SOURCE_LIBRARY: SourceLibraryItem[] = [
  {
    id: "src_returns_sop",
    name: "returns-sop-v3.pdf",
    kind: "doc",
    sizeKb: 220,
    description: "Step-by-step return process, photo evidence rules, freshness exception policy.",
    tags: ["returns", "policy", "quality"],
  },
  {
    id: "src_returns_calls",
    name: "Q2_return_calls.zip",
    kind: "transcript",
    sizeKb: 14800,
    description: "62 customer call transcripts about damaged bags, stale coffee, and wrong-coffee shipments.",
    tags: ["returns", "transcripts", "quality"],
  },
  {
    id: "src_subscription_spec",
    name: "subscription-product-spec.md",
    kind: "doc",
    sizeKb: 48,
    description: "Cadence rules, cutoff times, pause/skip/cancel mechanics for Roast Club.",
    tags: ["subscription", "policy"],
  },
  {
    id: "src_subscription_calls",
    name: "retention_calls_90day.zip",
    kind: "transcript",
    sizeKb: 9200,
    description: "Last 90 days of subscription-management calls — pauses, switches, save-the-customer flows.",
    tags: ["subscription", "transcripts"],
  },
  {
    id: "src_carrier_sop",
    name: "carrier-exception-handling.md",
    kind: "doc",
    sizeKb: 32,
    description: "How we handle 'marked delivered but missing' across USPS, UPS, and FedEx.",
    tags: ["shipping", "policy"],
  },
  {
    id: "src_brewing_guide",
    name: "brewing-guides.pdf",
    kind: "doc",
    sizeKb: 580,
    description: "Pour-over, French press, espresso, and AeroPress recipes — grind, water, ratio, time.",
    tags: ["brewing", "product"],
  },
  {
    id: "src_barista_interview",
    name: "head-roaster-interview.m4a",
    kind: "audio",
    sizeKb: 18600,
    description: "45-minute interview with Inez Park covering coffee selection, freshness, and storage.",
    tags: ["product", "brewing", "audio"],
  },
  {
    id: "src_coffee_catalog",
    name: "coffee_catalog_2026.xlsx",
    kind: "spreadsheet",
    sizeKb: 120,
    description: "Active SKUs with origin, process, roast level, tasting notes, allergen flags.",
    tags: ["product", "catalog"],
  },
  {
    id: "src_billing_sop",
    name: "billing-faq-internal.md",
    kind: "doc",
    sizeKb: 72,
    description: "Renewal timing, decline-reason translations, retry schedule, refund authority.",
    tags: ["billing", "policy"],
  },
  {
    id: "src_billing_calls",
    name: "payment_decline_calls.zip",
    kind: "transcript",
    sizeKb: 6400,
    description: "Customer calls about declines, double charges, and renewal surprise. 40 conversations.",
    tags: ["billing", "transcripts"],
  },
  {
    id: "src_safety_policy",
    name: "food-safety-allergen-policy.pdf",
    kind: "doc",
    sizeKb: 88,
    description: "Allergen disclosure rules, cross-contact policy, what to escalate immediately.",
    tags: ["safety", "policy", "quality"],
  },
  {
    id: "src_qc_log",
    name: "qc-batch-log-2026.csv",
    kind: "spreadsheet",
    sizeKb: 410,
    description: "Per-batch quality scores, roast dates, cupping notes, and any flagged anomalies.",
    tags: ["quality", "product"],
  },
];

export function getSourceLibraryItem(id: string): SourceLibraryItem | null {
  return SOURCE_LIBRARY.find((s) => s.id === id) ?? null;
}
