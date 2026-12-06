import { NextResponse } from "next/server";
import { z } from "zod";
import Proposal from "@/models/Proposal";
import { proposalContentInput, validationError } from "@/lib/validation";
import { loadOwnedProposal, MANUAL_STATUSES } from "@/lib/ownerProposal";

type Ctx = { params: Promise<{ id: string }> };

// GET the full proposal for its owner (editor, PDF view)
export async function GET(_req: Request, { params }: Ctx) {
  const loaded = await loadOwnedProposal((await params).id);
  if ("response" in loaded) return loaded.response;
  return NextResponse.json({ proposal: loaded.proposal });
}

const patchInput = z.union([
  z.object({ status: z.enum(MANUAL_STATUSES) }),
  z.object({ content: proposalContentInput }),
  z.object({ followUpsStopped: z.boolean() }),
]);

// PATCH edit content (unsigned proposals only) or move between manual pipeline stages
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const loaded = await loadOwnedProposal((await params).id);
    if ("response" in loaded) return loaded.response;
    const { proposal } = loaded;

    const parsed = patchInput.safeParse(await req.json());
    if (!parsed.success) return validationError(parsed.error);

    if (proposal.signature?.signed || proposal.payment?.paid) {
      return NextResponse.json(
        { error: "Signed proposals are locked. Duplicate it to make a new version." },
        { status: 409 }
      );
    }

    if ("followUpsStopped" in parsed.data) {
      proposal.followUpsStopped = parsed.data.followUpsStopped;
    } else if ("status" in parsed.data) {
      proposal.status = parsed.data.status;
    } else {
      proposal.set(parsed.data.content);
      // Changed tiers invalidate any half-started checkout.
      if (proposal.payment?.reference) proposal.set("payment", { paid: false });
      if (proposal.selectedTierName && !parsed.data.content.pricingTiers.some((t) => t.name === proposal.selectedTierName)) {
        proposal.selectedTierName = undefined;
      }
    }

    await proposal.save();
    return NextResponse.json({ success: true, proposal });
  } catch (error: unknown) {
    console.error("Update proposal error:", error);
    return NextResponse.json({ error: "Failed to update proposal" }, { status: 500 });
  }
}

// DELETE a proposal. Signed or paid proposals are kept as records.
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const loaded = await loadOwnedProposal((await params).id);
    if ("response" in loaded) return loaded.response;
    const { proposal } = loaded;

    if (proposal.signature?.signed || proposal.payment?.paid) {
      return NextResponse.json(
        { error: "Signed or paid proposals can't be deleted; they are part of your records." },
        { status: 409 }
      );
    }

    await Proposal.deleteOne({ _id: proposal._id });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete proposal error:", error);
    return NextResponse.json({ error: "Failed to delete proposal" }, { status: 500 });
  }
}
