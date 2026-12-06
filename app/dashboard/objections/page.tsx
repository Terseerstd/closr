import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import ObjectionClient from "./ObjectionClient";

export default async function ObjectionsPage() {
  const { username, userInitials } = await requirePageSession();

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      onLogout={logoutAction}
      activePath="/dashboard/objections"
    >
      <ObjectionClient />
    </DashboardShell>
  );
}
