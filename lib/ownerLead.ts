import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getSession, Session } from "@/lib/auth";
import Lead, { ILead } from "@/models/Lead";

/** Loads a lead owned by the signed-in user, or returns the error response to send. */
export async function loadOwnedLead(
  id: string
): Promise<{ lead: ILead; session: Session } | { response: NextResponse }> {
  const session = await getSession();
  if (!session) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!mongoose.isValidObjectId(id)) return { response: NextResponse.json({ error: "Lead not found" }, { status: 404 }) };

  await dbConnect();
  const lead = await Lead.findOne({ _id: id, userId: session.userId });
  if (!lead) return { response: NextResponse.json({ error: "Lead not found" }, { status: 404 }) };
  return { lead, session };
}

/** Lead details for AI prompts. Applicant-written text is wrapped and marked untrusted. */
export function leadContext(lead: ILead) {
  return `<lead>
Name: ${lead.name}
Company: ${lead.company || "(not given)"}
Website: ${lead.website || "(not given)"}
Budget: ${lead.budgetRange}
Timeline: ${lead.timeline}
<application>
${lead.projectDescription}
</application>
Earlier AI qualification: score ${lead.qualificationScore}/100 (${lead.tier}). ${lead.summary || ""}
Budget fit: ${lead.budgetFitAnalysis || "-"}
Recommended angle: ${lead.recommendedOfferAngle || "-"}
</lead>`;
}
