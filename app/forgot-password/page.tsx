"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import AuthShell, { authInput, authButton } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      {sent ? (
        <div className="text-center py-4 flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-400">
            <MailCheck className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-white">Check your email</h2>
          <p className="text-xs text-brand-lilac/80 max-w-xs">
            If an account exists for <strong className="text-white">{email}</strong>, we sent a link to reset your password. It
            expires in 30 minutes.
          </p>
          <Link href="/login" className="text-xs text-brand-pink font-bold hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Forgot your password?</h2>
            <p className="text-xs text-brand-lilac/70">Enter your email and we&apos;ll send you a reset link.</p>
          </div>
          {error && (
            <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg font-medium">{error}</div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-brand-lilac">Email address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={authInput} />
          </div>
          <button type="submit" disabled={loading} className={authButton}>
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
