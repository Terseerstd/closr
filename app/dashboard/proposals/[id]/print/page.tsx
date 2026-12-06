import { notFound } from "next/navigation";
import Link from "next/link";
import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import User from "@/models/User";
import { requirePageSession } from "@/lib/auth";
import { objectIdParam } from "@/lib/validation";
import { hashProposalTerms } from "@/lib/publicProposal";
import PrintButton from "@/components/PrintButton";

export const metadata = { title: "Proposal PDF" };

function money(amount: number | undefined, currency: string) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount || 0);
  } catch {
    return `${currency} ${(amount || 0).toLocaleString()}`;
  }
}

function fmtDate(d?: Date | string) {
  return d ? new Date(d).toLocaleString("en", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }) + " UTC" : "";
}

/** Print-ready proposal with signature certificate. Use the browser's "Save as PDF". */
export default async function ProposalPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { session } = await requirePageSession();
  if (!objectIdParam.safeParse(id).success) notFound();

  await dbConnect();
  const p = await Proposal.findOne({ _id: id, userId: session.userId });
  if (!p) notFound();
  const owner = await User.findById(session.userId).select("name businessName email");

  const currency = p.payment?.currency || process.env.PAYSTACK_CURRENCY || "NGN";
  const sig = p.signature;
  const termsUnchanged =
    sig?.signed && sig.contentHash ? hashProposalTerms(p, p.selectedTierName || "") === sig.contentHash : null;

  return (
    <div className="min-h-screen bg-neutral-100 print:bg-white text-neutral-900 py-8 print:py-0">
      <div className="max-w-3xl mx-auto mb-4 px-4 flex items-center justify-between print:hidden">
        <Link href="/dashboard/proposals" className="text-sm text-neutral-600 hover:underline">
          ← Back to proposals
        </Link>
        <PrintButton
          label="Save as PDF"
          className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-sm font-semibold"
        />
      </div>

      <article className="max-w-3xl mx-auto bg-white shadow-sm print:shadow-none px-10 py-12 print:p-0 space-y-8 text-[13px] leading-relaxed">
        <header className="border-b border-neutral-200 pb-6">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Proposal from {owner?.businessName || owner?.name}
          </p>
          <h1 className="text-2xl font-bold mt-1">{p.title}</h1>
          <p className="text-neutral-600 mt-2">
            Prepared for <strong>{p.clientName}</strong>
            {p.clientCompany ? `, ${p.clientCompany}` : ""} · {new Date(p.createdAt).toLocaleDateString("en", { dateStyle: "long" })}
          </p>
        </header>

        <section>
          <h2 className="text-base font-bold mb-2">1. The challenge</h2>
          <p className="whitespace-pre-wrap">{p.problemStatement}</p>
        </section>

        <section>
          <h2 className="text-base font-bold mb-2">2. Proposed solution</h2>
          <p className="whitespace-pre-wrap">{p.proposedSolution}</p>
        </section>

        {p.deliverables?.length > 0 && (
          <section>
            <h2 className="text-base font-bold mb-2">3. Deliverables</h2>
            <ul className="list-disc pl-5 space-y-1">
              {p.deliverables.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="break-inside-avoid">
          <h2 className="text-base font-bold mb-2">4. Investment</h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left border-b border-neutral-300">
                <th className="py-2 pr-4">Package</th>
                <th className="py-2 pr-4">Includes</th>
                <th className="py-2 text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {p.pricingTiers.map((t) => {
                const chosen = p.selectedTierName === t.name;
                return (
                  <tr key={t.name} className={`border-b border-neutral-200 align-top ${chosen ? "bg-neutral-100" : ""}`}>
                    <td className="py-2 pr-4 font-semibold">
                      {t.name}
                      {chosen && <span className="block text-[11px] font-normal text-neutral-600">Selected by client</span>}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {t.description}
                      {t.features?.length > 0 && <span className="block text-neutral-500">{t.features.join(" · ")}</span>}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {money(t.price, currency)}
                      <span className="block text-[11px] text-neutral-500">{t.billingType}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {p.roiStatement && (
          <section>
            <h2 className="text-base font-bold mb-2">5. Expected return</h2>
            <p className="whitespace-pre-wrap">{p.roiStatement}</p>
          </section>
        )}

        {p.nextSteps && (
          <section>
            <h2 className="text-base font-bold mb-2">6. Next steps</h2>
            <p className="whitespace-pre-wrap">{p.nextSteps}</p>
          </section>
        )}

        <section className="break-inside-avoid border border-neutral-300 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-bold">Signature certificate</h2>
          {sig?.signed ? (
            <>
              {sig.signatureDataUrl?.startsWith("data:image") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sig.signatureDataUrl} alt="Client signature" className="h-16 object-contain" />
              )}
              <dl className="grid grid-cols-[10rem_1fr] gap-y-1 text-[12px]">
                <dt className="text-neutral-500">Signed by</dt>
                <dd>{sig.signedByName}</dd>
                <dt className="text-neutral-500">Signed at</dt>
                <dd>{fmtDate(sig.signedAt)}</dd>
                <dt className="text-neutral-500">Package</dt>
                <dd>{p.selectedTierName}</dd>
                {sig.ipAddress && (
                  <>
                    <dt className="text-neutral-500">IP address</dt>
                    <dd>{sig.ipAddress}</dd>
                  </>
                )}
                {sig.userAgent && (
                  <>
                    <dt className="text-neutral-500">Device</dt>
                    <dd className="break-all">{sig.userAgent}</dd>
                  </>
                )}
                {sig.contentHash && (
                  <>
                    <dt className="text-neutral-500">Terms hash (SHA-256)</dt>
                    <dd className="font-mono break-all text-[11px]">
                      {sig.contentHash}
                      <span className="block font-sans text-neutral-600">
                        {termsUnchanged ? "Matches the terms shown above." : "Does not match: terms changed after signing."}
                      </span>
                    </dd>
                  </>
                )}
                {p.payment?.paid && (
                  <>
                    <dt className="text-neutral-500">Payment</dt>
                    <dd>
                      {money(p.payment.amount, currency)} paid {fmtDate(p.payment.paidAt)}
                      {p.payment.reference && <span className="block text-neutral-500">Ref: {p.payment.reference}</span>}
                    </dd>
                  </>
                )}
              </dl>
            </>
          ) : (
            <p className="text-neutral-600">Not signed yet.</p>
          )}
        </section>
      </article>
    </div>
  );
}
