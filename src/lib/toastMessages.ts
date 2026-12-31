// What the popup says when a change succeeds. An action that is not listed here succeeds quietly.
// Every failed change pops up with the server's reason, except the background calls in QUIET.
type Body = Record<string, unknown>;
type Rule = [method: string, path: RegExp, message: string | ((body: Body) => string)];

const RULES: Rule[] = [
  ["POST", /^\/admin\/promotions$/, (b) => (b.placement === "banner" ? "Homepage banner booked." : "The promotion has started.")],
  ["POST", /^\/vendor\/promotions$/, (b) => (b.placement === "banner" ? "Paid from your wallet. Your homepage banner is booked." : "Paid from your wallet. Your promotion has started.")],
  ["POST", /^\/admin\/promotions\/[^/]+\/publish$/, "The banner is live on the homepage."],
  ["PATCH", /^\/admin\/promotions\/[^/]+\/cancel$/, "The promotion was ended."],
  ["POST", /^\/auth\/password$/, "Your password was changed. Other devices were signed out."],
  ["POST", /^\/auth\/2fa\/enable$/, "Two-step sign-in is on. Save your backup codes."],
  ["POST", /^\/auth\/2fa\/disable$/, "Two-step sign-in is off."],
  ["PATCH", /^\/admin\/banners\/[^/]+\/theme$/, "Banner colour changed."],
  ["PATCH", /^\/admin\/banners-order$/, "Banner order saved."],
  ["PATCH", /^\/admin\/banners\/[^/]+\/active$/, (b) => (b.active ? "The banner is showing." : "The banner is hidden.")],
  ["DELETE", /^\/admin\/banners\//, "Banner removed."],
  ["POST", /^\/admin\/banners$/, "Banner added."],
  ["PUT", /^\/admin\/banners\//, "Banner saved."],
  ["POST", /^(\/admin)?\/categories$/, "Category added."],
  ["PUT", /^\/admin\/categories\//, "Category saved."],
  ["DELETE", /^\/admin\/categories\//, "Category deleted."],
  ["PATCH", /^\/admin\/customers\/[^/]+\/status$/, (b) => (b.status === "suspended" ? "Account suspended." : "Account reinstated.")],
  ["PUT", /^\/admin\/delivery-zones$/, "Delivery fees saved."],
  ["POST", /^\/admin\/orders\/[^/]+\/cancel$/, "Order cancelled."],
  ["POST", /^\/admin\/orders\/[^/]+\/refund$/, "Refund recorded."],
  ["DELETE", /^\/admin\/orders\//, "Order deleted."],
  ["POST", /^\/admin\/shipments\/[^/]+\/dispute$/, "Your decision was saved."],
  ["PATCH", /^\/(admin|vendor)\/shipments\/[^/]+\/status$/, (b) => `Order marked as ${String(b.status)}.`],
  ["PATCH", /^\/admin\/payouts\//, (b) => (b.status === "paid" ? "Payout marked as paid." : "Payout turned down. The money is back in the vendor's wallet.")],
  ["DELETE", /^\/(admin|vendor)\/products\//, "Product deleted."],
  ["PATCH", /^\/admin\/products\/[^/]+\/review$/, (b) => (b.decision === "approve" ? "Product approved. It is now live." : "Product sent back to the vendor.")],
  ["POST", /^\/(admin|vendor)\/products$/, "Product saved."],
  ["PUT", /^\/(admin|vendor)\/products\//, "Product saved."],
  ["POST", /^\/admin\/returns\//, "Return updated."],
  ["PUT", /^\/admin\/settings$/, "Settings saved."],
  ["POST", /^\/vendor\/payouts$/, "Payout requested."],
  ["PUT", /^\/vendor\/delivery$/, "Delivery settings saved."],
  ["PATCH", /^\/admin\/vendors\/[^/]+\/status$/, (b) => (b.status === "approved" ? "Vendor approved." : b.status === "suspended" ? "Vendor suspended." : "Vendor application turned down.")],
  ["PATCH", /^\/admin\/vendors\/[^/]+\/commission$/, "Commission saved."],
  ["PATCH", /^\/admin\/vendors\/[^/]+\/delivery$/, (b) => (b.locked ? "This vendor can no longer deliver themselves." : "This vendor may deliver themselves.")],
  ["PATCH", /^\/admin\/vendors\/[^/]+\/listing-review$/, "Listing checks updated."],
];

const QUIET: RegExp[] = [/^\/notifications/, /^\/vendor\/promotions\/confirm$/];

export function successMessage(method: string, path: string, body?: unknown): string | null {
  const rule = RULES.find(([m, p]) => m === method && p.test(path));
  if (!rule) return null;
  const message = rule[2];
  return typeof message === "string" ? message : message((body ?? {}) as Body);
}

export const isQuiet = (path: string) => QUIET.some((p) => p.test(path));
