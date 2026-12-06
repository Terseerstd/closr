"use client";

import { useEffect, useState } from "react";
import { Loader2, Settings, Check, Copy } from "lucide-react";

interface Account {
  name: string;
  email: string;
  businessName?: string;
  handle?: string;
  calendarUrl?: string;
  autoFollowUps?: boolean;
}

const input =
  "w-full px-3.5 py-2.5 bg-[#1d0225] border border-brand-purple/15 rounded-xl text-xs text-white placeholder-brand-lilac/40 focus:border-brand-pink outline-none disabled:opacity-60";
const label = "block text-[11px] font-bold uppercase tracking-wider text-brand-lilac/70 mb-1.5";
const card = "p-6 rounded-2xl border border-brand-purple/10 bg-[#130219]/40 space-y-5";

function Status({ ok, error }: { ok: string; error: string }) {
  if (error) return <p className="text-xs text-rose-400">{error}</p>;
  if (ok) return <p className="text-xs text-green-400 flex items-center gap-1"><Check className="h-3.5 w-3.5" /> {ok}</p>;
  return null;
}

export default function SettingsClient() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loadError, setLoadError] = useState("");

  const [saving, setSaving] = useState(false);
  const [profileOk, setProfileOk] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwOk, setPwOk] = useState("");
  const [pwError, setPwError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/account")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load account");
        setAccount(data.account);
      })
      .catch((e) => setLoadError(e.message));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return;
    setSaving(true);
    setProfileOk("");
    setProfileError("");
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: account.name,
          businessName: account.businessName || "",
          handle: account.handle || "",
          calendarUrl: account.calendarUrl || "",
          autoFollowUps: Boolean(account.autoFollowUps),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setAccount(data.account);
      setProfileOk("Saved.");
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwOk("");
    setPwError("");
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password");
      setCurrentPassword("");
      setNewPassword("");
      setPwOk("Password updated.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setPwSaving(false);
    }
  }

  const applyUrl =
    account?.handle && typeof window !== "undefined" ? `${window.location.origin}/apply/${account.handle}` : "";

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-3xl mx-auto w-full">
      <div className="border-b border-brand-purple/10 pb-6">
        <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
          <Settings className="h-4 w-4" />
          <span>Account</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white mt-1">Settings</h1>
      </div>

      {loadError && <p className="text-xs text-rose-400">{loadError}</p>}
      {!account && !loadError && (
        <div className="flex items-center gap-2 text-xs text-brand-lilac">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading...
        </div>
      )}

      {account && (
        <>
          <form onSubmit={saveProfile} className={card}>
            <h2 className="text-base font-bold text-white">Profile & public links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Your name</label>
                <input className={input} value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} required />
              </div>
              <div>
                <label className={label}>Email</label>
                <input className={input} value={account.email} disabled />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Business name (shown to clients)</label>
                <input
                  className={input}
                  value={account.businessName || ""}
                  onChange={(e) => setAccount({ ...account, businessName: e.target.value })}
                  placeholder="e.g. Okafor Growth Studio"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Public handle</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-brand-lilac/60 whitespace-nowrap">/apply/</span>
                  <input
                    className={input}
                    value={account.handle || ""}
                    onChange={(e) => setAccount({ ...account, handle: e.target.value.toLowerCase() })}
                    required
                  />
                </div>
                {applyUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(applyUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="mt-2 text-[11px] text-brand-pink flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : `Copy ${applyUrl}`}
                  </button>
                )}
                <p className="text-[10px] text-brand-lilac/50 mt-1">Changing it breaks links you have already shared.</p>
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Booking link for high-priority leads</label>
                <input
                  className={input}
                  value={account.calendarUrl || ""}
                  onChange={(e) => setAccount({ ...account, calendarUrl: e.target.value })}
                  placeholder="https://cal.com/you/discovery"
                />
                <p className="text-[10px] text-brand-lilac/50 mt-1">
                  Applicants who score 75+ get this link in their confirmation email.
                </p>
              </div>
              <label className="sm:col-span-2 flex items-start gap-3 p-3 rounded-xl border border-brand-purple/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(account.autoFollowUps)}
                  onChange={(e) => setAccount({ ...account, autoFollowUps: e.target.checked })}
                  className="mt-0.5"
                />
                <span className="text-xs text-brand-lilac leading-relaxed">
                  <strong className="text-white">Automatic follow-ups.</strong> If a client hasn&apos;t signed, Closr emails them an
                  AI-written follow-up on day 3, 7 and 14 after you send the proposal (replies come to you). You can pause it
                  on any proposal. Stalled objections get a follow-up draft emailed to you.
                </span>
              </label>
            </div>
            <Status ok={profileOk} error={profileError} />
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save profile
            </button>
          </form>

          <form onSubmit={changePassword} className={card}>
            <h2 className="text-base font-bold text-white">Change password</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Current password</label>
                <input type="password" className={input} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              </div>
              <div>
                <label className={label}>New password</label>
                <input
                  type="password"
                  minLength={8}
                  className={input}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </div>
            </div>
            <Status ok={pwOk} error={pwError} />
            <button
              type="submit"
              disabled={pwSaving}
              className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {pwSaving && <Loader2 className="h-4 w-4 animate-spin" />} Update password
            </button>
          </form>
        </>
      )}
    </main>
  );
}
