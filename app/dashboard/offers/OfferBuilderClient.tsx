"use client";

import { useState, useEffect, useCallback } from "react";
import { Sparkles, Loader2, Pencil, Trash2, X } from "lucide-react";
import OfferEditor, { OfferDraft, normalizeOffer } from "@/components/OfferEditor";
import { formatMoney } from "@/lib/money";

interface SavedOffer extends OfferDraft {
  _id: string;
}

export default function OfferBuilderClient() {
  const [offers, setOffers] = useState<SavedOffer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form input state
  const [category, setCategory] = useState("Consulting & Strategy");
  const [targetAudience, setTargetAudience] = useState("");
  const [coreProblem, setCoreProblem] = useState("");
  const [expertise, setExpertise] = useState("");
  const [priceRange, setPriceRange] = useState("");

  // Offer open in the editor: a fresh AI draft (no id) or a saved offer being edited
  const [editing, setEditing] = useState<{ key: number; id?: string; data: OfferDraft } | null>(null);

  const fetchOffers = useCallback(async () => {
    try {
      const res = await fetch("/api/offers");
      const data = await res.json();
      if (res.ok) setOffers(data.offers || []);
    } catch (err) {
      console.error("Failed to fetch offers", err);
    } finally {
      setLoadingOffers(false);
    }
  }, []);

  useEffect(() => {
    // Load after mount; state updates happen once the request resolves.
    void Promise.resolve().then(fetchOffers);
  }, [fetchOffers]);

  async function handleGenerateOffer(e: React.FormEvent) {
    e.preventDefault();
    setIsGenerating(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/offers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, targetAudience, coreProblem, expertise, priceRange }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate offer framework");

      setEditing({ key: Date.now(), data: normalizeOffer({ ...data.offer, category, targetAudience, coreProblem }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveOffer(offer: OfferDraft) {
    if (!editing) return;
    setIsSaving(true);
    setError("");

    try {
      const res = await fetch(editing.id ? `/api/dashboard/offers/${editing.id}` : "/api/offers", {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...offer, coreProblem: offer.coreProblem || coreProblem }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save offer");

      setNotice(editing.id ? "Offer updated." : "Offer saved to your library.");
      setEditing(null);
      fetchOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save offer");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteOffer(offer: SavedOffer) {
    if (!window.confirm(`Delete "${offer.title}"? Proposals already built from it are not affected.`)) return;
    setBusyId(offer._id);
    try {
      const res = await fetch(`/api/dashboard/offers/${offer._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete offer");
      if (editing?.id === offer._id) setEditing(null);
      setNotice("Offer deleted.");
      fetchOffers();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to delete offer");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>Module 1</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">AI Offer Builder</h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            Transform raw expertise into clear, high-converting 3-tier offer packages.
          </p>
        </div>
      </div>

      {/* Grid: Form Input + AI Generated Offer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Intake Wizard */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 space-y-5">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Offer Parameters</span>
          </h2>

          <form onSubmit={handleGenerateOffer} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5">
                Service Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white focus:border-brand-pink outline-none"
              >
                <option value="Consulting & Strategy">Consulting & Strategy</option>
                <option value="Freelance Development / Design">Freelance Development / Design</option>
                <option value="Executive / Business Coaching">Executive / Business Coaching</option>
                <option value="Digital Agency Services">Digital Agency Services</option>
                <option value="Creator / Advisory Services">Creator / Advisory Services</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5">
                Target Client Persona
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. Fintech startups, Series A, 20-50 staff"
                className="w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5">
                Core Problem Solved
              </label>
              <textarea
                value={coreProblem}
                onChange={(e) => setCoreProblem(e.target.value)}
                rows={2}
                placeholder="e.g. High lead churn, slow proposal cycles"
                className="w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5">
                Your Primary Skills & Methodologies
              </label>
              <textarea
                value={expertise}
                onChange={(e) => setExpertise(e.target.value)}
                rows={2}
                placeholder="e.g. Sales architecture, custom software build"
                className="w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5">
                Target Price Tier
              </label>
              <input
                type="text"
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                placeholder={`e.g. ${formatMoney(500000)} - ${formatMoney(2000000)}`}
                className="w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/10 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none"
              />
            </div>

            {error && !editing && <p className="text-xs text-rose-400 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3.5 rounded-xl bg-linear-to-r from-brand-pink to-brand-purple text-xs font-extrabold text-white hover:opacity-95 transition-all shadow-[0_0_20px_rgba(255,6,109,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI IS ARCHITECTING OFFER...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>GENERATE OFFER FRAMEWORK</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: AI Offer Output Display */}
        <div className="lg:col-span-7 space-y-6">
          {notice && (
            <div className="p-3 rounded-xl bg-green-950/40 border border-green-500/30 flex items-center justify-between gap-3 text-xs text-green-200">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} className="cursor-pointer" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {editing ? (
            <div className="p-6 rounded-2xl border border-brand-pink/30 bg-[#130219]/60 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-brand-pink">
                    {editing.id ? "Editing saved offer" : "AI draft · edit anything"}
                  </span>
                  <p className="text-xs text-brand-lilac/70 mt-1">Adjust packages and prices, then save to your library.</p>
                </div>
                <button onClick={() => setEditing(null)} className="text-brand-lilac/60 hover:text-white cursor-pointer" aria-label="Close editor">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <OfferEditor
                key={editing.key}
                initial={editing.data}
                saving={isSaving}
                error={error}
                onSave={handleSaveOffer}
                saveLabel={editing.id ? "Save changes" : "Save to library"}
              />
            </div>
          ) : (
            <div className="p-12 rounded-2xl border border-dashed border-brand-purple/20 bg-[#130219]/20 text-center flex flex-col items-center justify-center space-y-3">
              <div className="p-4 rounded-full bg-brand-purple/10 text-brand-pink">
                <Sparkles className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-white">No Offer Draft Generated Yet</h3>
              <p className="text-xs text-brand-lilac/60 max-w-sm">
                Fill out your service parameters on the left and click &ldquo;Generate Offer Framework&rdquo; to architect your 3-tier offer packages.
              </p>
            </div>
          )}

          {/* Saved Offers Library */}
          <div className="p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center justify-between">
              <span>Saved Offer Library</span>
              <span className="text-xs text-brand-lilac/50 font-normal">{offers.length} Offers</span>
            </h3>

            {loadingOffers ? (
              <div className="flex items-center gap-2 text-xs text-brand-lilac py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading saved offers...</span>
              </div>
            ) : offers.length === 0 ? (
              <p className="text-xs text-brand-lilac/50 py-2">No saved offers found in your library.</p>
            ) : (
              <div className="space-y-3">
                {offers.map((offer) => (
                  <div
                    key={offer._id}
                    className="p-4 rounded-xl border border-brand-purple/10 bg-[#1d0225]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand-purple/30 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-brand-pink/20 text-brand-pink uppercase tracking-wide">
                          {offer.category}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-1">{offer.title}</h4>
                      <p className="text-[10px] text-brand-lilac/60 mt-0.5">
                        Target: {offer.targetAudience} • {offer.packages?.length || 0} Package Tiers
                      </p>
                    </div>

                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <div className="flex items-center gap-2 text-[10px] font-bold text-white">
                        {offer.packages?.map((p, pIdx) => (
                          <span key={pIdx} className="px-2 py-1 rounded bg-white/5 border border-white/5">
                            {formatMoney(p.price)}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setError("");
                            setEditing({ key: Date.now(), id: offer._id, data: normalizeOffer(offer as unknown as Record<string, unknown>) });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-white hover:bg-white/10 flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteOffer(offer)}
                          disabled={busyId === offer._id}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-rose-300 hover:bg-white/10 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
