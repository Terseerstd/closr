import { NextResponse } from "next/server";
import { loadOwnedProposal } from "@/lib/ownerProposal";
import { sendProposalToClient } from "@/lib/notifications";
import { rateLimit } from "@/lib/rateLimit";
import { syncLeadWithProposal } from "@/lib/leadLinks";

// POST email the proposal link to the client (also used for reminders)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const loaded = await loadOwnedProposal((await params).id);
    if ("response" in loaded) return loaded.response;
    const { proposal, session } = loaded;

    const limited = rateLimit(`send:${session.userId}:${proposal._id}`, 5, 60 * 60 * 1000);
    if (limited) return limited;

    if (proposal.payment?.paid) {
      return NextResponse.json({ error: "This proposal is already paid." }, { status: 409 });
    }

    const body = await req.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.slice(0, 2000) : undefined;

    await sendProposalToClient(proposal, message);

    if (proposal.status === "draft") proposal.status = "sent";
    proposal.lastContactAt = new Date();
    await proposal.save();
    await syncLeadWithProposal(proposal);

    return NextResponse.json({ success: true, proposal });
  } catch (error: unknown) {
    console.error("Send proposal error:", error);
    return NextResponse.json({ error: "Failed to send the proposal email" }, { status: 500 });
  }
}
