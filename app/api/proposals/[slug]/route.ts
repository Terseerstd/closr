import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import { getSession } from "@/lib/auth";
import { getClientIp, rateLimit, FIFTEEN_MINUTES } from "@/lib/rateLimit";
import { toPublicProposal, recordProposalView, hashProposalTerms } from "@/lib/publicProposal";
import { getPayableTier } from "@/lib/proposalPayments";
import { notifyOwnerOfProposalEvent } from "@/lib/notifications";

const MAX_SIGNATURE_BYTES = 300 * 1024;

// GET public proposal by slug (client-safe fields only)
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    await dbConnect();

    const proposal = await Proposal.findOne({ publicSlug: slug });
    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const viewer = await getSession();
    if (proposal.status === "draft" && viewer?.userId !== String(proposal.userId)) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (await recordProposalView(proposal, viewer)) {
      notifyOwnerOfProposalEvent(proposal, "viewed").catch((e) => console.error("View notification failed", e));
    }

    return NextResponse.json({ proposal: toPublicProposal(proposal) });
  } catch (error: unknown) {
    console.error("Fetch proposal by slug error:", error);
    return NextResponse.json({ error: "Failed to fetch proposal" }, { status: 500 });
  }
}

// POST sign the public proposal and lock in the selected tier.
// Payment is started via /api/proposals/[slug]/pay and confirmed by Paystack.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const ip = getClientIp(req);
    const limited = rateLimit(`sign:${ip}:${slug}`, 10, FIFTEEN_MINUTES);
    if (limited) return limited;

    const body = await req.json();
    if (body.action !== "sign") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const signedByName = typeof body.signedByName === "string" ? body.signedByName.trim() : "";
    const signatureDataUrl = typeof body.signatureDataUrl === "string" ? body.signatureDataUrl : "";

    if (!signedByName || signedByName.length > 120) {
      return NextResponse.json({ error: "Please enter your full legal name" }, { status: 400 });
    }
    if (!signatureDataUrl.startsWith("data:image/png;base64,") || signatureDataUrl.length > MAX_SIGNATURE_BYTES) {
      return NextResponse.json({ error: "Please draw your signature in the signature pad" }, { status: 400 });
    }

    await dbConnect();
    const proposal = await Proposal.findOne({ publicSlug: slug });
    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    if (proposal.signature?.signed) {
      return NextResponse.json({ error: "This proposal has already been signed" }, { status: 409 });
    }
    if (proposal.status === "draft") {
      return NextResponse.json({ error: "This proposal has not been sent yet" }, { status: 400 });
    }

    if (body.selectedTierName && !proposal.pricingTiers?.some((t: { name: string }) => t.name === body.selectedTierName)) {
      return NextResponse.json({ error: "Unknown pricing tier" }, { status: 400 });
    }
    const tierName = body.selectedTierName || getPayableTier(proposal)?.name || "";

    // Conditional update so two simultaneous signings can't both succeed.
    const updated = await Proposal.findOneAndUpdate(
      { _id: proposal._id, "signature.signed": { $ne: true } },
      {
        $set: {
          selectedTierName: tierName,
          status: "signed",
          signature: {
            signed: true,
            signedAt: new Date(),
            signedByName,
            signatureDataUrl,
            ipAddress: ip,
            userAgent: (req.headers.get("user-agent") || "").slice(0, 300),
            contentHash: hashProposalTerms(proposal, tierName),
          },
        },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "This proposal has already been signed" }, { status: 409 });
    }

    notifyOwnerOfProposalEvent(updated, "signed").catch((e) => console.error("Sign notification failed", e));

    return NextResponse.json({
      success: true,
      message: "Proposal signed successfully!",
      proposal: toPublicProposal(updated),
    });
  } catch (error: unknown) {
    console.error("Sign proposal error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
