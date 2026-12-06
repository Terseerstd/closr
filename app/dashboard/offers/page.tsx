import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import OfferBuilderClient from "./OfferBuilderClient";

export default async function OffersPage() {
  const { username, userInitials } = await requirePageSession();

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      activePath="/dashboard/offers"
      onLogout={logoutAction}
    >
      <OfferBuilderClient />
    </DashboardShell>
  );
}
