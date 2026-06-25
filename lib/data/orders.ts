import type { Order } from "../types";

export const orders: Order[] = [
  {
    orderId: "KT-44218",
    customerId: "kt_c_001",
    placedAt: "2026-06-15",
    status: "delivered",
    totalUsd: 38.0,
    items: [
      { sku: "KT-COFFEE-EH-12", name: "Ethiopia Hambela — 12oz whole bean", qty: 1, priceUsd: 22.0 },
      { sku: "KT-FILTER-01", name: "V60 paper filters (100ct)", qty: 1, priceUsd: 16.0 },
    ],
    trackingNumber: "1Z999AA10123456784",
    carrier: "UPS",
    shippingAddress: "Brooklyn, NY",
    paymentStatus: "captured",
    roastDate: "2026-06-15",
    shipDate: "2026-06-18",
    deliveredDate: "2026-06-21",
  },
  {
    orderId: "KT-44102",
    customerId: "kt_c_002",
    placedAt: "2026-06-24",
    status: "placed",
    totalUsd: 38.0,
    items: [{ sku: "KT-COFFEE-CB-12", name: "Colombia Buesaco — 12oz whole bean", qty: 1, priceUsd: 38.0 }],
    shippingAddress: "Austin, TX",
    paymentStatus: "captured",
    notes: "First order. Account dashboard not yet activated.",
  },
  {
    orderId: "KT-43901",
    customerId: "kt_c_003",
    placedAt: "2026-06-25",
    status: "failed",
    totalUsd: 84.0,
    items: [
      { sku: "KT-COFFEE-CB-12", name: "Colombia Buesaco — 12oz whole bean", qty: 2, priceUsd: 38.0 },
      { sku: "KT-MUG-MATTE", name: "Matte ceramic mug", qty: 1, priceUsd: 18.0 },
    ],
    shippingAddress: "Oakland, CA",
    paymentStatus: "failed",
    notes: "Checkout failed twice today. Stripe returned card_declined on retry. Customer needs export for gift before Friday.",
  },
];

export function getOrdersByCustomer(customerId: string): Order[] {
  return orders.filter((o) => o.customerId === customerId);
}

export function getOrder(orderId: string): Order | null {
  return orders.find((o) => o.orderId.toLowerCase() === orderId.toLowerCase()) ?? null;
}
