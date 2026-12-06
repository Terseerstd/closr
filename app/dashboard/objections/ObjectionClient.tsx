"use client";

import { useState, useEffect } from "react";
import {
  ShieldAlert,
  Sparkles,
  Copy,
  Check,
  Save,
  Loader2,
  AlertCircle
} from "lucide-react";

interface SavedObjection {
  _id: string;
  clientName?: string;
  category: string;
  outcome: string;
  objectionText: string;
  selectedScript?: string;
}

interface ObjectionResponse {
  approach: string;
  headline: string;
  script: string;
  psychologicalMechanism: string;
}

export default function ObjectionClient() {
  const [activeTab, setActiveTab] = useState<"generator" | "library" | "history">("generator");

  // Form State
  const [clientName, setClientName] = useState("");
  const [dealContext, setDealContext] = useState("");
  const [objectionText, setObjectionText] = useState("");
  const [category, setCategory] = useState<string>("price_budget");

  // Response State
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [detectedRootCause, setDetectedRootCause] = useState("");
  const [responses, setResponses] = useState<ObjectionResponse[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // History State
  const [savedObjections, setSavedObjections] = useState<SavedObjection[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory();
    }
  }, [activeTab]);

  async function fetchHistory() {
    try {
      setLoadingHistory(true);
      const res = await fetch("/api/objections");
      const data = await res.json();
      if (res.ok) {
        setSavedObjections(data.objections || []);
      }
    } catch (err) {
      console.error("Failed to fetch objections history", err);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!objectionText.trim()) return;

    setIsGenerating(true);
    setError("");
    setSavedSuccess(false);

    try {
      const res = await fetch("/api/objections/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectionText,
          clientName,
          dealContext,
          category,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate response tactics");
      }

      setDetectedRootCause(data.detectedRootCause || "");
      setResponses(data.responses || []);
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : "") || "Something went wrong while generating response");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopy(text: string, idx: number) {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  }

  async function handleSaveLog(selectedScriptText?: string) {
    setIsSaving(true);
    try {
      const res = await fetch("/api/objections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: clientName || "Prospective Client",
          dealContext,
          objectionText,
          category,
          responses,
          selectedScript: selectedScriptText || responses[0]?.script,
          outcome: "pending",
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save objection", err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdateOutcome(id: string, newOutcome: string) {
    try {
      const res = await fetch("/api/objections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, outcome: newOutcome }),
      });
      if (res.ok) {
        setSavedObjections((prev) =>
          prev.map((o) => (o._id === id ? { ...o, outcome: newOutcome } : o))
        );
      }
    } catch (err) {
      console.error("Failed to update outcome", err);
    }
  }

  // Pre-built Service Objection Library
  const libraryData = [
    {
      category: "Price & Budget",
      objection: "Your price is higher than the other agency we talked to.",
      mechanism: "Reframe from commodity labor to risk asymmetry and cost of failure.",
      script:
        "Totally understand price is top of mind. When clients choose us over lower-cost alternatives, it's usually because fixing a botched execution costs 3x what doing it right the first time does. What specific outcome is non-negotiable for this launch?",
    },
    {
      category: "Timing & Urgency",
      objection: "We like this, but let's revisit next quarter after we finish our internal reorganization.",
      mechanism: "Expose the invisible bleeding cost of inaction while remaining polite.",
      script:
        "That makes complete sense if priorities have shifted. Just to make sure we're aligned: what is the cost to your team of leaving this bottleneck unsolved for another 90 days? If delaying costs more than our fee, we could do a phased rollout now.",
    },
    {
      category: "Trust & Risk",
      objection: "How do we know this will actually work for our specific industry?",
      mechanism: "Direct proof anchoring + milestone milestone de-risking.",
      script:
        "Fair skepticism. While domain nuances exist, the underlying conversion mechanics are identical. To remove that risk entirely: we tie our Phase 1 milestone deliverables to your initial KPI check before proceeding to Phase 2.",
    },
    {
      category: "Authority & Decision Maker",
      objection: "I need to share this proposal with my CEO/board and see what they say.",
      mechanism: "Equip the internal champion with the executive ROI narrative.",
      script:
        "Understood. When business cases go to the CEO, they usually filter through three questions: EBITDA impact, timeline, and risk. Would it be helpful if I drafted a 1-page executive briefing bulleted specifically for your CEO's priorities?",
    },
    {
      category: "Scope & Do It In-House",
      objection: "We're thinking of just having our in-house team handle this instead.",
      mechanism: "Contrast internal opportunity cost and velocity vs. dedicated specialization.",
      script:
        "Your internal team is definitely capable. The trade-off is velocity and opportunity cost: pulling them onto this delays their core product roadmap. We bring the pre-built playbook so they don't have to spend 6 months inventing it from scratch.",
    },
  ];

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-purple/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="h-4 w-4" />
            <span>Module 6: Objection Handling System</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mt-1">AI Sales Objection Engine</h1>
          <p className="text-xs text-brand-lilac/70 mt-1">
            Turn deal-killing client hesitations into high-ticket commitments with real-time AI scripts.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-[#130219] p-1 rounded-xl border border-brand-purple/20 text-xs font-bold">
          <button
            onClick={() => setActiveTab("generator")}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === "generator" ? "bg-brand-pink text-white" : "text-brand-lilac hover:text-white"
            }`}
          >
            Help Me Respond
          </button>
          <button
            onClick={() => setActiveTab("library")}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === "library" ? "bg-brand-pink text-white" : "text-brand-lilac hover:text-white"
            }`}
          >
            Tactics Library
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === "history" ? "bg-brand-pink text-white" : "text-brand-lilac hover:text-white"
            }`}
          >
            Logged Deals
          </button>
        </div>
      </div>

      {/* Tab 1: AI Objection Generator */}
      {activeTab === "generator" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form (5 cols) */}
          <div className="lg:col-span-5 p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/60 space-y-5">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <Sparkles className="h-4 w-4 text-brand-pink" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Deconstruct Client Objection
              </h3>
            </div>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold text-brand-lilac/70 block uppercase mb-1">
                  Objection Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white focus:outline-none focus:border-brand-pink"
                >
                  <option value="price_budget">Price / &ldquo;Too Expensive&rdquo; / Budget</option>
                  <option value="timing_urgency">Timing / &ldquo;Let&apos;s Revisit Next Quarter&rdquo;</option>
                  <option value="trust_risk">Trust / Risk / &ldquo;Will this work for us?&rdquo;</option>
                  <option value="competitor_scope">Competitor / &ldquo;We can do this in-house&rdquo;</option>
                  <option value="authority_decision">Authority / &ldquo;Need to ask my partner/board&rdquo;</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-brand-lilac/70 block uppercase mb-1">
                  What Did The Prospect Say or Email? *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder='Paste client email, Slack, or note: e.g. "We love the proposal but $8,500 is way above what we budgeted for this phase..."'
                  value={objectionText}
                  onChange={(e) => setObjectionText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink resize-none leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac/70 block uppercase mb-1">
                    Client / Company Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Corp"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac/70 block uppercase mb-1">
                    Context / Proposed Scope
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. $8.5k 6-week growth sprint"
                    value={dealContext}
                    onChange={(e) => setDealContext(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isGenerating || !objectionText.trim()}
                className="w-full py-3 rounded-xl bg-brand-pink text-white text-xs font-black uppercase tracking-wider hover:bg-opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_15px_rgba(255,6,109,0.3)] cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Sales Psychology...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate 3 Closing Responses</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Responses Output (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {detectedRootCause && (
              <div className="p-4 rounded-xl border border-brand-orange/30 bg-[#2c0f33]/40 space-y-1">
                <span className="text-[10px] font-bold text-brand-orange uppercase tracking-wider">
                  Root Cause Diagnosis
                </span>
                <p className="text-xs text-brand-lilac/90 leading-relaxed font-medium">
                  {detectedRootCause}
                </p>
              </div>
            )}

            {responses.length === 0 && !isGenerating && (
              <div className="p-12 rounded-2xl border border-dashed border-brand-purple/15 bg-[#130219]/20 text-center space-y-3">
                <ShieldAlert className="h-8 w-8 text-brand-lilac/30 mx-auto" />
                <h4 className="text-sm font-bold text-white">No Objection Loaded Yet</h4>
                <p className="text-xs text-brand-lilac/50 max-w-sm mx-auto leading-relaxed">
                  Enter an objection or paste an actual client email on the left. Closr will deconstruct their fear and generate 3 custom scripts without discounting.
                </p>
              </div>
            )}

            {isGenerating && (
              <div className="p-16 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 text-center space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-brand-pink mx-auto" />
                <h4 className="text-sm font-bold text-white">Deconstructing Psychological Hesitation</h4>
                <p className="text-xs text-brand-lilac/60">
                  Formulating direct reframe, calibrated diagnostic questions, and risk reversal strategies...
                </p>
              </div>
            )}

            {responses.map((resp, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border border-brand-purple/15 bg-[#130219]/70 space-y-3.5 hover:border-brand-pink/30 transition-all shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-pink/15 text-brand-pink text-[10px] font-black uppercase tracking-wider border border-brand-pink/20">
                      Strategy {idx + 1}: {resp.approach}
                    </span>
                    <span className="text-xs font-bold text-white">• {resp.headline}</span>
                  </div>

                  <button
                    onClick={() => handleCopy(resp.script, idx)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-brand-lilac hover:text-white transition-colors flex items-center gap-1 text-[10px] font-bold"
                    title="Copy Script"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-green-400" />
                        <span className="text-green-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* The Script */}
                <div className="p-4 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white leading-relaxed font-sans whitespace-pre-wrap select-all">
                  {resp.script}
                </div>

                {/* Psychological Mechanism */}
                <div className="flex items-start gap-2 text-[10px] text-brand-lilac/70">
                  <span className="font-bold text-brand-orange uppercase shrink-0">Why It Works:</span>
                  <span>{resp.psychologicalMechanism}</span>
                </div>
              </div>
            ))}

            {responses.length > 0 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => handleSaveLog()}
                  disabled={isSaving}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer border border-white/10"
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>Save to Deal Objection Log</span>
                </button>

                {savedSuccess && (
                  <span className="text-xs text-green-400 font-bold flex items-center gap-1">
                    <Check className="h-4 w-4" />
                    <span>Saved to your log history!</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Tactics Library */}
      {activeTab === "library" && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#130219]/60 border border-brand-purple/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Battle-Tested High-Ticket Objection Scripts</h3>
              <p className="text-xs text-brand-lilac/70 mt-0.5">
                Pre-trained response frameworks for consulting, agencies, coaches, and freelancers.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-brand-pink/10 text-brand-pink text-xs font-bold border border-brand-pink/20">
              5 Core Categories
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {libraryData.map((item, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-[#130219]/60 border border-brand-purple/15 space-y-3 hover:border-brand-purple/30 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-wider text-brand-orange">
                      {item.category}
                    </span>
                    <button
                      onClick={() => handleCopy(item.script, 100 + idx)}
                      className="text-brand-lilac hover:text-white p-1"
                    >
                      {copiedIndex === 100 + idx ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-white">&ldquo;{item.objection}&rdquo;</h4>
                  <p className="text-[11px] text-brand-lilac/70 italic">Mechanism: {item.mechanism}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#1d0225] border border-white/5 text-xs text-white/90 leading-relaxed font-sans">
                  {item.script}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: History & Logged Deals */}
      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-brand-purple/10 pb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Your Saved Objection Audit Trail</h3>
              <p className="text-xs text-brand-lilac/70">
                Track and monitor how your objection responses performed on active deals.
              </p>
            </div>
            <button
              onClick={fetchHistory}
              className="text-xs font-bold text-brand-pink hover:underline"
            >
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div className="py-12 text-center text-xs text-brand-lilac flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand-pink" />
              <span>Loading logged objections...</span>
            </div>
          ) : savedObjections.length === 0 ? (
            <div className="p-12 text-center text-xs text-brand-lilac/50 border border-dashed border-white/10 rounded-2xl">
              No saved objections logged yet. Generate a response in the generator and click &ldquo;Save to Deal Objection Log&rdquo;.
            </div>
          ) : (
            <div className="space-y-4">
              {savedObjections.map((obj) => (
                <div
                  key={obj._id}
                  className="p-5 rounded-2xl bg-[#130219]/70 border border-brand-purple/15 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        {obj.clientName || "Prospective Client"}
                      </span>
                      <span className="text-[10px] text-brand-lilac/60 capitalize">
                        • {obj.category.replace("_", " ")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-brand-lilac/60 uppercase font-bold">Outcome:</span>
                      <select
                        value={obj.outcome}
                        onChange={(e) => handleUpdateOutcome(obj._id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-[#1d0225] border border-brand-purple/30 text-[10px] font-bold text-white focus:outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="resolved_won">Resolved (Deal Won)</option>
                        <option value="still_stalled">Still Stalled</option>
                        <option value="lost">Lost</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-brand-pink uppercase tracking-wider block mb-1">
                      Client Stated:
                    </span>
                    <p className="text-xs text-white/90 italic bg-[#1d0225] p-3 rounded-xl border border-white/5">
                      &ldquo;{obj.objectionText}&rdquo;
                    </p>
                  </div>

                  {obj.selectedScript && (
                    <div>
                      <span className="text-[10px] font-bold text-brand-orange uppercase tracking-wider block mb-1">
                        Chosen Response Script:
                      </span>
                      <p className="text-xs text-white/90 bg-[#1d0225]/60 p-3 rounded-xl border border-brand-purple/10 leading-relaxed">
                        {obj.selectedScript}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
