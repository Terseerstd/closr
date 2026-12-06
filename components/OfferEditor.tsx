"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2, Save } from "lucide-react";

export interface PackageDraft {
  name: string;
  tagline: string;
  positioning: string;
  scope: string[];
  deliverables: string[];
  price: number;
  billingType: "one-time" | "monthly" | "milestone";
  estimatedROI: string;
}

export interface OfferDraft {
  title: string;
  category: string;
  targetAudience: string;
  coreProblem: string;
  uniqueApproach: string;
  packages: PackageDraft[];
}

export function normalizeOffer(o: Partial<OfferDraft> & Record<string, unknown>): OfferDraft {
  return {
    title: o.title || "",
    category: o.category || "",
    targetAudience: o.targetAudience || "",
    coreProblem: o.coreProblem || "",
    uniqueApproach: o.uniqueApproach || "",
    packages: (o.packages || []).map((p) => ({
      name: p.name || "",
      tagline: p.tagline || "",
      positioning: p.positioning || "",
      scope: p.scope || [],
      deliverables: p.deliverables || [],
      price: Number(p.price) || 0,
      billingType: p.billingType || "one-time",
      estimatedROI: p.estimatedROI || "",
    })),
  };
}

const input =
  "w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/15 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none";
const label = "block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5";

const lines = (v: string) => v.split("\n");
const clean = (arr: string[]) => arr.map((s) => s.trim()).filter(Boolean);

export default function OfferEditor({
  initial,
  saving,
  error,
  onSave,
  saveLabel = "Save offer",
}: {
  initial: OfferDraft;
  saving: boolean;
  error?: string;
  onSave: (offer: OfferDraft) => void;
  saveLabel?: string;
}) {
  const [o, setO] = useState<OfferDraft>(initial);
  const set = <K extends keyof OfferDraft>(key: K, value: OfferDraft[K]) => setO((prev) => ({ ...prev, [key]: value }));
  const setPkg = (i: number, patch: Partial<PackageDraft>) =>
    set(
      "packages",
      o.packages.map((p, idx) => (idx === i ? { ...p, ...patch } : p))
    );

  return (
    <div className="space-y-5">
      <div>
        <label className={label}>Offer title</label>
        <input className={input} value={o.title} onChange={(e) => set("title", e.target.value)} />
      </div>
      <div>
        <label className={label}>Positioning statement</label>
        <textarea
          rows={2}
          className={`${input} resize-y`}
          value={o.uniqueApproach}
          onChange={(e) => set("uniqueApproach", e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Target client</label>
          <input className={input} value={o.targetAudience} onChange={(e) => set("targetAudience", e.target.value)} />
        </div>
        <div>
          <label className={label}>Category</label>
          <input className={input} value={o.category} onChange={(e) => set("category", e.target.value)} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={label}>Packages</span>
          {o.packages.length < 5 && (
            <button
              type="button"
              onClick={() =>
                set("packages", [
                  ...o.packages,
                  { name: "", tagline: "", positioning: "", scope: [], deliverables: [], price: 0, billingType: "one-time", estimatedROI: "" },
                ])
              }
              className="text-[11px] font-bold text-brand-pink flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add package
            </button>
          )}
        </div>

        {o.packages.map((p, i) => (
          <div key={i} className="p-4 rounded-xl border border-brand-purple/20 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input className={`${input} sm:col-span-5`} placeholder="Package name" value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} />
              <input
                type="number"
                min={0}
                className={`${input} sm:col-span-3`}
                placeholder="Price"
                value={p.price}
                onChange={(e) => setPkg(i, { price: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
              />
              <select
                className={`${input} sm:col-span-4`}
                value={p.billingType}
                onChange={(e) => setPkg(i, { billingType: e.target.value as PackageDraft["billingType"] })}
              >
                <option value="one-time">One-time</option>
                <option value="monthly">Monthly</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <input className={input} placeholder="Tagline" value={p.tagline} onChange={(e) => setPkg(i, { tagline: e.target.value })} />
            <input className={input} placeholder="Best for..." value={p.positioning} onChange={(e) => setPkg(i, { positioning: e.target.value })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <textarea
                rows={3}
                className={`${input} resize-y`}
                placeholder="Scope, one per line"
                value={p.scope.join("\n")}
                onChange={(e) => setPkg(i, { scope: lines(e.target.value) })}
              />
              <textarea
                rows={3}
                className={`${input} resize-y`}
                placeholder="Deliverables, one per line"
                value={p.deliverables.join("\n")}
                onChange={(e) => setPkg(i, { deliverables: lines(e.target.value) })}
              />
            </div>
            <input className={input} placeholder="Expected ROI" value={p.estimatedROI} onChange={(e) => setPkg(i, { estimatedROI: e.target.value })} />
            {o.packages.length > 1 && (
              <button
                type="button"
                onClick={() => set("packages", o.packages.filter((_, idx) => idx !== i))}
                className="text-[11px] text-rose-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove package
              </button>
            )}
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

      <button
        type="button"
        disabled={saving}
        onClick={() =>
          onSave({ ...o, packages: o.packages.map((p) => ({ ...p, scope: clean(p.scope), deliverables: clean(p.deliverables) })) })
        }
        className="w-full py-3 rounded-xl bg-brand-pink text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        <span>{saveLabel}</span>
      </button>
    </div>
  );
}
