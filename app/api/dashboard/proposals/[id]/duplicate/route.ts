import { NextResponse } from "next/server";
import Proposal from "@/models/Proposal";
import { loadOwnedProposal } from "@/lib/ownerProposal";
import { makePublicSlug } from "@/lib/publicProposal";
import { getProposalQuota, quotaExceededMessage } from "@/lib/billing";

// POST copy a proposal's content into a new draft (new link, no signature, payment or views)
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const loaded = await loadOwnedProposal((await params).id);
    if ("response" in loaded) return loaded.response;
    const src = loaded.proposal;

    const quota = await getProposalQuota(loaded.session.userId);
    if (quota.remaining <= 0) {
      return NextResponse.json({ error: quotaExceededMessage(quota.plan), upgrade: true }, { status: 402 });
    }

    const copy = await Proposal.create({
      userId: src.userId,
      offerId: src.offerId,
      leadId: src.leadId,
      publicSlug: makePublicSlug(src.clientCompany, src.clientName),
      title: src.title.endsWith("(copy)") ? src.title : `${src.title} (copy)`,
      clientName: src.clientName,
      clientEmail: src.clientEmail,
      clientCompany: src.clientCompany,
      status: "draft",
      problemStatement: src.problemStatement,
      proposedSolution: src.proposedSolution,
      deliverables: src.deliverables,
      pricingTiers: src.pricingTiers.map((t) => ({
        name: t.name,
        price: t.price,
        billingType: t.billingType,
        description: t.description,
        features: t.features,
        recommended: t.recommended,
      })),
      roiStatement: src.roiStatement,
      nextSteps: src.nextSteps,
    });

    return NextResponse.json({ success: true, proposal: copy }, { status: 201 });
  } catch (error: unknown) {
    console.error("Duplicate proposal error:", error);
    return NextResponse.json({ error: "Failed to duplicate proposal" }, { status: 500 });
  }
}
