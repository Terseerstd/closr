"use client";

import { useState, useEffect, useCallback } from "react";
import { Briefcase, Eye, Loader2, ExternalLink, Plus, GripVertical, Lock } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@/lib/money";

type Status = "draft" | "sent" | "viewed" | "signed" | "paid";

interface Deal {
  _id: string;
  title: string;
  clientName: string;
  clientCompany?: string;
  publicSlug: string;
  status: Status;
  selectedTierName?: string;
  pricingTiers?: { name: string; price: number; recommended?: boolean }[];
  payment?: { amount?: number; currency?: string };
  analytics?: { opensCount?: number };
}

// Stages the owner can move deals between. Signed and paid are set by the client's actions only.
const MANUAL: Status[] = ["draft", "sent", "viewed"];

const columns: { key: Status; label: string; color: string }[] = [
  { key: "draft", label: "Draft", color: "text-brand-lilac" },
  { key: "sent", label: "Proposal Sent", color: "text-brand-orange" },
  { key: "viewed", label: "Viewed (High Intent)", color: "text-brand-pink" },
  { key: "signed", label: "Signed", color: "text-green-400" },
  { key: "paid", label: "Paid & Closed", color: "text-emerald-400" },
];

function dealValue(d: Deal) {
  const tiers = d.pricingTiers || [];
  const tier = tiers.find((t) => t.name === d.selectedTierName) || tiers.find((t) => t.recommended) || tiers[0];
  return d.payment?.amount || tier?.price || 0;
}

export default function PipelineClient({ query = "" }: { query?: string }) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const [error, setError] = useState("");

  const fetchDeals = useCallback(async () => {
    try {
      const res = await fetch("/api/proposals");
      const data = await res.json();
      if (res.ok) setDeals(data.proposals || []);
    } catch (err) {
      console.error("Failed to fetch proposals for pipeline", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load after mount; state updates happen once the request resolves.
    void Promise.resolve().then(fetchDeals);
  }, [fetchDeals]);

  async function moveDeal(id: string, to: Status) {
    const deal = deals.find((d) => d._id === id);
    if (!deal || deal.status === to || !MANUAL.includes(to) || !MANUAL.includes(deal.status)) return;

    const previous = deal.status;
    setError("");
    setDeals((ds) => ds.map((d) => (d._id === id ? { ...d, status: to } : d))); // optimistic

    try {
      const res = await fetch(`/api/dashboard/proposals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: to }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not move deal");
    } catch (err) {
      setDeals((ds) => ds.map((d) => (d._id === id ? { ...d, status: previous } : d)));
      setError(err instanceof Error ? err.message : "Could not move deal");
    }
  }

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <Briefcase className="h-4 w-4" />
            <span>Deal Pipeline</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">Revenue Pipeline</h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            Drag deals between Draft, Sent and Viewed. Signed and Paid update automatically when your client acts.
          </p>
        </div>

        <Link
          href="/dashboard/proposals"
          className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-[0_0_15px_rgba(255,6,109,0.3)] self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>NEW PROPOSAL</span>
        </Link>
      </div>

      {query && (
        <div className="flex items-center gap-3 text-xs text-brand-lilac">
          <span>
            Showing deals matching <strong className="text-white">&ldquo;{query}&rdquo;</strong>
          </span>
          <Link href="/dashboard/pipeline" className="text-brand-pink hover:underline">
            Clear
          </Link>
        </div>
      )}

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-brand-lilac py-12 justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-brand-pink" />
          <span>Loading pipeline...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start overflow-x-auto pb-6">
          {columns.map((col) => {
            const needle = query.trim().toLowerCase();
            const columnDeals = deals.filter(
              (d) =>
                d.status === col.key &&
                (!needle ||
                  [d.title, d.clientName, d.clientCompany].some((v) => v?.toLowerCase().includes(needle)))
            );
            const total = columnDeals.reduce((sum, d) => sum + dealValue(d), 0);
            const droppable = MANUAL.includes(col.key);
            const dragging = dragId ? deals.find((d) => d._id === dragId) : null;
            const canDropHere = Boolean(droppable && dragging && dragging.status !== col.key);

            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  if (canDropHere) {
                    e.preventDefault();
                    setOverCol(col.key);
                  }
                }}
                onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain");
                  setOverCol(null);
                  setDragId(null);
                  if (id) moveDeal(id, col.key);
                }}
                className={`p-4 rounded-2xl border bg-[#130219]/40 space-y-4 min-w-[240px] transition-colors ${
                  overCol === col.key ? "border-brand-pink/60 bg-brand-pink/5" : "border-brand-purple/10"
                } ${dragging && !droppable ? "opacity-60" : ""}`}
              >
                <div className="border-b border-white/5 pb-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${col.color}`}>{col.label}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/5 text-[10px] font-black text-white">
                      {columnDeals.length}
                    </span>
                  </div>
                  <span className="text-[10px] text-brand-lilac/50">{formatMoney(total)}</span>
                </div>

                <div className="space-y-3 min-h-16">
                  {columnDeals.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-white/5 text-center text-[10px] text-brand-lilac/40">
                      {droppable ? "Drop deals here" : "No deals in stage"}
                    </div>
                  ) : (
                    columnDeals.map((deal) => {
                      const movable = MANUAL.includes(deal.status);
                      return (
                        <div
                          key={deal._id}
                          draggable={movable}
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", deal._id);
                            e.dataTransfer.effectAllowed = "move";
                            setDragId(deal._id);
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setOverCol(null);
                          }}
                          className={`p-4 rounded-xl border border-brand-purple/15 bg-[#1d0225]/60 hover:border-brand-pink/40 transition-all space-y-3 shadow-md group ${
                            movable ? "cursor-grab active:cursor-grabbing" : ""
                          } ${dragId === deal._id ? "opacity-40" : ""}`}
                        >
                          <div className="flex items-start gap-2">
                            {movable ? (
                              <GripVertical className="h-3.5 w-3.5 text-brand-lilac/30 shrink-0 mt-0.5" />
                            ) : (
                              <Lock className="h-3 w-3 text-brand-lilac/30 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-brand-orange">
                                {deal.clientCompany || "Private Client"}
                              </span>
                              <h4 className="text-xs font-bold text-white mt-0.5 group-hover:text-brand-pink transition-colors">
                                {deal.title}
                              </h4>
                              <p className="text-[10px] text-brand-lilac/60 mt-0.5">{deal.clientName}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[10px] pt-2 border-t border-white/5 text-brand-lilac/80">
                            <span className="font-bold text-white">{formatMoney(dealValue(deal), deal.payment?.currency)}</span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3 text-brand-pink" />
                              {deal.analytics?.opensCount || 0} views
                            </span>
                          </div>

                          {/* Touch devices can't drag: a stage picker as fallback */}
                          {movable && (
                            <select
                              value={deal.status}
                              onChange={(e) => moveDeal(deal._id, e.target.value as Status)}
                              className="md:hidden w-full px-2 py-1.5 rounded-lg bg-[#130219] border border-white/10 text-[10px] text-white"
                              aria-label="Move to stage"
                            >
                              {MANUAL.map((s) => (
                                <option key={s} value={s}>
                                  {columns.find((c) => c.key === s)?.label}
                                </option>
                              ))}
                            </select>
                          )}

                          <Link
                            href={`/proposal/${deal.publicSlug}`}
                            target="_blank"
                            className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-brand-pink hover:text-white text-[10px] font-extrabold text-brand-lilac flex items-center justify-center gap-1 transition-all"
                          >
                            <span>OPEN PROPOSAL</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
