import type { Customer } from "../types";

export const customers: Customer[] = [
  {
    customerId: "kt_c_001",
    name: "Patricia Anderson",
    email: "patricia.anderson@gmail.com",
    accountStatus: "active",
    tier: "subscriber",
    joinedAt: "2024-08-12",
    lastOrderAt: "2026-06-22",
    totalOrders: 14,
    lifetimeValueUsd: 482.5,
  },
  {
    customerId: "kt_c_002",
    name: "William Anderson",
    email: "william.anderson@outlook.com",
    accountStatus: "trial",
    tier: "member",
    joinedAt: "2026-06-23",
    lastOrderAt: "2026-06-24",
    totalOrders: 1,
    lifetimeValueUsd: 38.0,
  },
  {
    customerId: "kt_c_003",
    name: "Elena Rodriguez",
    email: "elena.rodriguez@gmail.com",
    accountStatus: "active",
    tier: "vip",
    joinedAt: "2023-11-01",
    lastOrderAt: "2026-06-25",
    totalOrders: 42,
    lifetimeValueUsd: 2104.75,
  },
  {
    customerId: "kt_c_004",
    name: "guest",
    email: "guest@kettle.shop",
    accountStatus: "active",
    tier: "guest",
    joinedAt: "2026-06-25",
    totalOrders: 0,
    lifetimeValueUsd: 0,
  },
];

export function getCustomer(idOrEmail: string): Customer | null {
  const q = idOrEmail.toLowerCase();
  return (
    customers.find(
      (c) =>
        c.customerId.toLowerCase() === q ||
        c.email.toLowerCase() === q ||
        c.name.toLowerCase() === q
    ) ?? null
  );
}

export const DEFAULT_CUSTOMER_ID = "kt_c_001";
