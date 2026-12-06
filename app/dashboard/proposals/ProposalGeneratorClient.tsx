"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  DollarSign,
  Sparkles,
  FileText,
  ExternalLink,
  Loader2,
  Eye,
  Pencil,
  Copy,
  Trash2,
  Send,
  Printer,
  Check,
  X, FileSignature } from "lucide-react";
import ProposalEditor, { ProposalDraft, normalizeDraft } from "@/components/ProposalEditor";
import { formatMoney } from "@/lib/money";

interface OfferSummary {
  _id: string;
  title: string;
  category: string;
  uniqueApproach?: string;
  packages: unknown[];
}

interface ProposalRow {
  _id: string;
  title: string;
  clientName: string;
  clientCompany?: string;
  publicSlug: string;
  status: "draft" | "sent" | "viewed" | "signed" | "paid";
  analytics?: { opensCount?: number };
  signature?: { signed?: boolean };
  payment?: { paid?: boolean; amount?: number; currency?: string };
  pricingTiers?: { name: string; price: number; recommended?: boolean }[];
  selectedTierName?: string;
  followUps?: { step: number; sentAt: string }[];
  followUpsStopped?: boolean;
}

const inputCls =
  "w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none";
const labelCls = "block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5";

function dealValue(p: ProposalRow) {
  const tiers = p.pricingTiers || [];
  const tier = tiers.find((t) => t.name === p.selectedTierName) || tiers.find((t) => t.recommended) || tiers[0];
  return p.payment?.amount || tier?.price || 0;
}

export interface LeadPrefill {
  leadId: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  discoveryNotes: string;
}

export default function ProposalGeneratorClient({ prefill }: { prefill?: LeadPrefill | null }) {
  const [proposals, setProposals] = useState<ProposalRow[]>([]);
  const [offers, setOffers] = useState<OfferSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ text: string; url?: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Discovery brief
  const [clientName, setClientName] = useState(prefill?.clientName || "");
  const [clientCompany, setClientCompany] = useState(prefill?.clientCompany || "");
  const [clientEmail, setClientEmail] = useState(prefill?.clientEmail || "");
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [discoveryNotes, setDiscoveryNotes] = useState(prefill?.discoveryNotes || "");

  // AI draft open in the editor (key forces a fresh editor per draft)
  const [draft, setDraft] = useState<{ key: number; data: ProposalDraft } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [pRes, oRes] = await Promise.all([fetch("/api/proposals"), fetch("/api/offers")]);
      const pData = await pRes.json();
      const oData = await oRes.json();
      if (pRes.ok) setProposals(pData.proposals || []);
      if (oRes.ok) setOffers(oData.offers || []);
    } catch (err) {
      console.error("Failed to load proposals", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load after mount; state updates happen once the request resolves.
    void Promise.resolve().then(fetchData);
  }, [fetchData]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setIsGenerating(true);
    setError("");
    setNotice(null);

    try {
      const res = await fetch("/api/proposals/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientCompany,
          clientEmail,
          discoveryNotes,
          selectedOffer: offers.find((o) => o._id === selectedOfferId),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate proposal");

      setDraft({
        key: Date.now(),
        data: normalizeDraft({ ...data.proposalData, clientName, clientCompany, clientEmail }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate AI proposal");
    } finally {
      setIsGenerating(false);
    }
  }

  async function saveDraft(content: ProposalDraft, send: boolean) {
    setIsSaving(true);
    setError("");
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...content, offerId: selectedOfferId || undefined, leadId: prefill?.leadId, send }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save proposal");

      setDraft(null);
      setNotice({
        text: data.emailError || (send ? `Proposal emailed to ${content.clientEmail}.` : "Draft saved. Only you can see it until you send it."),
        url: data.publicUrl,
      });
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save proposal");
    } finally {
      setIsSaving(false);
    }
  }

  async function rowAction(p: ProposalRow, action: "send" | "duplicate" | "delete") {
    if (action === "delete" && !window.confirm(`Delete "${p.title}"? This can't be undone.`)) return;
    if (action === "send" && !window.confirm(`Email this proposal to ${p.clientName}?`)) return;

    setBusyId(p._id);
    setNotice(null);
    try {
      const res = await fetch(
        action === "delete" ? `/api/dashboard/proposals/${p._id}` : `/api/dashboard/proposals/${p._id}/${action}`,
        { method: action === "delete" ? "DELETE" : "POST" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setNotice({
        text:
          action === "send"
            ? `Proposal emailed to ${p.clientName}.`
            : action === "duplicate"
              ? "Copied to a new draft."
              : "Proposal deleted.",
      });
      fetchData();
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : "Action failed" });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFollowUps(p: ProposalRow) {
    setBusyId(p._id);
    setNotice(null);
    try {
      const res = await fetch(`/api/dashboard/proposals/${p._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followUpsStopped: !p.followUpsStopped }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setNotice({ text: p.followUpsStopped ? "Follow-ups resumed." : "Follow-ups paused for this proposal." });
      fetchData();
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : "Action failed" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <DollarSign className="h-4 w-4" />
            <span>Module 4</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">AI Proposal Generator</h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            Turn discovery call notes into a live proposal your client can sign and pay online.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-green-950/40 border border-green-500/30 flex items-center justify-between gap-4">
          <span className="text-xs text-green-200">{notice.text}</span>
          <div className="flex items-center gap-2 shrink-0">
            {notice.url && (
              <Link
                href={notice.url}
                target="_blank"
                className="px-3 py-1.5 rounded-lg bg-green-500 text-black font-extrabold text-[10px] uppercase flex items-center gap-1"
              >
                <span>Open</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            <button onClick={() => setNotice(null)} className="text-green-300 cursor-pointer" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Discovery brief */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 space-y-5">
          <h2 className="text-base font-bold text-white">Discovery Brief</h2>

          {prefill && (
            <p className="text-[11px] text-brand-lilac/80 bg-brand-pink/5 border border-brand-pink/20 rounded-lg p-2.5 mb-4">
              Pre-filled from the lead <strong className="text-white">{prefill.clientName}</strong>: application, AI qualification and
              call notes. The saved proposal is linked to the lead.
            </p>
          )}
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className={labelCls}>Client Name</label>
              <input className={inputCls} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. Ada Okafor" required />
            </div>
            <div>
              <label className={labelCls}>Client Company</label>
              <input className={inputCls} value={clientCompany} onChange={(e) => setClientCompany(e.target.value)} placeholder="e.g. Brightline Logistics (optional)" />
            </div>
            <div>
              <label className={labelCls}>Client Email</label>
              <input type="email" className={inputCls} value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@company.com" required />
            </div>
            <div>
              <label className={labelCls}>Link Saved Offer (Optional)</label>
              <select className={inputCls} value={selectedOfferId} onChange={(e) => setSelectedOfferId(e.target.value)}>
                <option value="">Custom Proposal (No base offer)</option>
                {offers.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.title} ({o.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Discovery Call Notes / Problem Summary</label>
              <textarea
                className={`${inputCls} resize-none`}
                rows={6}
                value={discoveryNotes}
                onChange={(e) => setDiscoveryNotes(e.target.value)}
                placeholder="Paste raw notes from your discovery call: their goals, pain points, budget, timeline..."
                required
              />
            </div>

            {error && !draft && <p className="text-xs text-rose-400 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3.5 rounded-xl bg-linear-to-r from-brand-pink to-brand-purple text-xs font-extrabold text-white hover:opacity-95 transition-all shadow-[0_0_20px_rgba(255,6,109,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>DRAFTING PROPOSAL WITH AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{draft ? "REGENERATE DRAFT" : "DRAFT PROPOSAL WITH AI"}</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {draft ? (
            <div className="p-6 rounded-2xl border border-brand-pink/30 bg-[#130219]/60 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-brand-pink">AI draft · edit anything</span>
                  <p className="text-xs text-brand-lilac/70 mt-1">Review the copy and prices, then save or send.</p>
                </div>
                <button onClick={() => setDraft(null)} className="text-brand-lilac/60 hover:text-white cursor-pointer" aria-label="Discard draft">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ProposalEditor
                key={draft.key}
                initial={draft.data}
                saving={isSaving}
                error={error}
                onSave={(d) => saveDraft(d, false)}
                onSaveAndSend={(d) => saveDraft(d, true)}
                saveLabel="Save draft"
                sendLabel="Save & email to client"
              />
            </div>
          ) : (
            <div className="p-12 rounded-2xl border border-dashed border-brand-purple/20 bg-[#130219]/20 text-center flex flex-col items-center justify-center space-y-3">
              <div className="p-4 rounded-full bg-brand-purple/10 text-brand-pink">
                <FileText className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-white">No Proposal Drafted Yet</h3>
              <p className="text-xs text-brand-lilac/60 max-w-sm">
                Enter your client information and discovery notes to generate a proposal you can edit before sending.
              </p>
            </div>
          )}

          {/* Proposals list */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center justify-between">
              <span>Your Proposals</span>
              <span className="text-xs text-brand-lilac/50 font-normal">{proposals.length} total</span>
            </h3>

            {loading ? (
              <div className="flex items-center gap-2 text-xs text-brand-lilac py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading proposals...</span>
              </div>
            ) : proposals.length === 0 ? (
              <p className="text-xs text-brand-lilac/50 py-2">No proposals yet.</p>
            ) : (
              <div className="space-y-3">
                {proposals.map((p) => {
                  const locked = p.signature?.signed || p.payment?.paid;
                  const busy = busyId === p._id;
                  const btn =
                    "px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-white hover:bg-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-40";
                  return (
                    <div
                      key={p._id}
                      className="p-4 rounded-xl border border-brand-purple/10 bg-[#1d0225]/30 space-y-3 hover:border-brand-purple/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                p.status === "paid"
                                  ? "bg-green-500/20 text-green-400"
                                  : p.status === "signed"
                                    ? "bg-blue-500/20 text-blue-300"
                                    : p.status === "viewed"
                                      ? "bg-brand-pink/20 text-brand-pink"
                                      : p.status === "draft"
                                        ? "bg-yellow-500/15 text-yellow-300"
                                        : "bg-white/10 text-brand-lilac"
                              }`}
                            >
                              {p.status}
                            </span>
                            <span className="text-[10px] text-brand-lilac/40">{p.analytics?.opensCount || 0} client views</span>
                          </div>
                          <h4 className="text-xs font-bold text-white mt-1">{p.title}</h4>
                          <p className="text-[10px] text-brand-lilac/60 mt-0.5">
                            {p.clientName}
                            {p.clientCompany ? ` · ${p.clientCompany}` : ""}
                          </p>
                        </div>
                        <span className="text-sm font-black text-white whitespace-nowrap">
                          {formatMoney(dealValue(p), p.payment?.currency)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Link href={`/proposal/${p.publicSlug}`} target="_blank" className={btn}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                        {!locked && (
                          <Link href={`/dashboard/proposals/${p._id}/edit`} className={btn}>
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Link>
                        )}
                        {!p.payment?.paid && (
                          <button onClick={() => rowAction(p, "send")} disabled={busy} className={btn}>
                            {p.status === "draft" ? <Send className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            {p.status === "draft" ? "Send" : "Resend"}
                          </button>
                        )}
                        <button onClick={() => rowAction(p, "duplicate")} disabled={busy} className={btn}>
                          <Copy className="h-3.5 w-3.5" /> Duplicate
                        </button>
                        <Link href={`/dashboard/proposals/${p._id}/print`} className={btn}>
                          <Printer className="h-3.5 w-3.5" /> PDF
                        </Link>
                        {(p.status === "sent" || p.status === "viewed") && (
                          <button
                            onClick={() => toggleFollowUps(p)}
                            disabled={busy}
                            className={btn}
                            title={`${p.followUps?.length || 0} of 3 automatic follow-ups sent (needs Automatic follow-ups on in Settings)`}
                          >
                            {p.followUpsStopped ? "Resume follow-ups" : `Pause follow-ups (${p.followUps?.length || 0}/3)`}
                          </button>
                        )}
                        {p.signature?.signed && (
                          <Link href={`/dashboard/contracts?proposal=${p._id}`} className={btn}>
                            <FileSignature className="h-3.5 w-3.5" /> Contract
                          </Link>
                        )}
                        {!locked && (
                          <button
                            onClick={() => rowAction(p, "delete")}
                            disabled={busy}
                            className={`${btn} text-rose-300 hover:text-rose-200`}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                        {busy && <Loader2 className="h-4 w-4 animate-spin text-brand-lilac self-center" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
