import { notFound, redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import { objectIdParam } from "@/lib/validation";
import EditProposalClient from "./EditProposalClient";

export const metadata = { title: "Edit proposal" };

export default async function EditProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { session, username, userInitials } = await requirePageSession();
  if (!objectIdParam.safeParse(id).success) notFound();

  await dbConnect();
  const proposal = await Proposal.findOne({ _id: id, userId: session.userId }).lean();
  if (!proposal) notFound();
  if (proposal.signature?.signed || proposal.payment?.paid) redirect("/dashboard/proposals");

  return (
    <DashboardShell username={username} userInitials={userInitials} onLogout={logoutAction} activePath="/dashboard/proposals">
      <EditProposalClient
        id={id}
        status={proposal.status}
        publicSlug={proposal.publicSlug}
        initial={JSON.parse(JSON.stringify(proposal))}
      />
    </DashboardShell>
  );
}
