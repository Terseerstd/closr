import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import { initializeTransaction, PAYSTACK_CURRENCY } from "@/lib/paystack";
import { getPayableTier } from "@/lib/proposalPayments";

// POST start a Paystack checkout for a signed proposal.
// The amount always comes from the stored proposal, never from the request.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    await dbConnect();

    const proposal = await Proposal.findOne({ publicSlug: slug });
    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    if (proposal.payment?.paid) {
      return NextResponse.json({ error: "This proposal has already been paid" }, { status: 409 });
    }
    if (!proposal.signature?.signed) {
      return NextResponse.json({ error: "Please sign the proposal before paying" }, { status: 400 });
    }

    const tier = getPayableTier(proposal);
    if (!tier || !(tier.price > 0)) {
      return NextResponse.json({ error: "This proposal has no payable amount" }, { status: 400 });
    }

    const reference = `closr_${proposal._id}_${crypto.randomBytes(6).toString("hex")}`;
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin).replace(/\/$/, "");

    const tx = await initializeTransaction({
      email: proposal.clientEmail,
      amount: tier.price,
      reference,
      callbackUrl: `${appUrl}/proposal/${slug}`,
      metadata: {
        proposalId: String(proposal._id),
        proposalSlug: slug,
        tierName: tier.name,
      },
    });

    proposal.set("payment", {
      paid: false,
      amount: tier.price,
      currency: PAYSTACK_CURRENCY,
      provider: "paystack",
      reference: tx.reference,
    });
    await proposal.save();

    return NextResponse.json({ authorizationUrl: tx.authorization_url, reference: tx.reference });
  } catch (error: unknown) {
    console.error("Paystack initialize error:", error);
    const message = error instanceof Error ? error.message : "Failed to start payment";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
