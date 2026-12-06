import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession } from "@/lib/auth";
import { subscriptionManageLink } from "@/lib/paystack";

// GET a Paystack-hosted link where the user can update the card on their subscription
export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const user = await User.findById(session.userId).select("subscription");
    const code = user?.subscription?.subscriptionCode;
    if (!code) return NextResponse.json({ error: "No subscription found." }, { status: 400 });

    return NextResponse.json({ link: await subscriptionManageLink(code) });
  } catch (error: unknown) {
    console.error("Manage subscription error:", error);
    return NextResponse.json({ error: "Could not open card management." }, { status: 502 });
  }
}
