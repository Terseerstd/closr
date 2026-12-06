"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  FileText
} from "lucide-react";

interface Lead {
  _id: string;
  name: string;
  email: string;
  company?: string;
  website?: string;
  budgetRange: string;
  timeline: string;
  projectDescription: string;
  qualificationScore: number;
  tier: "high_priority" | "nurture" | "disqualify";
  summary: string;
  budgetFitAnalysis: string;
  intentSignals: string[];
  recommendedOfferAngle: string;
  status: "new" | "contacted" | "call_scheduled" | "proposal_sent" | "archived";
  createdAt: string;
}

export default function LeadsClient({ applySlug }: { applySlug: string }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTier, setFilterTier] = useState<string>("all");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch("/api/leads");
      const data = await res.json();
      if (res.ok) {
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error("Failed to fetch leads", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, newStatus: string) {
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l._id === id ? { ...l, status: newStatus as typeof l.status } : l))
        );
      }
    } catch (err) {
      console.error("Failed to update lead status", err);
    }
  }

  const publicApplyUrl = typeof window !== "undefined" ? `${window.location.origin}/apply/${applySlug}` : `/apply/${applySlug}`;

  function handleCopyApplyUrl() {
    navigator.clipboard.writeText(publicApplyUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const filteredLeads = leads.filter((l) => {
    if (filterTier === "all") return true;
    return l.tier === filterTier;
  });

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <Users className="h-4 w-4" />
            <span>Module 2: Lead Qualification Engine</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">Inbound Leads & Qualification</h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            AI-scored inbound prospects. Filter out unqualified leads before discovery calls.
          </p>
        </div>

        {/* Public Application Link Button */}
        <div className="flex items-center gap-2 bg-[#130219] p-2 rounded-xl border border-brand-purple/20">
          <div className="text-left px-2 hidden sm:block">
            <span className="text-[9px] uppercase tracking-wider text-brand-lilac/60 font-bold block">
              Your Public Intake URL
            </span>
            <span className="text-xs font-mono text-white truncate max-w-[200px] block">
              /apply/{applySlug}
            </span>
          </div>
          <button
            onClick={handleCopyApplyUrl}
            className="px-3 py-2 rounded-lg bg-brand-pink hover:bg-opacity-90 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-[0_0_10px_rgba(255,6,109,0.3)]"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? "Copied" : "Copy Form URL"}</span>
          </button>
          <Link
            href={`/apply/${applySlug}`}
            target="_blank"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-brand-lilac hover:text-white transition-colors"
            title="Open Application Form"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 bg-[#130219] p-1 rounded-xl border border-brand-purple/20 text-xs font-bold">
          <button
            onClick={() => setFilterTier("all")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterTier === "all" ? "bg-brand-pink text-white" : "text-brand-lilac hover:text-white"
            }`}
          >
            All Leads ({leads.length})
          </button>
          <button
            onClick={() => setFilterTier("high_priority")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterTier === "high_priority" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "text-brand-lilac hover:text-white"
            }`}
          >
            High Priority ({leads.filter((l) => l.tier === "high_priority").length})
          </button>
          <button
            onClick={() => setFilterTier("nurture")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterTier === "nurture" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-brand-lilac hover:text-white"
            }`}
          >
            Nurture ({leads.filter((l) => l.tier === "nurture").length})
          </button>
          <button
            onClick={() => setFilterTier("disqualify")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterTier === "disqualify" ? "bg-rose-500/20 text-rose-400 border border-rose-500/30" : "text-brand-lilac hover:text-white"
            }`}
          >
            Disqualified ({leads.filter((l) => l.tier === "disqualify").length})
          </button>
        </div>

        <button
          onClick={fetchLeads}
          className="text-xs font-bold text-brand-pink hover:underline"
        >
          Refresh Leads
        </button>
      </div>

      {/* Leads List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-brand-lilac flex items-center justify-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-brand-pink" />
          <span>Analyzing and retrieving qualified inbound leads...</span>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="p-16 rounded-2xl border border-dashed border-white/10 bg-[#130219]/20 text-center space-y-3">
          <Users className="h-8 w-8 text-brand-lilac/30 mx-auto" />
          <h4 className="text-sm font-bold text-white">No Inbound Leads Yet</h4>
          <p className="text-xs text-brand-lilac/60 max-w-sm mx-auto leading-relaxed">
            Share your public application URL on your website, socials, or outreach emails. Submissions are auto-scored by AI and populated here.
          </p>
          <button
            onClick={handleCopyApplyUrl}
            className="px-4 py-2 rounded-xl bg-brand-pink text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-opacity-95"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Application Link</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLeads.map((lead) => {
            const isHigh = lead.tier === "high_priority";
            const isNurture = lead.tier === "nurture";

            return (
              <div
                key={lead._id}
                className="p-6 rounded-2xl border border-brand-purple/15 bg-[#130219]/70 space-y-4 hover:border-brand-pink/30 transition-all shadow-md"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                  <div className="flex items-center gap-3">
                    {/* Score Badge */}
                    <div
                      className={`h-11 w-11 rounded-xl flex flex-col items-center justify-center font-black text-sm shrink-0 border ${
                        isHigh
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : isNurture
                          ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                          : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                      }`}
                    >
                      <span>{lead.qualificationScore}</span>
                      <span className="text-[8px] uppercase tracking-tighter opacity-80">SCORE</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">{lead.name}</h3>
                        {lead.company && (
                          <span className="text-xs text-brand-lilac/70 font-semibold">• {lead.company}</span>
                        )}
                      </div>
                      <p className="text-xs text-brand-lilac/60">
                        {lead.email} {lead.website ? `• ${lead.website}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Status selector */}
                  <div className="flex items-center gap-3">
                    <select
                      value={lead.status}
                      onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs font-bold text-white focus:outline-none"
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Contacted</option>
                      <option value="call_scheduled">Call Scheduled</option>
                      <option value="proposal_sent">Proposal Sent</option>
                      <option value="archived">Archived</option>
                    </select>

                    <Link
                      href={`/dashboard/leads/${lead._id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 hover:border-brand-pink/40 text-white text-xs font-bold transition-all"
                    >
                      Call prep
                    </Link>

                    <Link
                      href={`/dashboard/proposals?lead=${lead._id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-brand-pink hover:bg-opacity-90 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-[0_0_10px_rgba(255,6,109,0.2)]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Draft Proposal</span>
                    </Link>
                  </div>
                </div>

                {/* AI Lead Intelligence Diagnosis */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#1d0225]/70 p-4 rounded-xl border border-brand-purple/10">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-brand-orange uppercase tracking-wider block">
                      AI Executive Summary
                    </span>
                    <p className="text-xs text-brand-lilac leading-relaxed">
                      {lead.summary || "No summary available."}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-brand-pink uppercase tracking-wider block">
                      Budget & Timeline Fit
                    </span>
                    <p className="text-xs text-white font-medium">
                      Budget: <strong>{lead.budgetRange}</strong> • Timeline: <strong>{lead.timeline}</strong>
                    </p>
                    <p className="text-[11px] text-brand-lilac/70 mt-0.5">
                      {lead.budgetFitAnalysis}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                      Recommended Strategy Angle
                    </span>
                    <p className="text-xs text-brand-lilac leading-relaxed">
                      {lead.recommendedOfferAngle || "Standard qualification sequence."}
                    </p>
                  </div>
                </div>

                {/* Project Description Text */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-brand-lilac/60 uppercase tracking-wider block">
                    Prospect Project Details & Bottlenecks:
                  </span>
                  <p className="text-xs text-white/90 bg-[#130219] p-3 rounded-xl border border-white/5 leading-relaxed whitespace-pre-wrap">
                    {lead.projectDescription}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
