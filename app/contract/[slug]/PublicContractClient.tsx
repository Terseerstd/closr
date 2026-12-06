"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import SignaturePad from "@/components/SignaturePad";
import PrintButton from "@/components/PrintButton";
import type { PublicContract } from "@/lib/contracts";

export default function PublicContractClient({
  contract: initial,
  contentHash,
  ownerPreview,
}: {
  contract: PublicContract;
  contentHash: string;
  ownerPreview: boolean;
}) {
  const [contract, setContract] = useState(initial);
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sign(e: React.FormEvent) {
    e.preventDefault();
    if (!signature) return setError("Please draw your signature.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/contracts/${contract.publicSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedByName: name, signatureDataUrl: signature, agree, contentHash }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not sign");
      setContract(data.contract);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign");
    } finally {
      setBusy(false);
    }
  }

  const signed = contract.clientSignature.signed;
  const fmt = (d?: string) => (d ? new Date(d).toLocaleString() : "");

  return (
    <div className="min-h-screen bg-brand-dark print:bg-white px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        {ownerPreview && (
          <div className="print:hidden p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
            You&apos;re viewing your own contract{contract.status === "draft" ? " (draft: the client can't see it yet)" : ""}.
          </div>
        )}

        <article className="rounded-2xl border border-brand-purple/20 bg-[#130219]/70 print:bg-white print:border-0 p-6 md:p-10 space-y-6 print:text-black">
          <header className="space-y-1 border-b border-white/10 print:border-black/20 pb-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-pink">{contract.typeLabel}</span>
              <span className="print:hidden">
                <PrintButton />
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white print:text-black">{contract.title}</h1>
            <p className="text-xs text-brand-lilac/70 print:text-black/70">
              Between <strong>{contract.providerName}</strong> and{" "}
              <strong>{contract.clientCompany ? `${contract.clientCompany} (${contract.clientName})` : contract.clientName}</strong>
            </p>
          </header>

          {contract.sections.map((s, i) => (
            <section key={i} className="space-y-2">
              <h2 className="text-sm font-bold text-white print:text-black">{s.heading}</h2>
              <p className="text-xs leading-relaxed text-brand-lilac print:text-black/90 whitespace-pre-wrap">{s.body}</p>
            </section>
          ))}

          {/* Signatures */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-white/10 print:border-black/20">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-bold text-brand-lilac/60 print:text-black/60">
                For {contract.providerName}
              </span>
              {contract.providerSignature ? (
                <>
                  <p className="text-lg italic text-white print:text-black font-serif">{contract.providerSignature.signedByName}</p>
                  <p className="text-[10px] text-brand-lilac/60 print:text-black/60">Signed {fmt(contract.providerSignature.signedAt)}</p>
                </>
              ) : (
                <p className="text-xs text-brand-lilac/50">Not yet signed</p>
              )}
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-bold text-brand-lilac/60 print:text-black/60">
                For {contract.clientCompany || contract.clientName}
              </span>
              {signed ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- data: URL signature */}
                  <img src={contract.clientSignature.signatureDataUrl} alt="Client signature" className="h-16 print:invert" />
                  <p className="text-xs text-white print:text-black">{contract.clientSignature.signedByName}</p>
                  <p className="text-[10px] text-brand-lilac/60 print:text-black/60">Signed {fmt(contract.clientSignature.signedAt)}</p>
                </>
              ) : (
                <p className="text-xs text-brand-lilac/50">Awaiting signature</p>
              )}
            </div>
          </section>

          {signed && contract.clientSignature.contentHash && (
            <p className="text-[9px] text-brand-lilac/40 print:text-black/50 break-all">
              Document fingerprint (SHA-256): {contract.clientSignature.contentHash}
            </p>
          )}
        </article>

        {signed ? (
          <div className="print:hidden p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            Signed. Use Print to save a PDF copy for your records.
          </div>
        ) : contract.status === "draft" ? null : (
          <form onSubmit={sign} className="print:hidden p-6 rounded-2xl border border-brand-pink/30 bg-[#130219]/80 space-y-4">
            <div className="flex items-center gap-2 text-white font-bold">
              <ShieldCheck className="h-4 w-4 text-brand-pink" /> Sign this agreement
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full legal name"
              maxLength={120}
              required
              className="w-full px-4 py-3 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-sm text-white placeholder:text-brand-lilac/40 focus:outline-none focus:border-brand-pink/50"
            />
            <SignaturePad onChange={setSignature} />
            <label className="flex items-start gap-2 text-xs text-brand-lilac cursor-pointer">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" required />
              I have read this agreement and agree to be bound by it. I agree to sign electronically.
            </label>
            {error && <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-4 py-3">{error}</p>}
            <button
              type="submit"
              disabled={busy || !agree || !signature || !name.trim()}
              className="w-full py-3 rounded-xl bg-brand-pink text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign agreement
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
