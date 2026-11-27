import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import jwt from "jsonwebtoken";
import DashboardShell from "@/components/DashboardShell";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import Offer from "@/models/Offer";
import Lead from "@/models/Lead";
import {
  TrendingUp,
  DollarSign,
  Briefcase,
  Layers,
  Sparkles,
  FileText,
  UserPlus,
  ArrowRight,
  Eye,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowUpRight
} from "lucide-react";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

// Logout action function
async function handleLogout() {
  "use server";
  const cookieStore = await cookies();
  cookieStore.delete("token");
  redirect("/login");
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    redirect("/login");
  }

  let decoded: any = null;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    redirect("/login");
  }

  const username = decoded?.name || "User";
  const userInitials = username
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

  // Connect to DB and fetch real user data
  await dbConnect();

  const [proposals, offers, leads] = await Promise.all([
    Proposal.find({ userId: decoded.userId }).sort({ updatedAt: -1 }),
    Offer.find({ userId: decoded.userId }).sort({ createdAt: -1 }),
    Lead.find({ userId: decoded.userId }).sort({ createdAt: -1 }),
  ]);

  // Real calculations
  let totalRevenue = 0;
  let closedThisMonth = 0;
  let activePipelineValue = 0;
  let openOpportunities = 0;
  let wonCount = 0;

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  proposals.forEach((p) => {
    // Determine proposal value
    const selectedTier = p.pricingTiers?.find((t: any) => t.name === p.selectedTierName);
    const recommendedTier = p.pricingTiers?.find((t: any) => t.recommended);
    const primaryTier = p.pricingTiers?.[0];
    const dealPrice = p.payment?.amount || selectedTier?.price || recommendedTier?.price || primaryTier?.price || 0;

    if (p.status === "paid" || p.payment?.paid) {
      totalRevenue += dealPrice;
      wonCount += 1;

      if (p.payment?.paidAt) {
        const paidDate = new Date(p.payment.paidAt);
        if (paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear) {
          closedThisMonth += dealPrice;
        }
      } else {
        closedThisMonth += dealPrice;
      }
    } else if (["draft", "sent", "viewed", "signed"].includes(p.status)) {
      activePipelineValue += dealPrice;
      openOpportunities += 1;
      if (p.status === "signed") {
        wonCount += 1;
      }
    }
  });

  const totalProposalsCount = proposals.length;
  const winRate = totalProposalsCount > 0 ? Math.round((wonCount / totalProposalsCount) * 100) : 0;

  // Real Dynamic AI Revenue Intelligence Insights
  const aiInsights: Array<{ title: string; category: string; description: string; actionText?: string; actionHref?: string; type: "alert" | "opportunity" | "info" }> = [];

  // Check for high-intent proposals (viewed multiple times without signing)
  const highIntentProposal = proposals.find((p) => p.status === "viewed" && (p.analytics?.opensCount || 0) >= 2);
  if (highIntentProposal) {
    aiInsights.push({
      title: "High Intent Re-open Alert",
      category: "High Probability",
      description: `${highIntentProposal.clientCompany || highIntentProposal.clientName} has viewed your proposal ${highIntentProposal.analytics.opensCount} times. Strike now while intent is peak.`,
      actionText: "HANDLE OBJECTION",
      actionHref: "/dashboard/objections",
      type: "alert",
    });
  }

  // Check for signed proposals awaiting payment
  const awaitingPayment = proposals.find((p) => p.status === "signed" && !p.payment?.paid);
  if (awaitingPayment) {
    aiInsights.push({
      title: "Agreement Signed",
      category: "Cash Collection",
      description: `${awaitingPayment.clientCompany || awaitingPayment.clientName} signed the agreement. Finalize payment to move into project delivery.`,
      actionText: "VIEW PROPOSAL",
      actionHref: `/proposal/${awaitingPayment.publicSlug}`,
      type: "opportunity",
    });
  }

  // Check for high priority leads
  const highPriorityLead = leads.find((l) => l.tier === "high_priority" && l.status === "new");
  if (highPriorityLead) {
    aiInsights.push({
      title: "High Fit Inbound Lead",
      category: "Inbound Pipeline",
      description: `${highPriorityLead.name} (${highPriorityLead.company || "Direct"}) scored ${highPriorityLead.qualificationScore}/100 with budget "${highPriorityLead.budgetRange}".`,
      actionText: "CREATE PROPOSAL",
      actionHref: "/dashboard/proposals",
      type: "opportunity",
    });
  }

  // Onboarding guidance if fresh workspace
  if (offers.length === 0) {
    aiInsights.push({
      title: "Foundation Setup Needed",
      category: "Workspace Architecture",
      description: "You haven't generated any service offer frameworks yet. Construct your 3 package tiers using the AI Offer Builder.",
      actionText: "BUILD OFFERS",
      actionHref: "/dashboard/offers",
      type: "info",
    });
  }

  if (proposals.length === 0) {
    aiInsights.push({
      title: "Pipeline Empty",
      category: "Sales Acceleration",
      description: "Convert your discovery notes into an investor-grade web proposal to start tracking real deal velocity.",
      actionText: "GENERATE PROPOSAL",
      actionHref: "/dashboard/proposals",
      type: "info",
    });
  }

  // Real Activity Stream constructed from database records
  interface IActivityItem {
    id: string;
    title: string;
    subtitle: string;
    statusBadge: string;
    statusColor: string;
    icon: any;
    date: Date;
  }

  const activityList: IActivityItem[] = [];

  proposals.forEach((p) => {
    if (p.payment?.paid) {
      activityList.push({
        id: `paid-${p._id}`,
        title: `Payment Received from ${p.clientCompany || p.clientName}`,
        subtitle: `Amount: $${(p.payment.amount || 0).toLocaleString()} • Deal closed`,
        statusBadge: "Paid & Closed",
        statusColor: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
        icon: CheckCircle2,
        date: p.payment.paidAt ? new Date(p.payment.paidAt) : new Date(p.updatedAt),
      });
    } else if (p.status === "signed") {
      activityList.push({
        id: `signed-${p._id}`,
        title: `Agreement Signed by ${p.signature?.signedByName || p.clientCompany || p.clientName}`,
        subtitle: `Proposal: ${p.title}`,
        statusBadge: "Signed",
        statusColor: "text-green-400 bg-green-400/10 border-green-400/20",
        icon: FileText,
        date: p.signature?.signedAt ? new Date(p.signature.signedAt) : new Date(p.updatedAt),
      });
    } else if (p.status === "viewed") {
      activityList.push({
        id: `viewed-${p._id}`,
        title: `Proposal Viewed by ${p.clientCompany || p.clientName}`,
        subtitle: `Opened ${p.analytics?.opensCount || 1} time(s)`,
        statusBadge: "Viewed",
        statusColor: "text-brand-pink bg-brand-pink/10 border-brand-pink/20",
        icon: Eye,
        date: p.analytics?.lastViewedAt ? new Date(p.analytics.lastViewedAt) : new Date(p.updatedAt),
      });
    } else if (p.status === "sent") {
      activityList.push({
        id: `sent-${p._id}`,
        title: `Proposal Sent to ${p.clientCompany || p.clientName}`,
        subtitle: `Slug: /proposal/${p.publicSlug}`,
        statusBadge: "Sent",
        statusColor: "text-brand-orange bg-brand-orange/10 border-brand-orange/20",
        icon: ArrowRight,
        date: new Date(p.createdAt),
      });
    } else {
      activityList.push({
        id: `draft-${p._id}`,
        title: `Draft Created: ${p.title}`,
        subtitle: `Client: ${p.clientCompany || p.clientName}`,
        statusBadge: "Draft",
        statusColor: "text-brand-lilac bg-brand-lilac/10 border-brand-lilac/20",
        icon: Clock,
        date: new Date(p.createdAt),
      });
    }
  });

  leads.forEach((l) => {
    activityList.push({
      id: `lead-${l._id}`,
      title: `Inbound Lead: ${l.name} (${l.company || "Direct"})`,
      subtitle: `AI Score: ${l.qualificationScore}/100 • Budget: ${l.budgetRange}`,
      statusBadge: l.tier === "high_priority" ? "High Priority" : l.tier === "nurture" ? "Nurture" : "Disqualified",
      statusColor: l.tier === "high_priority" ? "text-emerald-400 bg-emerald-400/10" : "text-brand-lilac bg-white/5",
      icon: UserPlus,
      date: new Date(l.createdAt),
    });
  });

  activityList.sort((a, b) => b.date.getTime() - a.date.getTime());
  const recentActivities = activityList.slice(0, 6);

  return (
    <DashboardShell
      username={username}
      userInitials={userInitials}
      onLogout={handleLogout}
      activePath="/dashboard"
    >
      <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* Top Header Summary */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
          <div>
            <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              <span>Revenue Infrastructure Command Center</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white mt-1">
              Welcome back, {username}
            </h1>
            <p className="text-xs text-brand-lilac/70 mt-1">
              Live telemetry and deal pipeline tracking for your service business.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/proposals"
              className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-[0_0_15px_rgba(255,6,109,0.3)]"
            >
              <span>NEW PROPOSAL</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Row 1: Metrics Row (100% Real Aggregations) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Metric 1: Total Real Revenue */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col justify-between hover:border-brand-purple/20 transition-all">
            <div className="flex justify-between items-center text-brand-lilac/70">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Revenue</span>
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">
                ${totalRevenue.toLocaleString()}
              </div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-0.5 mt-1 font-semibold">
                <span>Verified collected via closed deals</span>
              </div>
            </div>
          </div>

          {/* Metric 2: Active Pipeline Value */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col justify-between hover:border-brand-purple/20 transition-all">
            <div className="flex justify-between items-center text-brand-lilac/70">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Pipeline</span>
              <Layers className="h-4 w-4 text-brand-pink" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">
                ${activePipelineValue.toLocaleString()}
              </div>
              <div className="text-[10px] text-brand-pink mt-1 font-semibold">
                <span>{openOpportunities} active proposals in flight</span>
              </div>
            </div>
          </div>

          {/* Metric 3: Closed This Month */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col justify-between hover:border-brand-purple/20 transition-all">
            <div className="flex justify-between items-center text-brand-lilac/70">
              <span className="text-xs font-semibold uppercase tracking-wider">This Month</span>
              <FileText className="h-4 w-4 text-brand-orange" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">
                ${closedThisMonth.toLocaleString()}
              </div>
              <div className="text-[10px] text-brand-lilac mt-1 font-semibold">
                <span>{now.toLocaleString("default", { month: "long" })} cash collection</span>
              </div>
            </div>
          </div>

          {/* Metric 4: Proposal Win Rate */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col justify-between hover:border-brand-purple/20 transition-all">
            <div className="flex justify-between items-center text-brand-lilac/70">
              <span className="text-xs font-semibold uppercase tracking-wider">Proposal Win Rate</span>
              <TrendingUp className="h-4 w-4 text-blue-400" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-black text-white">{winRate}%</div>
              <div className="text-[10px] text-brand-lilac mt-1 font-semibold">
                <span>{wonCount} won out of {totalProposalsCount} total</span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Live Pipeline Stage Summary & AI Intelligence */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Real Pipeline Stage Breakdown (Col span 2) */}
          <div className="lg:col-span-2 p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-white">Live Deal Velocity</h3>
                <p className="text-[11px] text-brand-lilac/70">Real-time status of your active proposals</p>
              </div>
              <Link href="/dashboard/pipeline" className="text-xs text-brand-pink font-semibold hover:underline">
                View Kanban Board →
              </Link>
            </div>

            {/* Stages Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Drafts", key: "draft", color: "text-brand-lilac" },
                { label: "Sent", key: "sent", color: "text-brand-orange" },
                { label: "Viewed", key: "viewed", color: "text-brand-pink" },
                { label: "Signed", key: "signed", color: "text-green-400" },
                { label: "Paid", key: "paid", color: "text-emerald-400" },
              ].map((stage) => {
                const count = proposals.filter((p) => p.status === stage.key).length;
                return (
                  <div key={stage.key} className="p-3.5 rounded-xl bg-[#1d0225]/70 border border-brand-purple/10">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-lilac/60 block">
                      {stage.label}
                    </span>
                    <span className={`text-xl font-black mt-1 block ${stage.color}`}>{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Real Active Deals List */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider text-brand-lilac/80">
                Active Deals in Flight
              </h4>
              {proposals.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-white/10 text-center space-y-2">
                  <p className="text-xs text-brand-lilac/60">No deals in pipeline yet.</p>
                  <Link
                    href="/dashboard/proposals"
                    className="inline-block text-xs font-bold text-brand-pink hover:underline"
                  >
                    Draft your first AI Proposal →
                  </Link>
                </div>
              ) : (
                proposals.slice(0, 4).map((p) => {
                  const dealPrice =
                    p.payment?.amount ||
                    p.pricingTiers?.find((t: any) => t.name === p.selectedTierName)?.price ||
                    p.pricingTiers?.[0]?.price ||
                    0;

                  return (
                    <div
                      key={p._id}
                      className="p-4 rounded-xl bg-[#1d0225]/60 border border-brand-purple/15 flex items-center justify-between hover:border-brand-pink/30 transition-all"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{p.clientCompany || p.clientName}</span>
                          <span className="text-xs text-brand-lilac/60">• {p.title}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-brand-lilac/60">
                          <span>Status: <strong className="text-white capitalize">{p.status}</strong></span>
                          <span>Opens: <strong className="text-white">{p.analytics?.opensCount || 0}</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-sm font-black text-white">${dealPrice.toLocaleString()}</span>
                        <Link
                          href={`/proposal/${p.publicSlug}`}
                          target="_blank"
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-brand-lilac hover:text-white transition-colors"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* AI Revenue Intelligence Panel (Col span 1) */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col gap-5">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <Sparkles className="h-4.5 w-4.5 text-brand-pink" />
              <h3 className="text-sm font-bold text-white">AI Deal Intelligence</h3>
            </div>

            <div className="space-y-4">
              {aiInsights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border flex flex-col gap-2.5 ${
                    insight.type === "alert"
                      ? "border-brand-pink/30 bg-[#2c0f33]/60"
                      : insight.type === "opportunity"
                      ? "border-brand-orange/20 bg-[#2c0f33]/30"
                      : "border-brand-purple/15 bg-[#1d0225]/40"
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className="text-brand-pink tracking-wide uppercase">{insight.category}</span>
                    <span className="text-white font-mono uppercase">{insight.type}</span>
                  </div>
                  <h4 className="text-xs font-bold text-white">{insight.title}</h4>
                  <p className="text-xs text-brand-lilac leading-relaxed">{insight.description}</p>
                  {insight.actionText && insight.actionHref && (
                    <Link
                      href={insight.actionHref}
                      className="w-full py-2 rounded-lg bg-brand-pink text-[10px] font-black text-white text-center hover:bg-opacity-95 transition-all mt-1"
                    >
                      {insight.actionText}
                    </Link>
                  )}
                </div>
              ))}

              <Link
                href="/dashboard/objections"
                className="p-3.5 rounded-xl border border-dashed border-brand-purple/20 bg-white/2 hover:bg-white/5 flex items-center justify-between text-xs text-brand-lilac hover:text-white transition-colors"
              >
                <span>Facing a client objection?</span>
                <span className="text-brand-pink font-bold">Use AI Objection Engine →</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Row 3: Real Database Activity Feed */}
        <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 flex flex-col gap-6">
          <div className="flex justify-between items-center border-b border-white/5 pb-4">
            <div>
              <h3 className="text-base font-bold text-white">Live Activity Stream</h3>
              <p className="text-[11px] text-brand-lilac/70">Verified audit trail of proposals, opens, signatures, and inbound leads</p>
            </div>
          </div>

          <div className="space-y-3">
            {recentActivities.length === 0 ? (
              <div className="p-8 text-center text-xs text-brand-lilac/50 border border-dashed border-white/5 rounded-xl">
                No recent activity recorded yet. Start by generating an offer or creating a proposal.
              </div>
            ) : (
              recentActivities.map((act) => {
                const Icon = act.icon;
                return (
                  <div
                    key={act.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#1d0225]/40 border border-brand-purple/10 hover:border-brand-purple/20 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2c0f33] text-brand-pink shrink-0">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">{act.title}</h4>
                        <p className="text-[10px] text-brand-lilac/60 mt-0.5">
                          {act.subtitle} • {act.date.toLocaleDateString()} {act.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[9px] font-bold border uppercase tracking-wider select-none ${act.statusColor}`}
                    >
                      {act.statusBadge}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </DashboardShell>
  );
}
