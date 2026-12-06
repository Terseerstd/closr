import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import dbConnect from "@/lib/db";
import { ensureHandle } from "@/lib/handle";
import LeadsClient from "./LeadsClient";

export default async function LeadsPage() {
  const { session, username, userInitials } = await requirePageSession();
  await dbConnect();

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      onLogout={logoutAction}
      activePath="/dashboard/leads"
    >
      <LeadsClient applySlug={(await ensureHandle(session.userId)) || session.userId} />
    </DashboardShell>
  );
}
