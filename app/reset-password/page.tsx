"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell, { authInput, authButton } from "@/components/AuthShell";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not reset password");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password");
      setLoading(false);
    }
  }

  if (!email || !token) {
    return (
      <div className="text-center space-y-4">
        <h2 className="text-xl font-bold text-white">Invalid reset link</h2>
        <p className="text-xs text-brand-lilac/70">This link is incomplete. Request a new one.</p>
        <Link href="/forgot-password" className="text-xs text-brand-pink font-bold hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Choose a new password</h2>
        <p className="text-xs text-brand-lilac/70">For {email}</p>
      </div>
      {error && <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg font-medium">{error}</div>}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-brand-lilac">New password</label>
        <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} placeholder="At least 8 characters" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-brand-lilac">Confirm password</label>
        <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={authInput} />
      </div>
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? "Saving..." : "Update password & sign in"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<p className="text-xs text-brand-lilac">Loading...</p>}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
