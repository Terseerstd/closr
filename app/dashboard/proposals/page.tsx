import mongoose from "mongoose";
import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import dbConnect from "@/lib/db";
import Lead from "@/models/Lead";
import { leadToProposalPrefill } from "@/lib/leadPrefill";
import ProposalGeneratorClient from "./ProposalGeneratorClient";

export const metadata = { title: "Proposals" };

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  const { session, username, userInitials } = await requirePageSession();
  const { lead: leadId } = await searchParams;

  let prefill = null;
  if (leadId && mongoose.isValidObjectId(leadId)) {
    await dbConnect();
    const lead = await Lead.findOne({ _id: leadId, userId: session.userId });
    if (lead) prefill = leadToProposalPrefill(lead);
  }

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      activePath="/dashboard/proposals"
      onLogout={logoutAction}
    >
      <ProposalGeneratorClient key={prefill?.leadId || "blank"} prefill={prefill} />
    </DashboardShell>
  );
}
