import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession } from "@/lib/auth";
import { disableSubscription } from "@/lib/paystack";

// POST cancel the subscription. Access continues until the end of the paid period.
export async function POST() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const user = await User.findById(session.userId).select("subscription");
    const sub = user?.subscription;
    if (!user || !sub?.subscriptionCode || !sub.emailToken) {
      return NextResponse.json({ error: "No active subscription to cancel." }, { status: 400 });
    }

    await disableSubscription(sub.subscriptionCode, sub.emailToken);
    user.set("subscription.status", "cancelled");
    await user.save();

    return NextResponse.json({ success: true, accessUntil: sub.nextPaymentDate || null });
  } catch (error: unknown) {
    console.error("Cancel subscription error:", error);
    return NextResponse.json({ error: "Could not cancel the subscription. Please try again." }, { status: 502 });
  }
}
