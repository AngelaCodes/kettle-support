import type { Subscription } from "../types";

export const subscriptions: Subscription[] = [
  {
    subscriptionId: "kt_sub_001",
    customerId: "kt_c_001",
    status: "active",
    planName: "Weekend Ritual",
    cadence: "biweekly",
    roastLevel: "medium",
    format: "whole_bean",
    bagSizeOz: 12,
    quantity: 1,
    nextRoastAt: "2026-06-28",
    nextShipmentAt: "2026-07-01",
    currentPeriodStart: "2026-06-15",
    currentPeriodEnd: "2026-07-01",
    pendingActivation: true,
  },
  {
    subscriptionId: "kt_sub_002",
    customerId: "kt_c_002",
    status: "trial",
    planName: "First Pour Trial",
    cadence: "monthly",
    roastLevel: "medium",
    format: "ground",
    grindSize: "pour_over",
    bagSizeOz: 12,
    quantity: 1,
    nextRoastAt: "2026-07-05",
    nextShipmentAt: "2026-07-07",
    currentPeriodStart: "2026-06-23",
    currentPeriodEnd: "2026-07-07",
  },
  {
    subscriptionId: "kt_sub_003",
    customerId: "kt_c_003",
    status: "active",
    planName: "Kettle Cellar",
    cadence: "monthly",
    roastLevel: "dark",
    format: "whole_bean",
    bagSizeOz: 12,
    quantity: 2,
    nextRoastAt: "2026-06-29",
    nextShipmentAt: "2026-07-01",
    currentPeriodStart: "2026-06-01",
    currentPeriodEnd: "2026-07-01",
  },
];

export function getSubscriptionByCustomer(customerId: string): Subscription | null {
  return subscriptions.find((s) => s.customerId === customerId) ?? null;
}
