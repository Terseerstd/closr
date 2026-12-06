import mongoose from "mongoose";
import { notFound } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import dbConnect from "@/lib/db";
import Lead from "@/models/Lead";
import LeadDetailClient, { LeadDetail } from "./LeadDetailClient";

export const metadata = { title: "Call prep" };

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, username, userInitials } = await requirePageSession();
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  await dbConnect();
  const lead = await Lead.findOne({ _id: id, userId: session.userId }).lean();
  if (!lead) notFound();

  return (
    <DashboardShell username={username} userInitials={userInitials} onLogout={logoutAction} activePath="/dashboard/leads">
      <LeadDetailClient initialLead={JSON.parse(JSON.stringify(lead)) as LeadDetail} />
    </DashboardShell>
  );
}
