"use client";

import { useState, useRef } from "react";
import PrintButton from "@/components/PrintButton";
import type { PublicProposal, PublicTier } from "@/lib/publicProposal";
import {
  Check,
  ShieldCheck,
  CreditCard,
  Sparkles,
  Lock,
  Loader2,
  PartyPopper,
  RotateCcw,
  PenTool
} from "lucide-react";

interface PublicProposalClientProps {
  proposal: PublicProposal;
  slug: string;
  currency: string;
  paymentNotice?: "failed" | "unverified" | null;
  ownerPreview?: boolean;
}

export default function PublicProposalClient({
  proposal: initialProposal,
  slug,
  currency,
  paymentNotice = null,
  ownerPreview = false,
}: PublicProposalClientProps) {
  const [proposal, setProposal] = useState(initialProposal);
  const [selectedTier, setSelectedTier] = useState<string>(
    proposal.selectedTierName || proposal.pricingTiers?.[0]?.name || ""
  );

  // E-Signature state
  const [signerName, setSignerName] = useState("");
  const [isSubmittingSign, setIsSubmittingSign] = useState(false);
  const [signSuccess, setSignSuccess] = useState(proposal.signature?.signed || false);
  const [signError, setSignError] = useState("");

  // Interactive Canvas Signature Pad
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Payment state
  const [isSubmittingPay, setIsSubmittingPay] = useState(false);
  const [payError, setPayError] = useState<string>(
    paymentNotice === "failed"
      ? "We could not confirm your payment. If you were charged, please contact us with your payment reference."
      : paymentNotice === "unverified"
        ? "Your payment is being confirmed. Refresh this page in a minute to see the update."
        : ""
  );
  const paySuccess = Boolean(proposal.payment?.paid);

  const formatMoney = (amount: number | undefined) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: proposal.payment?.currency || currency,
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const activeTierObj = proposal.pricingTiers?.find((t: PublicTier) => t.name === selectedTier) || proposal.pricingTiers?.[0];

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setIsDrawing(true);
    setHasDrawn(true);
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ff066d";
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  }

  async function handleSignProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!signerName.trim()) return;

    if (!canvasRef.current || !hasDrawn) {
      setSignError("Please draw your signature in the pad above.");
      return;
    }

    setIsSubmittingSign(true);
    setSignError("");
    const signatureDataUrl = canvasRef.current.toDataURL("image/png");

    try {
      const res = await fetch(`/api/proposals/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sign",
          signedByName: signerName,
          signatureDataUrl,
          selectedTierName: selectedTier,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not save your signature. Please try again.");
      }
      setSignSuccess(true);
      if (data.proposal) setProposal(data.proposal);
    } catch (err) {
      console.error("Signature failed", err);
      setSignError(err instanceof Error ? err.message : "Could not save your signature. Please try again.");
    } finally {
      setIsSubmittingSign(false);
    }
  }

  async function handlePayment() {
    setIsSubmittingPay(true);
    setPayError("");
    try {
      const res = await fetch(`/api/proposals/${slug}/pay`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.authorizationUrl) {
        throw new Error(data.error || "Could not start payment. Please try again.");
      }
      // Hand off to Paystack checkout; Paystack redirects back to this page with ?reference=...
      window.location.assign(data.authorizationUrl);
    } catch (err) {
      console.error("Payment failed", err);
      setPayError(err instanceof Error ? err.message : "Could not start payment. Please try again.");
      setIsSubmittingPay(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0d0111] text-white font-sans selection:bg-brand-pink selection:text-white print:[filter:invert(1)_hue-rotate(180deg)] print:[print-color-adjust:exact]">
      {/* Top Banner Header */}
      <header className="border-b border-white/10 bg-[#130219]/80 backdrop-blur-md sticky top-0 z-30 px-6 py-4 print:static">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-white">Closr</span>
            <span className="text-brand-pink font-black text-2xl leading-none">.</span>
            <span className="text-[10px] text-brand-lilac/40 uppercase tracking-widest font-bold ml-2 hidden sm:inline-block">
              VERIFIED PROPOSAL
            </span>
          </div>

          <div className="flex items-center gap-3">
            <PrintButton className="text-xs text-brand-lilac/70 hover:text-white" />
            <span className="text-xs text-brand-lilac/70 hidden md:inline-block">
              Prepared for <strong className="text-white">{proposal.clientCompany || proposal.clientName}</strong>
            </span>
            {paySuccess ? (
              <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-bold border border-green-500/30 flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5" />
                <span>Paid & Retained</span>
              </span>
            ) : signSuccess ? (
              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold border border-blue-500/30 flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5" />
                <span>Agreement Signed</span>
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-brand-pink/20 text-brand-pink text-xs font-bold border border-brand-pink/30 flex items-center gap-1.5 animate-pulse">
                <span>Action Required</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {ownerPreview && (
        <div className="bg-brand-purple/30 border-b border-brand-purple/40 px-6 py-2.5 text-center text-xs text-white print:hidden">
          Owner preview{proposal.status === "draft" ? " · this draft is only visible to you until you send it" : " · your own views are not counted"}
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        {/* Title Hero */}
        <div className="space-y-4 border-b border-white/10 pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-pink/10 border border-brand-pink/20 text-brand-pink text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Interactive Engagement Proposal</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
            {proposal.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-brand-lilac/70 pt-2">
            <span>Client: <strong className="text-white">{proposal.clientName}</strong></span>
            {proposal.clientCompany && (
              <span>Company: <strong className="text-white">{proposal.clientCompany}</strong></span>
            )}
            <span>Created: <strong className="text-white">{new Date(proposal.createdAt).toLocaleDateString()}</strong></span>
          </div>
        </div>

        {/* Section 1: Problem Statement */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2 border-b border-white/5 pb-2">
            <span className="text-brand-pink font-mono text-sm">01.</span>
            <span>Problem Assessment & Current Bottlenecks</span>
          </h2>
          <div className="p-6 rounded-2xl bg-[#130219]/70 border border-brand-purple/15 text-sm leading-relaxed text-brand-lilac/90 whitespace-pre-wrap font-sans">
            {proposal.problemStatement}
          </div>
        </section>

        {/* Section 2: Proposed Solution */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2 border-b border-white/5 pb-2">
            <span className="text-brand-pink font-mono text-sm">02.</span>
            <span>Tailored Solution Architecture</span>
          </h2>
          <div className="p-6 rounded-2xl bg-[#130219]/70 border border-brand-purple/15 text-sm leading-relaxed text-brand-lilac/90 whitespace-pre-wrap font-sans">
            {proposal.proposedSolution}
          </div>
        </section>

        {/* Section 3: Deliverables */}
        {proposal.deliverables && proposal.deliverables.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2 border-b border-white/5 pb-2">
              <span className="text-brand-pink font-mono text-sm">03.</span>
              <span>Scope of Deliverables</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {proposal.deliverables.map((item: string, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#130219]/50 border border-brand-purple/10 flex items-start gap-3"
                >
                  <div className="h-5 w-5 rounded-full bg-brand-pink/20 text-brand-pink flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                    ✓
                  </div>
                  <span className="text-xs font-medium text-white/90 leading-relaxed">{item}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Pricing Tiers & Package Selection */}
        <section className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2 border-b border-white/5 pb-2">
              <span className="text-brand-pink font-mono text-sm">04.</span>
              <span>Select Your Investment Package</span>
            </h2>
            <p className="text-xs text-brand-lilac/70 mt-1">
              Select the tier that aligns with your execution velocity and strategic objectives.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {proposal.pricingTiers?.map((tier: PublicTier, idx: number) => {
              const isSelected = selectedTier === tier.name;
              return (
                <div
                  key={idx}
                  onClick={() => !signSuccess && setSelectedTier(tier.name)}
                  className={`p-6 rounded-2xl border transition-all relative flex flex-col justify-between ${
                    isSelected
                      ? "border-brand-pink bg-[#2c0f33]/80 shadow-[0_0_30px_rgba(255,6,109,0.2)] scale-[1.02]"
                      : "border-brand-purple/15 bg-[#130219]/50 hover:border-brand-purple/30 opacity-80"
                  } ${!signSuccess ? "cursor-pointer" : "cursor-default"}`}
                >
                  {tier.recommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-pink text-white text-[9px] font-black uppercase tracking-wider shadow-md">
                      RECOMMENDED
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-base font-extrabold text-white">{tier.name}</h3>
                        <p className="text-[11px] text-brand-lilac/70 mt-1 leading-snug">{tier.description}</p>
                      </div>
                      <div
                        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? "border-brand-pink bg-brand-pink text-white" : "border-white/20"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </div>

                    <div className="py-2">
                      <span className="text-3xl font-black text-white">{formatMoney(tier.price)}</span>
                      <span className="text-xs text-brand-lilac/60 ml-1.5 capitalize">/{tier.billingType}</span>
                    </div>

                    {tier.features && tier.features.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        {tier.features.map((feat: string, fIdx: number) => (
                          <div key={fIdx} className="flex items-center gap-2 text-xs text-white/90">
                            <Check className="h-3.5 w-3.5 text-brand-pink shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-6 mt-4">
                    <button
                      type="button"
                      disabled={signSuccess}
                      className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                        isSelected
                          ? "bg-brand-pink text-white shadow-[0_0_15px_rgba(255,6,109,0.3)]"
                          : "bg-white/5 hover:bg-white/10 text-brand-lilac"
                      }`}
                    >
                      {isSelected ? "Selected Tier" : "Choose Tier"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 5: Acceptance & Digital Signature / Deposit */}
        <section className="p-8 rounded-3xl border border-brand-pink/30 bg-[#130219] space-y-6">
          <div className="border-b border-white/10 pb-4">
            <h2 className="text-2xl font-black text-white">5. Accept & Sign Agreement</h2>
            <p className="text-xs text-brand-lilac/70 mt-1">
              Selected Package: <strong className="text-brand-pink">{selectedTier}</strong> ({formatMoney(activeTierObj?.price)})
            </p>
          </div>

          {paySuccess ? (
            <div className="p-6 rounded-2xl bg-green-950/40 border border-green-500/40 text-center space-y-3">
              <div className="inline-flex p-3 rounded-full bg-green-500/20 text-green-400">
                <PartyPopper className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-extrabold text-white">Proposal Signed & Payment Received!</h3>
              <p className="text-xs text-green-200 max-w-md mx-auto">
                Thank you! Your agreement is locked in. We will reach out within 24 hours with your onboarding portal link and kickoff calendar invite.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Step A: Signature Form */}
              {!signSuccess ? (
                <form onSubmit={handleSignProposal} className="space-y-5 print:hidden">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-brand-lilac mb-1.5">
                      Type Full Legal Name *
                    </label>
                    <input
                      type="text"
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="e.g. David Miller"
                      className="w-full px-4 py-3 bg-[#1d0225] border border-brand-purple/20 rounded-xl text-sm font-semibold text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none"
                      required
                    />
                  </div>

                  {/* HTML5 Canvas Signature Pad */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-brand-lilac flex items-center gap-1.5">
                        <PenTool className="h-3.5 w-3.5 text-brand-pink" />
                        <span>Draw Your Signature</span>
                      </label>
                      <button
                        type="button"
                        onClick={clearCanvas}
                        className="text-[10px] text-brand-lilac/60 hover:text-white flex items-center gap-1 hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Clear Pad</span>
                      </button>
                    </div>

                    <div className="p-1 rounded-xl bg-[#1d0225] border border-brand-purple/20">
                      <canvas
                        ref={canvasRef}
                        width={600}
                        height={140}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-32 bg-[#130219] rounded-lg cursor-crosshair touch-none"
                      />
                    </div>
                    <span className="text-[10px] text-brand-lilac/50 block mt-1">
                      Use your mouse, finger, or stylus to sign above.
                    </span>
                  </div>

                  {signError && (
                    <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-4 py-3">
                      {signError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmittingSign}
                    className="w-full py-4 rounded-xl bg-linear-to-r from-brand-pink to-brand-purple text-xs font-black uppercase text-white hover:opacity-95 transition-all shadow-[0_0_20px_rgba(255,6,109,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingSign ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>PROCESSING DIGITAL SIGNATURE...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4.5 w-4.5" />
                        <span>SIGN & ACCEPT PROPOSAL</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* Step B: Payment Checkout Deposit */
                <div className="space-y-4 p-6 rounded-2xl bg-brand-pink/5 border border-brand-pink/20">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2 text-green-400 font-bold text-xs">
                      <Check className="h-4 w-4" />
                      <span>Legally Signed by {proposal.signature?.signedByName || signerName}</span>
                    </div>

                    {proposal.signature?.signedAt && (
                      <span className="text-[10px] text-brand-lilac/60">
                        Timestamp: {new Date(proposal.signature.signedAt).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {proposal.signature?.signatureDataUrl && proposal.signature.signatureDataUrl.startsWith("data:image") && (
                    <div className="p-3 bg-[#1d0225] rounded-xl border border-white/5 max-w-xs">
                      <span className="text-[9px] text-brand-lilac/50 block uppercase font-bold mb-1">Captured Signature</span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- data: URL, nothing to optimise */}
                      <img
                        src={proposal.signature.signatureDataUrl}
                        alt="Client Signature"
                        className="max-h-16 object-contain"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between py-3 border-b border-white/10">
                    <div>
                      <span className="text-xs font-bold text-white block">Amount Due</span>
                      <span className="text-[10px] text-brand-lilac/60">Locks in Project Kickoff Slot</span>
                    </div>
                    <span className="text-2xl font-black text-white">{formatMoney(activeTierObj?.price)}</span>
                  </div>

                  <div className="print:hidden space-y-4">
                  {payError && (
                    <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-4 py-3">
                      {payError}
                    </p>
                  )}

                  <button
                    onClick={handlePayment}
                    disabled={isSubmittingPay}
                    className="w-full py-4 rounded-xl bg-green-500 text-black text-xs font-black uppercase tracking-wider hover:bg-green-400 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(34,197,94,0.3)] disabled:opacity-50"
                  >
                    {isSubmittingPay ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>REDIRECTING TO SECURE CHECKOUT...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4.5 w-4.5" />
                        <span>PAY {formatMoney(activeTierObj?.price)} NOW</span>
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-brand-lilac/50 text-center flex items-center justify-center gap-1.5">
                    <Lock className="h-3 w-3" />
                    <span>Payments are processed securely by Paystack.</span>
                  </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
