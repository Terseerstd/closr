"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import ProposalEditor, { ProposalDraft, normalizeDraft } from "@/components/ProposalEditor";

export default function EditProposalClient({
  id,
  status,
  publicSlug,
  initial,
}: {
  id: string;
  status: string;
  publicSlug: string;
  initial: Record<string, unknown>;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(content: ProposalDraft, send: boolean) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/dashboard/proposals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");

      if (send) {
        const sendRes = await fetch(`/api/dashboard/proposals/${id}/send`, { method: "POST" });
        const sendData = await sendRes.json();
        if (!sendRes.ok) throw new Error(sendData.error || "Saved, but the email failed to send");
      }
      router.push("/dashboard/proposals");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSaving(false);
    }
  }

  return (
    <main className="p-6 md:p-8 space-y-6 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between gap-4">
        <Link href="/dashboard/proposals" className="text-xs text-brand-lilac/70 hover:text-white flex items-center gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to proposals
        </Link>
        <Link
          href={`/proposal/${publicSlug}`}
          target="_blank"
          className="text-xs text-brand-lilac/70 hover:text-white flex items-center gap-1.5"
        >
          Preview <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-black text-white">Edit proposal</h1>
        <p className="text-xs text-brand-lilac/70 mt-1">
          {status === "draft"
            ? "This is a draft: only you can see it until you send it."
            : "The client's link updates as soon as you save. Edits lock once the client signs."}
        </p>
      </div>

      <div className="p-6 rounded-2xl border border-brand-purple/15 bg-[#130219]/60">
        <ProposalEditor
          initial={normalizeDraft(initial)}
          saving={saving}
          error={error}
          onSave={(d) => save(d, false)}
          onSaveAndSend={(d) => save(d, true)}
          saveLabel="Save changes"
          sendLabel={status === "draft" ? "Save & email to client" : "Save & re-send email"}
        />
      </div>
    </main>
  );
}
