"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, CheckCircle2, ArrowRight, Loader2, ShieldCheck } from "lucide-react";

interface PublicApplyClientProps {
  targetUserId: string;
  serviceProviderName: string;
}

export default function PublicApplyClient({
  targetUserId,
  serviceProviderName,
}: PublicApplyClientProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [budgetRange, setBudgetRange] = useState("$5,000 - $15,000");
  const [timeline, setTimeline] = useState("Immediate (Within 2 weeks)");
  const [projectDescription, setProjectDescription] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/leads/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId,
          name,
          email,
          company,
          website,
          budgetRange,
          timeline,
          projectDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit project application");
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "An error occurred while submitting. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0d0111] text-white font-sans selection:bg-brand-pink selection:text-white flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#130219]/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-white">Closr</span>
            <span className="text-brand-pink font-black text-2xl leading-none">.</span>
            <span className="text-[10px] text-brand-lilac/40 uppercase tracking-widest font-bold ml-2">
              CLIENT APPLICATION PORTAL
            </span>
          </div>

          <div className="text-xs text-brand-lilac/70">
            Applying to work with <strong className="text-white">{serviceProviderName}</strong>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-3xl mx-auto w-full px-6 py-12 flex-1">
        {submitted ? (
          <div className="p-12 rounded-3xl bg-[#130219] border border-emerald-500/30 text-center space-y-6 shadow-2xl">
            <div className="h-16 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">Application Received</h2>
              <p className="text-sm text-brand-lilac/80 max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{name}</strong>. Your project brief has been submitted directly to{" "}
                <strong>{serviceProviderName}</strong>. If there is a strong strategic fit, you will receive next steps and call scheduling details via email.
              </p>
            </div>

            <div className="pt-4 border-t border-white/5">
              <span className="text-[10px] text-brand-lilac/40 uppercase tracking-widest font-bold flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-pink" />
                POWERED BY CLOSR REVENUE INFRASTRUCTURE
              </span>
            </div>
          </div>
        ) : (
          <div className="p-8 md:p-10 rounded-3xl bg-[#130219]/90 border border-brand-purple/20 space-y-8 shadow-2xl backdrop-blur-xl">
            <div className="space-y-2 border-b border-white/5 pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-pink/10 border border-brand-pink/20 text-brand-pink text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Project Scope & Intake</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white">
                Work with {serviceProviderName}
              </h1>
              <p className="text-xs text-brand-lilac/70 leading-relaxed">
                Please complete the questions below so we can evaluate project alignment, scope requirements, and prepare for our discussion.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Row 1: Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elena Rostova"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink transition-all"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="elena@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink transition-all"
                  />
                </div>
              </div>

              {/* Row 2: Company & Website */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Company / Brand Name
                  </label>
                  <input
                    type="text"
                    placeholder="Acme Innovations"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink transition-all"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Website or Social Profile
                  </label>
                  <input
                    type="text"
                    placeholder="https://company.com"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink transition-all"
                  />
                </div>
              </div>

              {/* Row 3: Budget Range & Timeline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Allocated Project Budget *
                  </label>
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white focus:outline-none focus:border-brand-pink transition-all"
                  >
                    <option value="$2,500 - $5,000">$2,500 - $5,000</option>
                    <option value="$5,000 - $15,000">$5,000 - $15,000 (Recommended Core)</option>
                    <option value="$15,000 - $35,000">$15,000 - $35,000 (Growth/Scale)</option>
                    <option value="$35,000+">$35,000+ (Enterprise Transformation)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                    Target Kickoff Timeline *
                  </label>
                  <select
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white focus:outline-none focus:border-brand-pink transition-all"
                  >
                    <option value="Immediate (Within 2 weeks)">Immediate (Within 2 weeks)</option>
                    <option value="1 Month">Within 30 Days</option>
                    <option value="1-3 Months">1 - 3 Months</option>
                    <option value="Planning / Exploring">Exploring Options</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Project Description */}
              <div>
                <label className="text-[11px] font-bold text-brand-lilac uppercase block mb-1.5">
                  What is the primary bottleneck or objective you need solved? *
                </label>
                <textarea
                  rows={5}
                  required
                  placeholder="Detail your current situation, what you've tried so far, and what a successful engagement looks like for your business..."
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-xs text-white placeholder:text-brand-lilac/30 focus:outline-none focus:border-brand-pink resize-none leading-relaxed transition-all"
                />
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-xl bg-brand-pink text-white text-xs font-black uppercase tracking-wider hover:bg-opacity-95 transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,6,109,0.35)] cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting & Scoring Application...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Application for Review</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 text-center text-xs text-brand-lilac/40">
        Secured and encrypted by Closr AI Revenue Infrastructure
      </footer>
    </div>
  );
}
