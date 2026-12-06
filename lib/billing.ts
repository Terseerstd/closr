import dbConnect from "@/lib/db";
import User from "@/models/User";
import Proposal from "@/models/Proposal";
import { effectivePlan, planIdForPaystackCode, startOfMonth, PlanDef, SubscriptionStatus, PAID_PLAN_IDS } from "@/lib/plans";
import { listSubscriptions, disableSubscription, PaystackSubscription, PaystackTransaction } from "@/lib/paystack";

export const SUBSCRIPTION_REF_PREFIX = "closrsub_";

function normalizeStatus(status: string | undefined): SubscriptionStatus | undefined {
  const allowed: SubscriptionStatus[] = ["active", "non-renewing", "attention", "cancelled", "completed"];
  return allowed.includes(status as SubscriptionStatus) ? (status as SubscriptionStatus) : undefined;
}

/** Copies a Paystack subscription onto the matching user (found by customer code or email). */
export async function applySubscription(sub: PaystackSubscription, overrideStatus?: SubscriptionStatus) {
  await dbConnect();
  const plan = planIdForPaystackCode(sub.plan?.plan_code);
  if (!plan) {
    console.warn(`[billing] Unknown plan code ${sub.plan?.plan_code} on ${sub.subscription_code}`);
    return null;
  }

  const user =
    (sub.customer?.customer_code && (await User.findOne({ "subscription.paystackCustomerCode": sub.customer.customer_code }))) ||
    (await User.findOne({ "subscription.subscriptionCode": sub.subscription_code })) ||
    (sub.customer?.email && (await User.findOne({ email: sub.customer.email.toLowerCase() })));
  if (!user) {
    console.warn(`[billing] No user for subscription ${sub.subscription_code}`);
    return null;
  }

  user.set("subscription", {
    ...(user.subscription || {}),
    plan,
    status: overrideStatus || normalizeStatus(sub.status) || "active",
    subscriptionCode: sub.subscription_code,
    emailToken: sub.email_token || user.subscription?.emailToken,
    paystackCustomerCode: sub.customer?.customer_code || user.subscription?.paystackCustomerCode,
    nextPaymentDate: sub.next_payment_date ? new Date(sub.next_payment_date) : user.subscription?.nextPaymentDate,
  });
  await user.save();
  return user;
}

/**
 * Called when a subscription checkout succeeds (callback redirect or charge.success webhook).
 * Records the customer, then pulls the subscription Paystack created for them.
 */
export async function confirmSubscriptionCheckout(tx: PaystackTransaction) {
  if (tx.status !== "success") return { ok: false as const, reason: `Transaction status is ${tx.status}` };

  const meta = typeof tx.metadata === "object" && tx.metadata ? tx.metadata : {};
  const userId = typeof meta.userId === "string" ? meta.userId : null;
  const planCode = typeof tx.plan === "object" && tx.plan ? tx.plan.plan_code : typeof tx.plan === "string" ? tx.plan : null;
  const metaPlan = PAID_PLAN_IDS.find((id) => id === meta.plan) || null;
  const plan = planIdForPaystackCode(planCode) || metaPlan;

  await dbConnect();
  const user = userId ? await User.findById(userId) : null;
  if (!user) return { ok: false as const, reason: "No user for this subscription payment" };

  const sub = user.subscription || {};
  const previous = sub.subscriptionCode && sub.emailToken ? { code: sub.subscriptionCode, token: sub.emailToken } : null;
  user.set("subscription", {
    ...sub,
    plan: plan || sub.plan,
    status: "active",
    paystackCustomerCode: tx.customer?.customer_code || sub.paystackCustomerCode,
    paystackCustomerId: tx.customer?.id || sub.paystackCustomerId,
    // Until the subscription details arrive, grant one month from now.
    nextPaymentDate:
      sub.nextPaymentDate && new Date(sub.nextPaymentDate) > new Date()
        ? sub.nextPaymentDate
        : new Date(Date.now() + 31 * 24 * 60 * 60 * 1000),
  });
  await user.save();

  // Fetch the subscription record (code + email token are needed to cancel later).
  if (tx.customer?.id) {
    try {
      const subs = await listSubscriptions(tx.customer.id);
      const match = subs
        .filter((s) => s.plan?.plan_code === planCode && s.status === "active")
        .sort((a, b) => b.id - a.id)[0];
      if (match) {
        await applySubscription({ ...match, customer: { ...match.customer, customer_code: tx.customer.customer_code } });
        // Plan change: stop billing the old subscription.
        if (previous && previous.code !== match.subscription_code) {
          await disableSubscription(previous.code, previous.token).catch((e) =>
            console.error(`[billing] Could not disable previous subscription ${previous.code}`, e)
          );
        }
      }
    } catch (e) {
      console.warn("[billing] Could not list subscriptions yet; the subscription.create webhook will fill it in", e);
    }
  }
  return { ok: true as const };
}

/** Proposal quota for the current calendar month. */
export async function getProposalQuota(userId: string): Promise<{ plan: PlanDef; used: number; remaining: number }> {
  await dbConnect();
  const user = await User.findById(userId).select("subscription");
  const plan = effectivePlan(user?.subscription);
  const used = await Proposal.countDocuments({ userId, createdAt: { $gte: startOfMonth() } });
  return { plan, used, remaining: Math.max(0, plan.proposalsPerMonth - used) };
}

export function quotaExceededMessage(plan: PlanDef) {
  return `You've used all ${plan.proposalsPerMonth} proposals on the ${plan.name} plan this month. Upgrade in Billing for more.`;
}

/** Renewal charges carry no metadata: refresh the customer's subscription from Paystack. */
export async function refreshSubscriptionsForCustomer(customerId: number | undefined, customerCode?: string) {
  if (!customerId) return;
  const subs = await listSubscriptions(customerId);
  for (const sub of subs.filter((s) => s.status === "active" || s.status === "non-renewing")) {
    await applySubscription({ ...sub, customer: { ...sub.customer, customer_code: customerCode || sub.customer?.customer_code } });
  }
}

/** Marks a subscription whose renewal payment failed. */
export async function markSubscriptionAttention(subscriptionCode: string | undefined) {
  if (!subscriptionCode) return;
  await dbConnect();
  await User.updateOne({ "subscription.subscriptionCode": subscriptionCode }, { $set: { "subscription.status": "attention" } });
}
