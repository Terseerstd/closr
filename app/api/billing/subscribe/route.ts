import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession } from "@/lib/auth";
import { PAID_PLAN_IDS, PlanId, effectivePlan, paystackPlanCode } from "@/lib/plans";
import { initializeSubscription } from "@/lib/paystack";
import { SUBSCRIPTION_REF_PREFIX } from "@/lib/billing";
import { appUrl } from "@/lib/mailer";

// POST start a Paystack checkout for a paid plan
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { plan } = await req.json();
    if (!PAID_PLAN_IDS.includes(plan)) {
      return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
    }
    const planCode = paystackPlanCode(plan as PlanId);
    if (!planCode) {
      return NextResponse.json({ error: "This plan isn't available yet." }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(session.userId).select("email subscription");
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    const current = effectivePlan(user.subscription);
    if (current.id === plan && user.subscription?.status === "active") {
      return NextResponse.json({ error: `You're already on the ${current.name} plan.` }, { status: 409 });
    }

    const tx = await initializeSubscription({
      email: user.email,
      planCode,
      reference: `${SUBSCRIPTION_REF_PREFIX}${user._id}_${crypto.randomBytes(5).toString("hex")}`,
      callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL ? appUrl() : new URL(req.url).origin}/dashboard/billing`,
      metadata: { userId: String(user._id), plan, kind: "subscription" },
    });

    return NextResponse.json({ authorizationUrl: tx.authorization_url });
  } catch (error: unknown) {
    console.error("Subscribe error:", error);
    const message = error instanceof Error ? error.message : "Could not start checkout";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
