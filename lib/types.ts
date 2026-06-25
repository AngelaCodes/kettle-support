export type CaseStatus = "open" | "in_progress" | "escalated" | "resolved";
export type CasePriority = "low" | "medium" | "high";
export type CaseUrgency = "low" | "medium" | "high";
export type Category =
  | "order_status"
  | "refund_request"
  | "payment_problem"
  | "login_issue"
  | "subscription_cancellation"
  | "account_suspension"
  | "product_question"
  | "shipping_issue"
  | "bug_report"
  | "other";

export interface Customer {
  customerId: string;
  name: string;
  email: string;
  accountStatus: "active" | "trial" | "suspended" | "churned";
  tier: "guest" | "member" | "subscriber" | "vip";
  joinedAt: string;
  lastOrderAt?: string;
  totalOrders: number;
  lifetimeValueUsd: number;
}

export interface Subscription {
  subscriptionId: string;
  customerId: string;
  status: "active" | "trial" | "paused" | "canceled" | "past_due";
  planName: string;
  cadence: "weekly" | "biweekly" | "monthly";
  nextShipmentAt?: string;
  nextRoastAt?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  pendingActivation?: boolean;
  // Coffee preferences — surfaced in the admin's customer snapshot panel
  roastLevel?: "light" | "medium" | "dark";
  format?: "whole_bean" | "ground";
  grindSize?: "espresso" | "drip" | "pour_over" | "french_press";
  bagSizeOz?: number;
  quantity?: number;
}

export type CustomerIdentityState = "authenticated" | "guest" | "match_pending";

export interface Order {
  orderId: string;
  customerId: string;
  placedAt: string;
  status: "placed" | "preparing" | "shipped" | "delivered" | "returned" | "failed";
  totalUsd: number;
  items: { sku: string; name: string; qty: number; priceUsd: number }[];
  trackingNumber?: string;
  carrier?: string;
  shippingAddress: string;
  paymentStatus: "captured" | "pending" | "failed" | "refunded";
  notes?: string;
  shipDate?: string;
  deliveredDate?: string;
  roastDate?: string;
}

export interface KnowledgeArticle {
  articleId: string;
  title: string;
  category: Category;
  status: "draft" | "approved" | "archived";
  source: "policy" | "product_guide" | "help_center";
  lastReviewed: string;
  keywords: string[];
  body: string;
  owner?: string;
  usageCount?: number;
  excerpt?: string;
  escalationGuidance?: string;
  suggestedCustomerQuestions?: string[];
}

export interface TroubleshootingGuide {
  guideId: string;
  issueType: string;
  title: string;
  steps: { step: number; instruction: string; expected?: string }[];
  escalateIf: string;
}

export type MessageRole = "customer" | "assistant" | "human_agent" | "system";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  ts: string;
  senderName?: string;
}

export interface AgentActivity {
  id: string;
  ts: string;
  tool: string;
  customerLabel: string;
  staffLabel: string;
  ok: boolean;
}

export type ConversationStatus = "live" | "escalated" | "resolved";

export interface Conversation {
  conversationId: string;
  customerId: string;
  customerName: string;
  status: ConversationStatus;
  messages: ChatMessage[];
  activity: AgentActivity[];
  caseId?: string;
  createdAt: string;
  updatedAt: string;
  lastCustomerMessageAt?: string;
  lastAgentMessageAt?: string;
  // Wrap-up lifecycle
  awaitingConfirmation?: boolean; // true after Maya asks "anything else?"
  wrapupAskedAt?: string; // when the wrap-up question was sent — drives the 3-min timer
  resolvedAt?: string;
  resolvedBy?: "customer" | "timeout" | "specialist";
}

export interface SupportCase {
  caseId: string;
  conversationId?: string;
  customerId: string;
  customerName: string;
  category: Category;
  priority: CasePriority;
  urgency: CaseUrgency;
  status: CaseStatus;
  summary: string;
  escalationReason: string;
  transcript: ChatMessage[];
  activity: AgentActivity[];
  aiHandoffSummary: string;
  recommendedActions: string[];
  suggestedReply: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  tags?: string[];
  source: "live" | "seeded";
  knowledgeArticleIdsUsed?: string[];
}

export interface AgentSource {
  id: string;
  name: string;
  kind: "transcript" | "doc" | "audio" | "spreadsheet" | "other";
  sizeKb: number;
}

export interface GeneratedArtifact {
  id: string;
  kind: "knowledge" | "tool" | "integration";
  title: string;
  summary: string;
  detail?: string;
}

export type AgentBuildStep =
  | "updating"
  | "researching"
  | "creating_tests"
  | "running_tests"
  | "done";

export interface AgentDef {
  agentId: string;
  name: string;
  role: string;
  status: "draft" | "building" | "ready" | "deployed" | "archived";
  capabilities: ("journey" | "tool" | "integration")[];
  sources: AgentSource[];
  artifacts: GeneratedArtifact[];
  buildLog: { step: AgentBuildStep; ts: string }[];
  createdAt: string;
  updatedAt: string;
  description?: string;
  isPrimary?: boolean;
  // Structured spec — what the support team sees when scanning the agent roster
  handles?: string[];
  toolsList?: string[];
  handoff?: string;
  skills?: string[];
}
