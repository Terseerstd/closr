import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import { proposalContentInput, objectIdParam, validationError } from "@/lib/validation";
import { makePublicSlug } from "@/lib/publicProposal";
import { sendProposalToClient } from "@/lib/notifications";
import { getProposalQuota, quotaExceededMessage } from "@/lib/billing";
import { ownedLeadId, syncLeadWithProposal } from "@/lib/leadLinks";

// GET proposals list for authenticated user
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const proposals = await Proposal.find({ userId: session.userId }).sort({ createdAt: -1 });

    return NextResponse.json({ proposals });
  } catch (error: unknown) {
    console.error("Fetch proposals error:", error);
    return NextResponse.json({ error: "Failed to fetch proposals" }, { status: 500 });
  }
}

// POST create/save proposal
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = proposalContentInput.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const quota = await getProposalQuota(session.userId);
    if (quota.remaining <= 0) {
      return NextResponse.json({ error: quotaExceededMessage(quota.plan), upgrade: true }, { status: 402 });
    }

    const sendNow = body.send === true;
    const offerId = typeof body.offerId === "string" && objectIdParam.safeParse(body.offerId).success ? body.offerId : undefined;

    await dbConnect();
    const leadId = await ownedLeadId(session.userId, body.leadId);
    const proposal = await Proposal.create({
      ...parsed.data,
      userId: session.userId,
      offerId,
      leadId,
      publicSlug: makePublicSlug(parsed.data.clientCompany, parsed.data.clientName),
      status: sendNow ? "sent" : "draft",
      lastContactAt: sendNow ? new Date() : undefined,
    });

    await syncLeadWithProposal(proposal);

    let emailError: string | undefined;
    if (sendNow) {
      try {
        await sendProposalToClient(proposal, typeof body.message === "string" ? body.message : undefined);
      } catch (e) {
        console.error("Proposal email failed", e);
        emailError = "Proposal saved, but the email to the client failed. Copy the link and send it manually.";
      }
    }

    return NextResponse.json(
      { success: true, proposal, publicUrl: `/proposal/${proposal.publicSlug}`, emailError },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Save proposal error:", error);
    return NextResponse.json({ error: "Failed to save proposal" }, { status: 500 });
  }
}
