import dbConnect from "@/lib/db";
import Proposal, { IProposal, IPricingTier } from "@/models/Proposal";
import { PaystackTransaction, toSubunit } from "@/lib/paystack";
import { notifyOwnerOfProposalEvent } from "@/lib/notifications";

/** The tier the client chose at signing, falling back to the recommended or first tier. */
export function getPayableTier(proposal: Pick<IProposal, "pricingTiers" | "selectedTierName">): IPricingTier | undefined {
  const tiers = proposal.pricingTiers || [];
  return (
    tiers.find((t) => t.name === proposal.selectedTierName) ||
    tiers.find((t) => t.recommended) ||
    tiers[0]
  );
}

function safeParse(value: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export type ConfirmResult =
  | { ok: true; alreadyPaid: boolean; slug: string }
  | { ok: false; reason: string };

/**
 * Marks the proposal linked to a Paystack transaction as paid, after checking the
 * transaction succeeded and matches the amount and currency we asked for.
 * Idempotent: the webhook and the callback redirect can both call it safely.
 */
export async function confirmProposalPayment(tx: PaystackTransaction): Promise<ConfirmResult> {
  if (tx.status !== "success") {
    return { ok: false, reason: `Transaction status is ${tx.status}` };
  }

  await dbConnect();
  let proposal = await Proposal.findOne({ "payment.reference": tx.reference });

  // A newer checkout attempt overwrites payment.reference; if the client paid an
  // older attempt, find the proposal through the metadata we attached instead.
  if (!proposal) {
    const meta = typeof tx.metadata === "string" ? safeParse(tx.metadata) : tx.metadata;
    const proposalId = meta && typeof meta.proposalId === "string" ? meta.proposalId : null;
    if (proposalId && /^[0-9a-fA-F]{24}$/.test(proposalId)) {
      proposal = await Proposal.findById(proposalId);
    }
  }

  if (!proposal) {
    return { ok: false, reason: "No proposal matches this payment reference" };
  }

  if (proposal.payment?.paid) {
    return { ok: true, alreadyPaid: true, slug: proposal.publicSlug };
  }

  const expectedAmount = proposal.payment?.amount ?? 0;
  const expectedCurrency = proposal.payment?.currency;

  if (tx.amount !== toSubunit(expectedAmount)) {
    return { ok: false, reason: `Amount mismatch: got ${tx.amount}, expected ${toSubunit(expectedAmount)}` };
  }
  if (expectedCurrency && tx.currency?.toUpperCase() !== expectedCurrency) {
    return { ok: false, reason: `Currency mismatch: got ${tx.currency}, expected ${expectedCurrency}` };
  }

  // Conditional update so concurrent webhook + callback calls only apply once.
  const result = await Proposal.updateOne(
    { _id: proposal._id, "payment.paid": { $ne: true } },
    {
      $set: {
        "payment.paid": true,
        "payment.paidAt": tx.paid_at ? new Date(tx.paid_at) : new Date(),
        "payment.reference": tx.reference,
        "payment.transactionId": String(tx.id),
        "payment.channel": tx.channel,
        status: "paid",
      },
    }
  );

  if (result.modifiedCount === 1) {
    const paid = await Proposal.findById(proposal._id);
    if (paid) {
      notifyOwnerOfProposalEvent(paid, "paid").catch((e) => console.error("Paid notification failed", e));
    }
  }

  return { ok: true, alreadyPaid: result.modifiedCount === 0, slug: proposal.publicSlug };
}
