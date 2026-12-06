"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, Check, Loader2 } from "lucide-react";
import { formatMoney } from "@/lib/money";

interface PlanOption {
  id: string;
  name: string;
  features: string[];
  proposalsPerMonth: number | null;
  price: { amount: number; currency: string; interval: string } | null;
  available: boolean;
}

interface BillingState {
  current: { plan: string; status: string | null; nextPaymentDate: string | null; canManageCard: boolean };
  usage: { used: number; limit: number | null };
  plans: PlanOption[];
}

export default function BillingClient({ checkoutNotice }: { checkoutNotice: "success" | "failed" | null }) {
  const [state, setState] = useState<BillingState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState(
    checkoutNotice === "success"
      ? "Payment received. Your plan is active."
      : checkoutNotice === "failed"
        ? "We couldn't confirm that payment. If you were charged, it will appear here shortly."
        : ""
  );

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/billing");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load billing");
      setState(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load billing");
    }
  }, []);

  useEffect(() => {
    // Load after mount; state updates happen once the request resolves.
    void Promise.resolve().then(load);
  }, [load]);

  async function subscribe(plan: string) {
    setBusy(plan);
    setError("");
    try {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok || !data.authorizationUrl) throw new Error(data.error || "Could not start checkout");
      window.location.assign(data.authorizationUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start checkout");
      setBusy(null);
    }
  }

  async function cancel() {
    if (!window.confirm("Cancel your subscription? You keep your plan until the end of the period you've paid for.")) return;
    setBusy("cancel");
    setError("");
    try {
      const res = await fetch("/api/billing/cancel", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not cancel");
      setNotice("Subscription cancelled. You keep your current plan until the end of the paid period.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not cancel");
    } finally {
      setBusy(null);
    }
  }

  async function manageCard() {
    setBusy("manage");
    try {
      const res = await fetch("/api/billing/manage");
      const data = await res.json();
      if (!res.ok || !data.link) throw new Error(data.error || "Could not open card management");
      window.location.assign(data.link);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open card management");
      setBusy(null);
    }
  }

  const current = state?.plans.find((p) => p.id === state.current.plan);
  const cancelled = state?.current.status === "cancelled" || state?.current.status === "non-renewing";

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-6xl mx-auto w-full">
      <div className="border-b border-brand-purple/10 pb-6">
        <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
          <CreditCard className="h-4 w-4" />
          <span>Billing</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white mt-1">Plan & usage</h1>
      </div>

      {notice && <div className="p-3 rounded-xl bg-green-950/40 border border-green-500/30 text-xs text-green-200">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200">{error}</div>}

      {!state ? (
        !error && (
          <div className="flex items-center gap-2 text-xs text-brand-lilac">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading...
          </div>
        )
      ) : (
        <>
          <div className="p-6 rounded-2xl border border-brand-purple/15 bg-[#130219]/50 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-brand-lilac/60 font-bold">Current plan</span>
              <p className="text-2xl font-black text-white mt-1">{current?.name}</p>
              {state.current.status === "attention" && (
                <p className="text-xs text-amber-300 mt-1">Your last payment failed. Update your card to keep your plan.</p>
              )}
              {cancelled && state.current.nextPaymentDate && (
                <p className="text-xs text-brand-lilac/70 mt-1">
                  Cancelled · active until {new Date(state.current.nextPaymentDate).toLocaleDateString()}
                </p>
              )}
              {state.current.status === "active" && state.current.nextPaymentDate && (
                <p className="text-xs text-brand-lilac/70 mt-1">
                  Renews {new Date(state.current.nextPaymentDate).toLocaleDateString()}
                </p>
              )}
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-brand-lilac/60 font-bold">Proposals this month</span>
              <p className="text-2xl font-black text-white mt-1">
                {state.usage.used}
                <span className="text-sm text-brand-lilac/60 font-semibold"> / {state.usage.limit ?? "unlimited"}</span>
              </p>
              {state.usage.limit && (
                <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${state.usage.used >= state.usage.limit ? "bg-rose-400" : "bg-brand-pink"}`}
                    style={{ width: `${Math.min(100, (state.usage.used / state.usage.limit) * 100)}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2 md:items-end justify-center">
              {state.current.canManageCard && (
                <button
                  onClick={manageCard}
                  disabled={busy !== null}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  Update card
                </button>
              )}
              {state.current.canManageCard && state.current.plan !== "free" && !cancelled && (
                <button onClick={cancel} disabled={busy !== null} className="text-xs text-rose-300 hover:underline cursor-pointer disabled:opacity-50">
                  Cancel subscription
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {state.plans.map((p) => {
              const isCurrent = p.id === state.current.plan;
              return (
                <div
                  key={p.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between gap-5 ${
                    isCurrent ? "border-brand-pink bg-brand-pink/5" : "border-brand-purple/15 bg-[#130219]/40"
                  }`}
                >
                  <div className="space-y-3">
                    <h3 className="text-lg font-black text-white">{p.name}</h3>
                    <p className="text-2xl font-black text-white">
                      {p.id === "free" ? formatMoney(0) : p.price ? formatMoney(p.price.amount, p.price.currency) : "—"}
                      {p.price && <span className="text-xs text-brand-lilac/60 font-semibold"> / {p.price.interval}</span>}
                    </p>
                    <ul className="space-y-1.5">
                      {p.features.map((f) => (
                        <li key={f} className="text-xs text-brand-lilac flex items-start gap-1.5">
                          <Check className="h-3.5 w-3.5 text-brand-pink shrink-0 mt-0.5" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {isCurrent ? (
                    <span className="text-center text-xs font-bold text-brand-pink">Current plan</span>
                  ) : p.id === "free" ? (
                    <span className="text-center text-[11px] text-brand-lilac/50">Cancel a paid plan to return to Free</span>
                  ) : p.available ? (
                    <button
                      onClick={() => subscribe(p.id)}
                      disabled={busy !== null}
                      className="w-full py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {busy === p.id && <Loader2 className="h-4 w-4 animate-spin" />}
                      {state.current.plan === "free" ? "Upgrade" : "Switch plan"}
                    </button>
                  ) : (
                    <span className="text-center text-[11px] text-brand-lilac/50">Not available yet</span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-brand-lilac/50">
            Payments are processed by Paystack. Switching plans starts the new plan immediately and stops billing for the old one.
          </p>
        </>
      )}
    </main>
  );
}
