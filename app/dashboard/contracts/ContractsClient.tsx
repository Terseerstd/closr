"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FileSignature, Loader2, Plus, Send, Trash2, ExternalLink } from "lucide-react";

export interface SignedProposal {
  _id: string;
  title: string;
  clientName: string;
  clientCompany?: string;
}

interface ContractRow {
  _id: string;
  type: "sow" | "retainer" | "msa";
  title: string;
  publicSlug: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  status: "draft" | "sent" | "signed";
  createdAt: string;
  clientSignature?: { signed: boolean; signedAt?: string; signedByName?: string };
}

interface Section {
  heading: string;
  body: string;
}

const TYPE_LABEL = { sow: "Statement of Work", retainer: "Retainer", msa: "MSA" } as const;
const input =
  "w-full px-3 py-2.5 rounded-xl bg-[#1d0225] border border-brand-purple/20 text-sm text-white placeholder:text-brand-lilac/40 focus:outline-none focus:border-brand-pink/50";

export default function ContractsClient({
  signedProposals,
  initialProposalId,
  defaultSigner,
}: {
  signedProposals: SignedProposal[];
  initialProposalId?: string;
  defaultSigner: string;
}) {
  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const [proposalId, setProposalId] = useState(
    signedProposals.some((p) => p._id === initialProposalId) ? initialProposalId! : signedProposals[0]?._id || ""
  );
  const [type, setType] = useState<"sow" | "retainer" | "msa">("sow");

  // Editor
  const [editing, setEditing] = useState<{ id: string; title: string; sections: Section[]; status: string } | null>(null);
  const [signer, setSigner] = useState(defaultSigner);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/contracts");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load contracts");
      setContracts(data.contracts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load contracts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function call(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  async function json(res: Response) {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  const generate = () =>
    call("generate", async () => {
      const data = await json(
        await fetch(`/api/dashboard/proposals/${proposalId}/contract`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type }),
        })
      );
      await load();
      open(data.contract);
    });

  function open(c: { _id: string; title: string; sections: Section[]; status: string }) {
    setEditing({ id: c._id, title: c.title, sections: c.sections.map((s) => ({ ...s })), status: c.status });
  }

  const edit = (id: string) =>
    call(`open:${id}`, async () => {
      const data = await json(await fetch(`/api/dashboard/contracts/${id}`));
      open(data.contract);
    });

  const save = () =>
    call("save", async () => {
      if (!editing) return;
      await json(
        await fetch(`/api/dashboard/contracts/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: editing.title, sections: editing.sections }),
        })
      );
      setNotice("Saved.");
      await load();
    });

  const send = () =>
    call("send", async () => {
      if (!editing) return;
      await json(
        await fetch(`/api/dashboard/contracts/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: editing.title, sections: editing.sections }),
        })
      );
      const data = await json(
        await fetch(`/api/dashboard/contracts/${editing.id}/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signedByName: signer }),
        })
      );
      setNotice(data.emailError || "Signed and emailed to the client.");
      setEditing(null);
      await load();
    });

  const remove = (id: string) => {
    if (!window.confirm("Delete this contract?")) return;
    void call(`del:${id}`, async () => {
      await json(await fetch(`/api/dashboard/contracts/${id}`, { method: "DELETE" }));
      if (editing?.id === id) setEditing(null);
      await load();
    });
  };

  const setSection = (i: number, patch: Partial<Section>) =>
    setEditing((e) => (e ? { ...e, sections: e.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) } : e));

  return (
    <main className="p-6 md:p-8 space-y-8 max-w-6xl mx-auto w-full">
      <div className="border-b border-brand-purple/10 pb-6">
        <div className="flex items-center gap-2 text-brand-pink text-xs font-bold uppercase tracking-wider">
          <FileSignature className="h-4 w-4" /> Contracts
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white mt-1">From signed proposal to signed agreement</h1>
      </div>

      {notice && <div className="p-3 rounded-xl bg-green-950/40 border border-green-500/30 text-xs text-green-200">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200">{error}</div>}

      {/* New contract */}
      <section className="p-6 rounded-2xl border border-brand-purple/15 bg-[#130219]/60 space-y-4">
        <h2 className="text-base font-bold text-white">New contract</h2>
        {signedProposals.length === 0 ? (
          <p className="text-xs text-brand-lilac/70">
            Contracts are drafted from signed proposals. Once a client signs a proposal it shows up here.{" "}
            <Link href="/dashboard/proposals" className="text-brand-pink hover:underline">
              Go to proposals
            </Link>
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-3 items-end">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-brand-lilac/70">Signed proposal</span>
              <select value={proposalId} onChange={(e) => setProposalId(e.target.value)} className={input}>
                {signedProposals.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} · {p.clientCompany || p.clientName}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-brand-lilac/70">Type</span>
              <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className={input}>
                <option value="sow">Statement of Work</option>
                <option value="retainer">Retainer Agreement</option>
                <option value="msa">Master Services Agreement</option>
              </select>
            </label>
            <button
              onClick={generate}
              disabled={busy !== null || !proposalId}
              className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy === "generate" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Draft with AI
            </button>
          </div>
        )}
        <p className="text-[11px] text-brand-lilac/50">
          AI drafts are a starting point, not legal advice. Fill in the [bracketed] placeholders and have important agreements
          reviewed by a lawyer.
        </p>
      </section>

      {/* Editor */}
      {editing && (
        <section className="p-6 rounded-2xl border border-brand-pink/30 bg-[#130219]/80 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Edit contract</h2>
            <button onClick={() => setEditing(null)} className="text-xs text-brand-lilac hover:text-white cursor-pointer">
              Close
            </button>
          </div>
          <input className={input} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
          {editing.sections.map((s, i) => (
            <div key={i} className="space-y-2 p-3 rounded-xl border border-white/5">
              <div className="flex gap-2">
                <input className={input} value={s.heading} onChange={(e) => setSection(i, { heading: e.target.value })} />
                <button
                  onClick={() => setEditing({ ...editing, sections: editing.sections.filter((_, j) => j !== i) })}
                  className="px-3 text-brand-lilac/60 hover:text-rose-300 cursor-pointer"
                  aria-label="Remove section"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                className={`${input} text-xs leading-relaxed`}
                rows={Math.min(14, Math.max(4, s.body.split("\n").length + 1))}
                value={s.body}
                onChange={(e) => setSection(i, { body: e.target.value })}
              />
            </div>
          ))}
          <button
            onClick={() => setEditing({ ...editing, sections: [...editing.sections, { heading: "New section", body: "" }] })}
            className="text-xs text-brand-pink hover:underline cursor-pointer"
          >
            + Add section
          </button>

          <div className="flex flex-col md:flex-row gap-3 md:items-end pt-3 border-t border-white/5">
            <button
              onClick={save}
              disabled={busy !== null}
              className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {busy === "save" ? "Saving..." : "Save"}
            </button>
            <label className="flex-1 space-y-1">
              <span className="text-[11px] font-bold text-brand-lilac/70">Sign for your business (type your full name)</span>
              <input className={input} value={signer} onChange={(e) => setSigner(e.target.value)} maxLength={120} />
            </label>
            <button
              onClick={send}
              disabled={busy !== null || !signer.trim()}
              className="px-4 py-2.5 rounded-xl bg-brand-pink text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {editing.status === "draft" ? "Sign & send to client" : "Save, re-sign & resend"}
            </button>
          </div>
        </section>
      )}

      {/* List */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">Your contracts</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-brand-lilac">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading...
          </div>
        ) : contracts.length === 0 ? (
          <p className="text-xs text-brand-lilac/60">No contracts yet.</p>
        ) : (
          contracts.map((c) => (
            <div
              key={c._id}
              className="p-4 rounded-xl border border-brand-purple/15 bg-[#130219]/50 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-white">{c.title}</p>
                <p className="text-[11px] text-brand-lilac/60">
                  {TYPE_LABEL[c.type]} · {c.clientCompany || c.clientName} ·{" "}
                  <span
                    className={
                      c.status === "signed" ? "text-emerald-300" : c.status === "sent" ? "text-amber-300" : "text-brand-lilac"
                    }
                  >
                    {c.status === "signed"
                      ? `Signed ${c.clientSignature?.signedAt ? new Date(c.clientSignature.signedAt).toLocaleDateString() : ""}`
                      : c.status}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <a
                  href={`/contract/${c.publicSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white inline-flex items-center gap-1"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </a>
                {c.status !== "signed" && (
                  <>
                    <button
                      onClick={() => edit(c._id)}
                      disabled={busy !== null}
                      className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white cursor-pointer disabled:opacity-50"
                    >
                      Edit / send
                    </button>
                    <button
                      onClick={() => remove(c._id)}
                      disabled={busy !== null}
                      className="px-2 py-1.5 text-brand-lilac/60 hover:text-rose-300 cursor-pointer disabled:opacity-50"
                      aria-label="Delete contract"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
