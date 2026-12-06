"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data.requiresVerification) {
          sessionStorage.setItem("verify_email", email);
          router.push(`/verify?email=${encodeURIComponent(email)}`);
          return;
        }
        throw new Error(data.error || "Authentication failed");
      }

      setSuccess(true);
      setTimeout(() => {
        const next = new URLSearchParams(window.location.search).get("next");
        router.push(next && next.startsWith("/dashboard") ? next : "/dashboard");
      }, 1500);
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : "") || "Failed to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-brand-dark px-6 py-12 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-radial from-brand-pink/15 via-brand-purple/5 to-transparent blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-radial from-brand-purple/10 to-transparent blur-[80px] pointer-events-none" />

      {/* Back button */}
      <Link
        href="/"
        className="absolute top-6 left-6 inline-flex items-center gap-2 text-xs font-semibold text-brand-lilac hover:text-white transition-colors py-2 px-4 rounded-full border border-white/5 bg-white/2 hover:bg-white/5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to home</span>
      </Link>

      <div className="w-full max-w-md z-10">
        {/* Brand Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-3xl font-bold tracking-tight text-white mb-2">
            <span>Closr</span>
            <span className="text-brand-pink font-extrabold text-4xl leading-none">.</span>
          </Link>
          <p className="text-xs text-brand-lilac/70">AI Revenue Intelligence Platform</p>
        </div>

        {/* Card Frame */}
        <div className="rounded-2xl border border-brand-purple/20 bg-brand-lowest/60 backdrop-blur-md p-8 sm:p-10 shadow-2xl">
          {success ? (
            <div className="text-center py-6 flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold text-white">Welcome back!</h2>
              <p className="text-xs text-brand-lilac/80 max-w-xs">
                Login successful. Redirecting to your revenue dashboard...
              </p>
              <div className="h-1 w-24 bg-white/10 rounded-full mt-4 overflow-hidden">
                <div className="h-full bg-brand-pink w-1/2 animate-infinite-loading rounded-full" />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Sign In</h2>
                <p className="text-xs text-brand-lilac/70">Access your pipelines and close deals.</p>
              </div>

              {error && (
                <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg font-medium">
                  {error}
                </div>
              )}

              {/* Email field */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-brand-lilac">Email address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-brand-lilac/50">
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-10 pr-4 py-3 bg-brand-low border border-brand-purple/10 text-white placeholder-brand-lilac/40 focus:border-brand-pink focus:ring-1 focus:ring-brand-pink rounded-xl text-sm transition-all outline-none"
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-brand-lilac">Password</label>
                  <Link href="/forgot-password" className="text-xs text-brand-pink hover:underline font-semibold">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-brand-lilac/50">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 bg-brand-low border border-brand-purple/10 text-white placeholder-brand-lilac/40 focus:border-brand-pink focus:ring-1 focus:ring-brand-pink rounded-xl text-sm transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-brand-lilac/50 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-full bg-brand-pink text-xs font-bold text-white transition-all hover:bg-opacity-95 hover:scale-[1.01] shadow-[0_0_20px_rgba(255,6,109,0.3)] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="h-4.5 w-4.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>

            </form>
          )}
        </div>

        {/* Footer info links */}
        <p className="text-center text-xs text-brand-lilac/70 mt-6">
          Don&apos;t have an account yet?{" "}
          <Link href="/register" className="text-brand-pink font-bold hover:underline">
            Sign up for free
          </Link>
        </p>
      </div>
    </div>
  );
}
