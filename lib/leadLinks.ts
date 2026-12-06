import mongoose from "mongoose";
import Lead from "@/models/Lead";

/** Returns the lead id if it's a valid id belonging to this user, else undefined. */
export async function ownedLeadId(userId: string, leadId: unknown): Promise<string | undefined> {
  if (typeof leadId !== "string" || !mongoose.isValidObjectId(leadId)) return undefined;
  const exists = await Lead.exists({ _id: leadId, userId });
  return exists ? leadId : undefined;
}

/** Records the proposal on its lead and moves the lead to "proposal_sent" once the proposal goes out. */
export async function syncLeadWithProposal(
  proposal: { _id: unknown; leadId?: unknown; status: string },
) {
  if (!proposal.leadId) return;
  const update: Record<string, unknown> = { $addToSet: { proposalIds: proposal._id } };
  if (proposal.status !== "draft") update.$set = { status: "proposal_sent" };
  await Lead.updateOne({ _id: proposal.leadId, status: { $ne: "archived" } }, update).catch((e) =>
    console.error("[leads] Could not link proposal to lead", e)
  );
}
