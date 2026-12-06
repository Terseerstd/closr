"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2, Save, Send, Star } from "lucide-react";

export interface TierDraft {
  name: string;
  price: number;
  billingType: "one-time" | "monthly" | "milestone";
  description: string;
  features: string[];
  recommended: boolean;
}

export interface ProposalDraft {
  title: string;
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  problemStatement: string;
  proposedSolution: string;
  deliverables: string[];
  pricingTiers: TierDraft[];
  roiStatement: string;
  nextSteps: string;
}

export function normalizeDraft(p: Partial<ProposalDraft> & Record<string, unknown>): ProposalDraft {
  return {
    title: p.title || "",
    clientName: p.clientName || "",
    clientEmail: p.clientEmail || "",
    clientCompany: p.clientCompany || "",
    problemStatement: p.problemStatement || "",
    proposedSolution: p.proposedSolution || "",
    deliverables: p.deliverables || [],
    pricingTiers: (p.pricingTiers || []).map((t) => ({
      name: t.name || "",
      price: Number(t.price) || 0,
      billingType: t.billingType || "one-time",
      description: t.description || "",
      features: t.features || [],
      recommended: Boolean(t.recommended),
    })),
    roiStatement: p.roiStatement || "",
    nextSteps: p.nextSteps || "",
  };
}

const input =
  "w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/15 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none";
const label = "block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5";

interface Props {
  initial: ProposalDraft;
  saving: boolean;
  error?: string;
  /** Primary action. When `onSaveAndSend` is given, this is the "save draft" action. */
  onSave: (draft: ProposalDraft) => void;
  onSaveAndSend?: (draft: ProposalDraft) => void;
  saveLabel?: string;
  sendLabel?: string;
}

export default function ProposalEditor({
  initial,
  saving,
  error,
  onSave,
  onSaveAndSend,
  saveLabel = "Save changes",
  sendLabel = "Save & email client",
}: Props) {
  const [d, setD] = useState<ProposalDraft>(initial);
  const set = <K extends keyof ProposalDraft>(key: K, value: ProposalDraft[K]) => setD((prev) => ({ ...prev, [key]: value }));
  const setTier = (i: number, patch: Partial<TierDraft>) =>
    set(
      "pricingTiers",
      d.pricingTiers.map((t, idx) => (idx === i ? { ...t, ...patch } : patch.recommended ? { ...t, recommended: false } : t))
    );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className={label}>Proposal title</label>
          <input className={input} value={d.title} onChange={(e) => set("title", e.target.value)} required />
        </div>
        <div>
          <label className={label}>Client name</label>
          <input className={input} value={d.clientName} onChange={(e) => set("clientName", e.target.value)} required />
        </div>
        <div>
          <label className={label}>Client email</label>
          <input
            type="email"
            className={input}
            value={d.clientEmail}
            onChange={(e) => set("clientEmail", e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Client company</label>
          <input className={input} value={d.clientCompany} onChange={(e) => set("clientCompany", e.target.value)} />
        </div>
      </div>

      <div>
        <label className={label}>Problem statement</label>
        <textarea
          rows={6}
          className={`${input} resize-y leading-relaxed`}
          value={d.problemStatement}
          onChange={(e) => set("problemStatement", e.target.value)}
        />
      </div>

      <div>
        <label className={label}>Proposed solution</label>
        <textarea
          rows={6}
          className={`${input} resize-y leading-relaxed`}
          value={d.proposedSolution}
          onChange={(e) => set("proposedSolution", e.target.value)}
        />
      </div>

      <div>
        <label className={label}>Deliverables (one per line)</label>
        <textarea
          rows={5}
          className={`${input} resize-y leading-relaxed`}
          value={d.deliverables.join("\n")}
          onChange={(e) => set("deliverables", e.target.value.split("\n"))}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={label}>Pricing tiers</span>
          {d.pricingTiers.length < 5 && (
            <button
              type="button"
              onClick={() =>
                set("pricingTiers", [
                  ...d.pricingTiers,
                  { name: "", price: 0, billingType: "one-time", description: "", features: [], recommended: false },
                ])
              }
              className="text-[11px] font-bold text-brand-pink flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add tier
            </button>
          )}
        </div>

        {d.pricingTiers.map((t, i) => (
          <div key={i} className={`p-4 rounded-xl border space-y-3 ${t.recommended ? "border-brand-pink/60" : "border-brand-purple/20"}`}>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                className={`${input} sm:col-span-5`}
                placeholder="Tier name"
                value={t.name}
                onChange={(e) => setTier(i, { name: e.target.value })}
              />
              <input
                type="number"
                min={0}
                step={1}
                className={`${input} sm:col-span-3`}
                placeholder="Price"
                value={t.price}
                onChange={(e) => setTier(i, { price: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
              />
              <select
                className={`${input} sm:col-span-4`}
                value={t.billingType}
                onChange={(e) => setTier(i, { billingType: e.target.value as TierDraft["billingType"] })}
              >
                <option value="one-time">One-time</option>
                <option value="monthly">Monthly</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <input
              className={input}
              placeholder="Short description"
              value={t.description}
              onChange={(e) => setTier(i, { description: e.target.value })}
            />
            <textarea
              rows={3}
              className={`${input} resize-y`}
              placeholder="Features, one per line"
              value={t.features.join("\n")}
              onChange={(e) => setTier(i, { features: e.target.value.split("\n") })}
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTier(i, { recommended: !t.recommended })}
                className={`text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  t.recommended ? "text-brand-pink" : "text-brand-lilac/60 hover:text-white"
                }`}
              >
                <Star className="h-3.5 w-3.5" /> {t.recommended ? "Recommended" : "Mark recommended"}
              </button>
              {d.pricingTiers.length > 1 && (
                <button
                  type="button"
                  onClick={() => set("pricingTiers", d.pricingTiers.filter((_, idx) => idx !== i))}
                  className="text-[11px] text-rose-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className={label}>ROI statement</label>
        <textarea
          rows={3}
          className={`${input} resize-y leading-relaxed`}
          value={d.roiStatement}
          onChange={(e) => set("roiStatement", e.target.value)}
        />
      </div>

      <div>
        <label className={label}>Next steps</label>
        <textarea
          rows={3}
          className={`${input} resize-y leading-relaxed`}
          value={d.nextSteps}
          onChange={(e) => set("nextSteps", e.target.value)}
        />
      </div>

      {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => onSave(cleanDraft(d))}
          className={`flex-1 py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
            onSaveAndSend ? "bg-white/5 border border-white/15 text-white hover:bg-white/10" : "bg-brand-pink text-white"
          }`}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saveLabel}</span>
        </button>
        {onSaveAndSend && (
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveAndSend(cleanDraft(d))}
            className="flex-1 py-3 rounded-xl bg-brand-pink text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{sendLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}

/** Drops blank lines from list fields before saving. */
function cleanDraft(d: ProposalDraft): ProposalDraft {
  const clean = (arr: string[]) => arr.map((s) => s.trim()).filter(Boolean);
  return {
    ...d,
    deliverables: clean(d.deliverables),
    pricingTiers: d.pricingTiers.map((t) => ({ ...t, features: clean(t.features) })),
  };
}
