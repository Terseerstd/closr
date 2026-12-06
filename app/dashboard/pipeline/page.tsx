import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import PipelineClient from "./PipelineClient";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { username, userInitials } = await requirePageSession();
  const { q } = await searchParams;

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      activePath="/dashboard/pipeline"
      onLogout={logoutAction}
    >
      <PipelineClient query={typeof q === "string" ? q.slice(0, 100) : ""} />
    </DashboardShell>
  );
}
