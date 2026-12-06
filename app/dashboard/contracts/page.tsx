import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import ContractsClient, { SignedProposal } from "./ContractsClient";

export const metadata = { title: "Contracts" };

export default async function ContractsPage({ searchParams }: { searchParams: Promise<{ proposal?: string }> }) {
  const { session, username, userInitials } = await requirePageSession();
  const { proposal } = await searchParams;

  await dbConnect();
  const signed = await Proposal.find({ userId: session.userId, "signature.signed": true })
    .select("title clientName clientCompany selectedTierName signature.signedAt")
    .sort({ "signature.signedAt": -1 })
    .lean();

  const proposals: SignedProposal[] = signed.map((p) => ({
    _id: String(p._id),
    title: p.title,
    clientName: p.clientName,
    clientCompany: p.clientCompany,
  }));

  return (
    <DashboardShell username={username} userInitials={userInitials} onLogout={logoutAction} activePath="/dashboard/contracts">
      <ContractsClient signedProposals={proposals} initialProposalId={proposal} defaultSigner={session.name} />
    </DashboardShell>
  );
}
