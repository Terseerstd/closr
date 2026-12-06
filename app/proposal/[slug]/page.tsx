import dbConnect from "@/lib/db";
import Proposal from "@/models/Proposal";
import PublicProposalClient from "./PublicProposalClient";
import { notFound } from "next/navigation";
import { verifyTransaction, PAYSTACK_CURRENCY } from "@/lib/paystack";
import { confirmProposalPayment } from "@/lib/proposalPayments";
import { getSession } from "@/lib/auth";
import { toPublicProposal, recordProposalView } from "@/lib/publicProposal";
import { notifyOwnerOfProposalEvent } from "@/lib/notifications";

type PaymentNotice = "failed" | "unverified" | null;

export default async function PublicProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const { slug } = await params;
  const { reference, trxref } = await searchParams;
  await dbConnect();

  // Paystack redirects back here with ?reference=... after checkout.
  let paymentNotice: PaymentNotice = null;
  const returnedReference = reference || trxref;
  if (returnedReference) {
    try {
      const tx = await verifyTransaction(returnedReference);
      const result = await confirmProposalPayment(tx);
      if (!result.ok || result.slug !== slug) {
        console.error(`[Paystack callback] ${returnedReference}: ${result.ok ? "slug mismatch" : result.reason}`);
        paymentNotice = "failed";
      }
    } catch (error) {
      // The webhook will still confirm the payment if it went through.
      console.error("[Paystack callback] verify error:", error);
      paymentNotice = "unverified";
    }
  }

  const proposalDoc = await Proposal.findOne({ publicSlug: slug });

  if (!proposalDoc) {
    notFound();
  }

  const viewer = await getSession();
  const isOwner = viewer?.userId === String(proposalDoc.userId);

  // Drafts are private to their owner until sent.
  if (proposalDoc.status === "draft" && !isOwner) {
    notFound();
  }

  // Count client views (not the owner's own previews, not the payment-return redirect).
  if (!returnedReference && (await recordProposalView(proposalDoc, viewer))) {
    notifyOwnerOfProposalEvent(proposalDoc, "viewed").catch((e) => console.error("View notification failed", e));
  }

  // Only client-safe fields go to the browser.
  const proposal = toPublicProposal(proposalDoc);

  return (
    <PublicProposalClient
      proposal={proposal}
      slug={slug}
      currency={PAYSTACK_CURRENCY}
      paymentNotice={paymentNotice}
      ownerPreview={isOwner}
    />
  );
}
