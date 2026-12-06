import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import { getSession } from "@/lib/auth";
import { objectIdParam } from "@/lib/validation";

/**
 * Loads a proposal owned by the signed-in user.
 * Returns either { proposal, session } or { response } with the error to send.
 */
export async function loadOwnedProposal(id: string) {
  const session = await getSession();
  if (!session) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }
  if (!objectIdParam.safeParse(id).success) {
    return { response: NextResponse.json({ error: "Proposal not found" }, { status: 404 }) } as const;
  }

  await dbConnect();
  const proposal = await Proposal.findOne({ _id: id, userId: session.userId });
  if (!proposal) {
    return { response: NextResponse.json({ error: "Proposal not found" }, { status: 404 }) } as const;
  }
  return { proposal, session } as const;
}

/** Statuses the owner may set by hand (e.g. dragging on the pipeline). Signed/paid only come from the client. */
export const MANUAL_STATUSES = ["draft", "sent", "viewed"] as const;
