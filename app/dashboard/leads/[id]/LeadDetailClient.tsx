"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Loader2, PhoneCall, Sparkles } from "lucide-react";

interface PreCallBrief {
  snapshot: string;
  likelyGoals: string[];
  positioning: string;
  discoveryQuestions: string[];
  anticipatedObjections: { objection: string; response: string }[];
  redFlagsToProbe: string[];
}

interface CallSummary {
  summary: string;
  painPoints: string[];
  desiredOutcomes: string[];
  budgetDiscussed: string;
  timeline: string;
  decisionMakers: string;
  buyingSignals: string[];
  redFlags: string[];
  dealProbability: number;
  probabilityRationale: string;
  recommendedNextStep: string;
}

export interface LeadDetail {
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
  summary?: string;
  status: string;
  preCallBrief?: PreCallBrief;
  preCallBriefAt?: string;
  callNotes?: string;
  callSummary?: CallSummary;
  callSummaryAt?: string;
  proposalIds?: string[];
}

const card = "p-6 rounded-2xl border border-brand-purple/15 bg-[#130219]/60 space-y-4";
const label = "text-[10px] font-bold uppercase tracking-wider text-brand-lilac/60 block mb-1";

function Bullets({ items }: { items?: string[] }) {
  if (!items?.length) return <p className="text-xs text-brand-lilac/50">None noted.</p>;
  return (
    <ul className="list-disc pl-4 space-y-1">
      {items.map((i, idx) => (
        <li key={idx} className="text-xs text-brand-lilac">
          {i}
        </li>
      ))}
    </ul>
  );
}

export default function LeadDetailClient({ initialLead }: { initialLead: LeadDetail }) {
  const [lead, setLead] = useState(initialLead);
  const [notes, setNotes] = useState(initialLead.callNotes || "");
  const [busy, setBusy] = useState<"brief" | "call" | null>(null);
  const [error, setError] = useState("");

  async function generateBrief() {
    setBusy("brief");
    setError("");
    try {
      const res = await fetch(`/api/leads/${lead._id}/brief`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate the brief");
      setLead((l) => ({ ...l, preCallBrief: data.preCallBrief, preCallBriefAt: data.preCallBriefAt }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the brief");
    } finally {
      setBusy(null);
    }
  }

  async function analyseCall() {
    setBusy("call");
    setError("");
    try {
      const res = await fetch(`/api/leads/${lead._id}/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not analyse the call");
      setLead(data.lead);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not analyse the call");
    } finally {
      setBusy(null);
    }
  }

  const brief = lead.preCallBrief;
  const call = lead.callSummary;

  return (
    <main className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto w-full">
      <Link href="/dashboard/leads" className="inline-flex items-center gap-1.5 text-xs text-brand-lilac hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> All leads
      </Link>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <PhoneCall className="h-4 w-4" /> Discovery call assistant
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">
            {lead.name}
            {lead.company && <span className="text-brand-lilac/60 font-semibold text-lg"> · {lead.company}</span>}
          </h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            Score {lead.qualificationScore}/100 · {lead.tier.replace("_", " ")} · Budget {lead.budgetRange} · {lead.timeline}
          </p>
        </div>
        <Link
          href={`/dashboard/proposals?lead=${lead._id}`}
          className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold inline-flex items-center gap-2 self-start"
        >
          <FileText className="h-4 w-4" />
          {lead.proposalIds?.length ? "Create another proposal" : "Create proposal from this lead"}
        </Link>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200">{error}</div>}

      {/* Step 1: pre-call brief */}
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">1. Pre-call brief</h2>
          <button
            onClick={generateBrief}
            disabled={busy !== null}
            className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {busy === "brief" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-brand-pink" />}
            {brief ? "Regenerate" : "Generate brief"}
          </button>
        </div>
        {!brief ? (
          <p className="text-xs text-brand-lilac/70">
            Get a one-page brief before the call: who they are, how to position, the questions to ask and the objections to expect.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <span className={label}>Snapshot</span>
              <p className="text-sm text-white/90 leading-relaxed">{brief.snapshot}</p>
            </div>
            <div>
              <span className={label}>Likely goals</span>
              <Bullets items={brief.likelyGoals} />
            </div>
            <div>
              <span className={label}>Positioning</span>
              <p className="text-xs text-brand-lilac leading-relaxed">{brief.positioning}</p>
            </div>
            <div className="md:col-span-2">
              <span className={label}>Questions to ask</span>
              <ol className="list-decimal pl-4 space-y-1">
                {brief.discoveryQuestions.map((q, i) => (
                  <li key={i} className="text-xs text-white/90">
                    {q}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <span className={label}>Objections to expect</span>
              {brief.anticipatedObjections.length ? (
                <div className="space-y-2">
                  {brief.anticipatedObjections.map((o, i) => (
                    <div key={i} className="text-xs">
                      <p className="text-white font-semibold">&ldquo;{o.objection}&rdquo;</p>
                      <p className="text-brand-lilac/80">{o.response}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-brand-lilac/50">None expected.</p>
              )}
            </div>
            <div>
              <span className={label}>Red flags to probe</span>
              <Bullets items={brief.redFlagsToProbe} />
            </div>
          </div>
        )}
      </section>

      {/* Step 2: call notes */}
      <section className={card}>
        <h2 className="text-base font-bold text-white">2. After the call</h2>
        <p className="text-xs text-brand-lilac/70">Paste your notes or the call transcript. Closr pulls out what matters for the proposal.</p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={8}
          maxLength={50000}
          placeholder="What did they say about the problem, goals, budget, timeline and who decides?"
          className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-sm text-white placeholder:text-brand-lilac/40 focus:outline-none focus:border-brand-pink/50"
        />
        <button
          onClick={analyseCall}
          disabled={busy !== null || notes.trim().length < 20}
          className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {busy === "call" && <Loader2 className="h-4 w-4 animate-spin" />}
          {call ? "Save & re-analyse" : "Save & analyse call"}
        </button>

        {call && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-white/5">
            <div className="md:col-span-2 flex items-start gap-4">
              <div className="h-14 w-14 rounded-xl bg-brand-pink/10 border border-brand-pink/30 flex flex-col items-center justify-center shrink-0">
                <span className="text-lg font-black text-white">{call.dealProbability}%</span>
                <span className="text-[8px] uppercase text-brand-lilac/70">close</span>
              </div>
              <div>
                <p className="text-sm text-white/90 leading-relaxed">{call.summary}</p>
                <p className="text-[11px] text-brand-lilac/60 mt-1">{call.probabilityRationale}</p>
              </div>
            </div>
            <div>
              <span className={label}>Pain points</span>
              <Bullets items={call.painPoints} />
            </div>
            <div>
              <span className={label}>Desired outcomes</span>
              <Bullets items={call.desiredOutcomes} />
            </div>
            <div>
              <span className={label}>Buying signals</span>
              <Bullets items={call.buyingSignals} />
            </div>
            <div>
              <span className={label}>Red flags</span>
              <Bullets items={call.redFlags} />
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className={label}>Budget</span>
                <p className="text-brand-lilac">{call.budgetDiscussed || "Not discussed"}</p>
              </div>
              <div>
                <span className={label}>Timeline</span>
                <p className="text-brand-lilac">{call.timeline || "Not discussed"}</p>
              </div>
              <div>
                <span className={label}>Decision makers</span>
                <p className="text-brand-lilac">{call.decisionMakers || "Not discussed"}</p>
              </div>
            </div>
            <div className="md:col-span-2 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <span className={label}>Recommended next step</span>
              <p className="text-xs text-white">{call.recommendedNextStep}</p>
            </div>
          </div>
        )}
      </section>

      {/* Original application */}
      <section className={card}>
        <h2 className="text-base font-bold text-white">Application</h2>
        <p className="text-xs text-brand-lilac/70">
          {lead.email}
          {lead.website ? ` · ${lead.website}` : ""}
        </p>
        <p className="text-xs text-white/90 whitespace-pre-wrap leading-relaxed">{lead.projectDescription}</p>
        {lead.summary && <p className="text-xs text-brand-lilac/80">AI summary: {lead.summary}</p>}
      </section>
    </main>
  );
}
