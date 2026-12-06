/**
 * Subscription plans, matching the public pricing page (components/Pricing.tsx).
 * Paid plans map to Paystack plans: create them in the Paystack dashboard
 * (Payments → Plans) and put their codes (PLN_...) in the env vars below.
 */
export type PlanId = "free" | "startup" | "professional" | "agency";

export interface PlanDef {
  id: PlanId;
  name: string;
  proposalsPerMonth: number; // Infinity = unlimited
  features: string[];
  paystackPlanEnv?: string;
}

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Free",
    proposalsPerMonth: 5,
    features: ["5 proposals / month", "AI offer & proposal drafts", "Lead qualification", "Paystack checkout"],
  },
  startup: {
    id: "startup",
    name: "Startup",
    proposalsPerMonth: 15,
    features: ["15 proposals / month", "Everything in Free", "Email support"],
    paystackPlanEnv: "PAYSTACK_PLAN_STARTUP",
  },
  professional: {
    id: "professional",
    name: "Professional",
    proposalsPerMonth: Infinity,
    features: ["Unlimited proposals", "Everything in Startup", "Priority support"],
    paystackPlanEnv: "PAYSTACK_PLAN_PROFESSIONAL",
  },
  agency: {
    id: "agency",
    name: "Agency",
    proposalsPerMonth: Infinity,
    features: ["Everything in Professional", "Team seats (coming soon)", "Dedicated account manager"],
    paystackPlanEnv: "PAYSTACK_PLAN_AGENCY",
  },
};

export const PAID_PLAN_IDS: PlanId[] = ["startup", "professional", "agency"];

export function paystackPlanCode(plan: PlanId): string | undefined {
  const env = PLANS[plan].paystackPlanEnv;
  return env ? process.env[env] || undefined : undefined;
}

export function planIdForPaystackCode(code: string | undefined | null): PlanId | null {
  if (!code) return null;
  return PAID_PLAN_IDS.find((id) => paystackPlanCode(id) === code) || null;
}

export type SubscriptionStatus = "active" | "non-renewing" | "attention" | "cancelled" | "completed";

export interface SubscriptionState {
  plan?: PlanId;
  status?: SubscriptionStatus;
  nextPaymentDate?: Date | string | null;
}

const GRACE_MS = 3 * 24 * 60 * 60 * 1000;

/** The plan the user is entitled to right now (falls back to Free when a subscription lapses). */
export function effectivePlan(sub: SubscriptionState | undefined | null): PlanDef {
  if (!sub?.plan || sub.plan === "free" || !PLANS[sub.plan]) return PLANS.free;

  const paidUntil = sub.nextPaymentDate ? new Date(sub.nextPaymentDate).getTime() + GRACE_MS : 0;
  const inPeriod = paidUntil > Date.now();

  switch (sub.status) {
    case "active":
    case "attention": // payment failing: keep access through the grace window while Paystack retries
    case "non-renewing":
    case "cancelled": // cancelled mid-period: access until the paid period ends
      return inPeriod ? PLANS[sub.plan] : PLANS.free;
    default:
      return PLANS.free;
  }
}

export function startOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
