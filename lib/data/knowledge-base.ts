import type { KnowledgeArticle } from "../types";
import { loadRestore, schedulePersist } from "./persistence";

// Approved knowledge base for Kettle support.
// Categories are mapped onto the internal Category enum used across the app:
//   delivery        → shipping_issue
//   subscription    → subscription_cancellation
//   billing         → payment_problem
//   coffee_guidance → product_question
//   returns_quality → refund_request
const seedArticles: KnowledgeArticle[] = [
  {
    articleId: "KB-101",
    title: "When Your Coffee Will Roast, Ship, and Arrive",
    category: "shipping_issue",
    status: "approved",
    source: "help_center",
    lastReviewed: "2026-06-20",
    keywords: [
      "shipment",
      "ship date",
      "roast date",
      "tracking",
      "carrier",
      "when will my coffee ship",
      "where is my order",
      "track my coffee",
    ],
    owner: "ops@kettle.shop",
    usageCount: 0,
    excerpt:
      "Kettle roasts subscription coffee close to its shipment date. Your order page shows the confirmed roast, shipment, and carrier-tracking details.",
    body: `Kettle roasts subscription coffee close to its shipment date so your beans arrive fresh.

You can find your upcoming roast date, ship date, and tracking details in Your Account under Orders. Once your order is handed to the carrier, tracking may take up to 24 hours to show movement.

Your next shipment date depends on your subscription cadence and the address on file. If you need to make a change, please do so before the change cutoff shown in Your Account.`,
    escalationGuidance:
      "Escalate when carrier tracking shows a delivery exception, the customer reports a missing package, or order data is unavailable.",
    suggestedCustomerQuestions: [
      "When will my next coffee shipment ship?",
      "Has my coffee been roasted yet?",
      "Where is my order?",
      "How do I track my coffee?",
    ],
  },
  {
    articleId: "KB-102",
    title: "How to Skip or Pause an Upcoming Coffee Shipment",
    category: "subscription_cancellation",
    status: "approved",
    source: "help_center",
    lastReviewed: "2026-06-20",
    keywords: [
      "skip",
      "pause",
      "skip shipment",
      "pause subscription",
      "stop deliveries",
      "vacation hold",
      "cutoff",
      "delay shipment",
    ],
    owner: "subscriptions@kettle.shop",
    usageCount: 0,
    excerpt:
      "Subscribers can skip one shipment or pause future shipments from their subscription settings before the order cutoff.",
    body: `You can skip an upcoming shipment or pause your subscription from Your Account.

To skip one shipment:
1. Open Your Account.
2. Select your active subscription.
3. Choose Skip next shipment.
4. Review the next roast and shipment date, then confirm.

To pause:
1. Open Your Account.
2. Select your subscription.
3. Choose Pause subscription.
4. Select when you would like shipments to resume.

Changes must be made before the change cutoff shown on your subscription. Once an order has entered roasting or shipment preparation, we may not be able to change it automatically.`,
    escalationGuidance:
      "Escalate if the cutoff has passed, the customer needs an exception, or the subscription cannot be found.",
    suggestedCustomerQuestions: [
      "Can I skip next week's shipment?",
      "I am traveling. Can I pause my subscription?",
      "How do I stop deliveries for a month?",
    ],
  },
  {
    articleId: "KB-103",
    title: "Change Your Coffee, Grind, Bag Size, or Delivery Frequency",
    category: "subscription_cancellation",
    status: "approved",
    source: "help_center",
    lastReviewed: "2026-06-20",
    keywords: [
      "change roast",
      "change coffee",
      "change grind",
      "switch to monthly",
      "biweekly",
      "weekly",
      "bag size",
      "whole bean",
      "ground coffee",
      "delivery frequency",
      "cadence",
    ],
    owner: "subscriptions@kettle.shop",
    usageCount: 0,
    excerpt:
      "Update your coffee selection, grind preference, bag size, quantity, or delivery cadence from Your Account before the change cutoff.",
    body: `You can update your subscription preferences from Your Account.

Available changes include:
- Coffee selection or roast preference
- Whole bean or ground coffee
- Grind size
- Bag size and quantity
- Weekly, every-two-weeks, or monthly delivery cadence

To make a change:
1. Open Your Account.
2. Select your subscription.
3. Choose Edit subscription.
4. Update your preferences and save.

Your updated preferences apply to the next eligible shipment. The page will show the change cutoff for your next order.`,
    escalationGuidance:
      "Escalate if the requested change is after the cutoff, the customer reports an incorrect delivered order, or the requested option is unavailable.",
    suggestedCustomerQuestions: [
      "Can I switch from every two weeks to monthly?",
      "How do I change from dark roast to medium roast?",
      "Can I get whole bean instead of ground coffee?",
      "How do I change my bag size?",
    ],
  },
  {
    articleId: "KB-104",
    title: "How to Store Coffee Beans for Freshness",
    category: "product_question",
    status: "approved",
    source: "product_guide",
    lastReviewed: "2026-06-20",
    keywords: [
      "store coffee",
      "storage",
      "store beans",
      "keep coffee fresh",
      "fridge",
      "freezer",
      "airtight",
      "freshness",
      "container",
      "how long do beans last",
    ],
    owner: "product@kettle.shop",
    usageCount: 0,
    excerpt:
      "Keep coffee beans in an airtight container in a cool, dark place. Avoid the refrigerator and freezer for everyday storage.",
    body: `For the best flavor, keep your coffee beans in their original resealable bag or an airtight container.

Store coffee in a cool, dark, dry place away from direct sunlight, heat, moisture, and strong odors. A pantry or closed cupboard is usually ideal.

Avoid storing everyday coffee in the refrigerator or freezer. Frequent temperature changes can introduce moisture and affect flavor.

For the freshest cup, grind whole beans just before brewing and enjoy opened coffee within about two to three weeks.`,
    escalationGuidance:
      "Escalate allergen, food-safety, contamination, or product-quality complaints. Do not make medical claims.",
    suggestedCustomerQuestions: [
      "How should I store my coffee beans?",
      "Should I put coffee in the fridge?",
      "How long do coffee beans stay fresh?",
      "What container should I use for coffee?",
    ],
  },
  {
    articleId: "KB-105",
    title: "Choosing a Grind Size for Your Brewing Method",
    category: "product_question",
    status: "approved",
    source: "product_guide",
    lastReviewed: "2026-06-20",
    keywords: [
      "grind size",
      "espresso grind",
      "french press grind",
      "pour over",
      "drip coffee",
      "moka pot",
      "cold brew",
      "coarse",
      "fine",
      "medium",
      "whole bean vs ground",
    ],
    owner: "product@kettle.shop",
    usageCount: 0,
    excerpt:
      "Choose espresso for espresso machines, fine for moka pots, medium for drip coffee, medium-fine for pour-over, and coarse for French press or cold brew.",
    body: `The right grind depends on how you brew.

- Espresso machine: espresso grind
- Moka pot: fine grind
- Drip coffee maker: medium grind
- Pour-over: medium-fine grind
- French press: coarse grind
- Cold brew: coarse grind

Whole bean is the best choice if you have a grinder and want maximum flexibility. If you choose ground coffee, select the brewing method you use most often.

If you are unsure, medium grind works well for many standard drip coffee makers.`,
    escalationGuidance:
      "Escalate if the customer asks about allergens, ingredients, health effects, or a product-specific issue not covered by approved product information.",
    suggestedCustomerQuestions: [
      "What grind should I choose for a French press?",
      "Which coffee should I buy for espresso?",
      "Should I order whole bean or ground?",
      "What grind works for pour-over?",
    ],
  },
  {
    articleId: "KB-106",
    title: "What to Do if Your Order Shows Delivered but Is Missing",
    category: "shipping_issue",
    status: "approved",
    source: "policy",
    lastReviewed: "2026-06-20",
    keywords: [
      "missing package",
      "delivered but not received",
      "lost order",
      "no coffee",
      "package never arrived",
      "out of beans",
      "carrier",
    ],
    owner: "ops@kettle.shop",
    usageCount: 0,
    excerpt:
      "Check the delivery location, household members, and carrier details first. If the package is still missing, contact Kettle Support for review.",
    body: `If your tracking says delivered but you cannot find your coffee, please first check:

1. Around your delivery location, mailbox, front desk, or parcel locker.
2. With household members, neighbors, or building staff.
3. The carrier tracking page for delivery notes or a photo.
4. Whether the package was delivered within the last 24 hours, as some carriers mark deliveries early.

If you still cannot locate your order, contact Kettle Support with your order number. Our team will review the delivery details and next steps with you.`,
    escalationGuidance:
      "Always create a support case after basic delivery-location guidance. Do not promise a replacement, refund, or carrier outcome.",
    suggestedCustomerQuestions: [
      "My coffee says delivered but never arrived.",
      "I cannot find my package.",
      "The tracking says delivered but I am out of beans.",
    ],
  },
  {
    articleId: "KB-107",
    title: "Damaged, Incorrect, or Unsatisfactory Coffee Orders",
    category: "refund_request",
    status: "approved",
    source: "policy",
    lastReviewed: "2026-06-20",
    keywords: [
      "damaged bag",
      "wrong coffee",
      "wrong roast",
      "missing item",
      "stale",
      "unsealed",
      "quality issue",
      "broken",
    ],
    owner: "support@kettle.shop",
    usageCount: 0,
    excerpt:
      "If your coffee arrived damaged, incorrect, unsealed, or does not meet expectations, contact support with your order number and a photo when possible.",
    body: `We want your coffee to arrive in good condition.

Please contact Kettle Support if:
- Your bag arrived damaged or unsealed.
- You received the wrong coffee, grind, or item.
- An item is missing from your order.
- The coffee appears stale or does not meet expectations.

Include your order number and, when possible, a clear photo of the product and packaging. This helps our team review the issue quickly.

A support specialist will review the order and determine the appropriate next step.`,
    escalationGuidance:
      "Always escalate for replacement, refund, credit, contamination, or food-safety decisions. Never promise an outcome before review.",
    suggestedCustomerQuestions: [
      "My coffee bag arrived damaged.",
      "I received the wrong roast.",
      "My order is missing an item.",
      "My coffee tastes stale.",
    ],
  },
  {
    articleId: "KB-108",
    title: "Billing Dates, Payment Failures, and Subscription Renewals",
    category: "payment_problem",
    status: "approved",
    source: "policy",
    lastReviewed: "2026-06-20",
    keywords: [
      "billing",
      "charged",
      "renewal",
      "payment failed",
      "card declined",
      "double charge",
      "next charge",
      "subscription charge",
    ],
    owner: "payments@kettle.shop",
    usageCount: 0,
    excerpt:
      "Subscription charges are tied to your upcoming shipment. Update a declined card in Your Account before the next order cutoff.",
    body: `Kettle charges your saved payment method for an upcoming subscription shipment according to your selected delivery cadence.

You can review your next charge date, order total, and saved payment method in Your Account.

If a payment fails:
1. Open Your Account.
2. Update your payment method.
3. Confirm that your billing address is correct.
4. Save your changes before the next order cutoff.

If you do not recognize a charge, believe you were charged twice, or need a refund, contact Kettle Support so a specialist can review the details.`,
    escalationGuidance:
      "Always escalate duplicate charges, payment disputes, fraud concerns, refund requests, and unexpected-renewal disputes.",
    suggestedCustomerQuestions: [
      "Why was I charged today?",
      "My card was declined.",
      "When will I be charged for coffee?",
      "I was charged twice.",
    ],
  },
  {
    articleId: "KB-109",
    title: "Kettle Refund, Replacement, and Cancellation Requests",
    category: "refund_request",
    status: "approved",
    source: "policy",
    lastReviewed: "2026-06-20",
    keywords: [
      "refund",
      "replacement",
      "cancel subscription",
      "unwanted renewal",
      "money back",
      "credit",
      "cancellation",
      "policy exception",
    ],
    owner: "support@kettle.shop",
    usageCount: 0,
    excerpt:
      "Kettle Support reviews refund and replacement requests case by case using the order details and applicable policy.",
    body: `If you would like to request a refund, replacement, or cancellation, please contact Kettle Support with your order or subscription details.

For order-quality and delivery issues, include your order number and photos when relevant. For subscription cancellations, you can manage your subscription in Your Account before the next order cutoff.

A support specialist will review the request and confirm the available options. Kettle does not guarantee refunds, replacements, credits, or exceptions before that review is complete.`,
    escalationGuidance:
      "Always escalate refund, replacement, credit, cancellation dispute, and policy-exception requests.",
    suggestedCustomerQuestions: [
      "Can I get a refund?",
      "Can you send a replacement?",
      "I want to cancel my subscription.",
      "I did not mean to renew.",
    ],
  },
  {
    articleId: "KB-110",
    title: "Coffee Ingredients, Allergens, and Food-Safety Concerns",
    category: "refund_request",
    status: "approved",
    source: "policy",
    lastReviewed: "2026-06-20",
    keywords: [
      "allergen",
      "ingredients",
      "nuts",
      "dairy",
      "gluten",
      "food safety",
      "contamination",
      "foreign object",
      "got sick",
      "smells strange",
    ],
    owner: "safety@kettle.shop",
    usageCount: 0,
    excerpt:
      "For allergen, contamination, illness, foreign-object, or packaging-safety concerns, contact Kettle Support immediately so the team can review the order.",
    body: `Kettle takes food-safety concerns seriously.

Please contact Kettle Support right away if you have a question about:
- Allergens or ingredient exposure
- A foreign object
- Damaged or compromised packaging
- An unusual smell, appearance, or possible contamination
- A health concern related to a Kettle product

Please include your order number, product name, roast date if available, and photos of the packaging or product when possible. A specialist will review the details with you.

Juno cannot assess medical concerns or make food-safety determinations in chat.`,
    escalationGuidance:
      "Always create a high-priority support case. Do not provide medical advice, reassure without evidence, or make product-safety determinations.",
    suggestedCustomerQuestions: [
      "Does this coffee contain nuts?",
      "The bag smells strange.",
      "I found something in my coffee.",
      "I got sick after drinking this coffee.",
    ],
  },
];

class KnowledgeStore {
  private articles: KnowledgeArticle[];
  constructor() {
    const restore = loadRestore();
    if (restore?.knowledge && Array.isArray(restore.knowledge) && restore.knowledge.length > 0) {
      this.articles = restore.knowledge as KnowledgeArticle[];
    } else {
      this.articles = seedArticles.map((a) => ({ ...a }));
    }
  }
  list(): KnowledgeArticle[] {
    return [...this.articles];
  }
  approved(): KnowledgeArticle[] {
    return this.articles.filter((a) => a.status === "approved");
  }
  get(id: string): KnowledgeArticle | null {
    return this.articles.find((a) => a.articleId === id) ?? null;
  }
  add(a: KnowledgeArticle) {
    this.articles.push(a);
    schedulePersist();
  }
  patch(id: string, p: Partial<KnowledgeArticle>): KnowledgeArticle | null {
    const idx = this.articles.findIndex((a) => a.articleId === id);
    if (idx < 0) return null;
    this.articles[idx] = { ...this.articles[idx], ...p };
    schedulePersist();
    return this.articles[idx];
  }
  incrementUsage(ids: string[]) {
    if (ids.length === 0) return;
    for (const id of ids) {
      const idx = this.articles.findIndex((a) => a.articleId === id);
      if (idx >= 0) {
        this.articles[idx] = {
          ...this.articles[idx],
          usageCount: (this.articles[idx].usageCount ?? 0) + 1,
        };
      }
    }
    schedulePersist();
  }
}

declare global {
  var __KETTLE_KB__: KnowledgeStore | undefined;
}

export const knowledgeStore =
  globalThis.__KETTLE_KB__ ?? (globalThis.__KETTLE_KB__ = new KnowledgeStore());

// Backwards-compatible export
export const knowledgeBase = knowledgeStore.list();

export function searchApprovedKnowledge(
  query: string,
  category?: string
): KnowledgeArticle[] {
  const q = query.toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  const candidates = knowledgeStore.approved();
  const filtered = category ? candidates.filter((a) => a.category === category) : candidates;
  const scored = filtered.map((a) => {
    let score = 0;
    for (const t of tokens) {
      if (a.title.toLowerCase().includes(t)) score += 3;
      if (a.keywords.some((k) => k.includes(t) || t.includes(k))) score += 2;
      if (a.body.toLowerCase().includes(t)) score += 1;
      // Strong signal: a customer phrasing matches one of the suggested questions
      if (
        a.suggestedCustomerQuestions?.some((sq) =>
          sq.toLowerCase().includes(t)
        )
      ) {
        score += 2;
      }
    }
    return { article: a, score };
  });
  const top = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.article);
  knowledgeStore.incrementUsage(top.map((a) => a.articleId));
  return top;
}

