import type { TroubleshootingGuide } from "../types";

export const troubleshootingGuides: TroubleshootingGuide[] = [
  {
    guideId: "TG-checkout-failure",
    issueType: "checkout_failure",
    title: "Checkout / payment failure",
    steps: [
      { step: 1, instruction: "Confirm card is not expired and billing zip matches the issuer." },
      { step: 2, instruction: "Try a second card or use Apple Pay / Google Pay." },
      { step: 3, instruction: "Open checkout in a non-incognito tab with cookies enabled." },
      { step: 4, instruction: "If 3DS prompt appeared, retry and complete it before closing." },
    ],
    escalateIf:
      "Customer has retried checkout twice and is still blocked, or the order is time-sensitive (gift, event).",
  },
  {
    guideId: "TG-dashboard-access",
    issueType: "dashboard_access",
    title: "Account dashboard not visible after first order",
    steps: [
      { step: 1, instruction: "Confirm the order's email matches the signed-up email." },
      { step: 2, instruction: "Sign out and back in to refresh the session." },
      { step: 3, instruction: "Wait 15 minutes if order was just placed; activation is delayed." },
    ],
    escalateIf:
      "Dashboard still missing after 30+ minutes, or order email differs from account email.",
  },
  {
    guideId: "TG-tracking-missing",
    issueType: "tracking_missing",
    title: "No tracking number after 48 hours",
    steps: [
      { step: 1, instruction: "Check spam folder for the shipping confirmation email." },
      { step: 2, instruction: "Confirm the order status is 'shipped', not 'preparing' or 'failed'." },
    ],
    escalateIf:
      "Order status is 'failed' or order is over 72 hours old with no tracking.",
  },
];

export function getTroubleshootingGuide(issueType: string): TroubleshootingGuide | null {
  return troubleshootingGuides.find((g) => g.issueType === issueType) ?? null;
}
