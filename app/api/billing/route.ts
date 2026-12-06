import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession } from "@/lib/auth";
import { getProposalQuota } from "@/lib/billing";
import { PLANS, PAID_PLAN_IDS, paystackPlanCode } from "@/lib/plans";
import { fetchPlan } from "@/lib/paystack";

// GET current plan, usage and the plans available to buy
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const user = await User.findById(session.userId).select("subscription");
  const quota = await getProposalQuota(session.userId);

  const plans = await Promise.all(
    (["free", ...PAID_PLAN_IDS] as const).map(async (id) => {
      const def = PLANS[id];
      const code = paystackPlanCode(id);
      let price: { amount: number; currency: string; interval: string } | null = null;
      if (code) {
        try {
          const p = await fetchPlan(code);
          price = { amount: p.amount / 100, currency: p.currency, interval: p.interval };
        } catch (e) {
          console.warn(`[billing] Could not load Paystack plan ${code}`, e);
        }
      }
      return {
        id,
        name: def.name,
        features: def.features,
        proposalsPerMonth: Number.isFinite(def.proposalsPerMonth) ? def.proposalsPerMonth : null,
        price,
        available: id === "free" || Boolean(price),
      };
    })
  );

  return NextResponse.json({
    current: {
      plan: quota.plan.id,
      status: user?.subscription?.status || null,
      nextPaymentDate: user?.subscription?.nextPaymentDate || null,
      canManageCard: Boolean(user?.subscription?.subscriptionCode),
    },
    usage: {
      used: quota.used,
      limit: Number.isFinite(quota.plan.proposalsPerMonth) ? quota.plan.proposalsPerMonth : null,
    },
    plans,
  });
}
