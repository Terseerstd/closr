import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import SettingsClient from "./SettingsClient";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { username, userInitials } = await requirePageSession();

  return (
    <DashboardShell username={username} userInitials={userInitials} onLogout={logoutAction} activePath="/dashboard/settings">
      <SettingsClient />
    </DashboardShell>
  );
}
