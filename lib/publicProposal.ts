import crypto from "crypto";
import Proposal, { IProposal, IPricingTier } from "@/models/Proposal";
import type { Session } from "@/lib/auth";

export interface PublicTier {
  name: string;
  price: number;
  billingType: "one-time" | "monthly" | "milestone";
  description?: string;
  features: string[];
  recommended: boolean;
}

/** Only the fields a client viewing the public proposal link may see (JSON-safe). */
export interface PublicProposal {
  publicSlug: string;
  title: string;
  clientName: string;
  clientCompany?: string;
  status: IProposal["status"];
  problemStatement: string;
  proposedSolution: string;
  deliverables: string[];
  pricingTiers: PublicTier[];
  selectedTierName?: string;
  roiStatement?: string;
  nextSteps?: string;
  createdAt: string;
  signature: { signed: boolean; signedAt?: string; signedByName?: string; signatureDataUrl?: string };
  payment: { paid: boolean; paidAt?: string; amount?: number; currency?: string };
}

export function toPublicProposal(doc: IProposal): PublicProposal {
  const plain = doc.toObject() as IProposal;
  const result = {
    publicSlug: plain.publicSlug,
    title: plain.title,
    clientName: plain.clientName,
    clientCompany: plain.clientCompany,
    status: plain.status,
    problemStatement: plain.problemStatement,
    proposedSolution: plain.proposedSolution,
    deliverables: plain.deliverables || [],
    pricingTiers: (plain.pricingTiers || []).map((t: IPricingTier) => ({
      name: t.name,
      price: t.price,
      billingType: t.billingType,
      description: t.description,
      features: t.features || [],
      recommended: Boolean(t.recommended),
    })),
    selectedTierName: plain.selectedTierName,
    roiStatement: plain.roiStatement,
    nextSteps: plain.nextSteps,
    createdAt: plain.createdAt,
    signature: plain.signature?.signed
      ? {
          signed: true,
          signedAt: plain.signature.signedAt,
          signedByName: plain.signature.signedByName,
          signatureDataUrl: plain.signature.signatureDataUrl,
        }
      : { signed: false },
    payment: plain.payment?.paid
      ? { paid: true, paidAt: plain.payment.paidAt, amount: plain.payment.amount, currency: plain.payment.currency }
      : { paid: false },
  };
  // Round-trip through JSON so dates become strings and the object is safe to pass to client components.
  return JSON.parse(JSON.stringify(result)) as PublicProposal;
}

/**
 * Counts a client view. The owner previewing their own proposal is not counted.
 * Returns true when this is the first client view (useful for notifications).
 */
export async function recordProposalView(
  proposal: Pick<IProposal, "_id" | "userId" | "status" | "analytics">,
  viewer: Session | null
): Promise<boolean> {
  if (viewer && viewer.userId === String(proposal.userId)) return false;

  const firstView = !proposal.analytics?.opensCount;
  await Proposal.updateOne(
    { _id: proposal._id },
    { $inc: { "analytics.opensCount": 1 }, $set: { "analytics.lastViewedAt": new Date() } }
  );
  if (proposal.status === "sent") {
    await Proposal.updateOne({ _id: proposal._id, status: "sent" }, { $set: { status: "viewed" } });
  }
  return firstView;
}

/**
 * Stable SHA-256 of the terms the client agreed to, stored with the signature
 * so later edits to the proposal can be detected.
 */
export function hashProposalTerms(p: IProposal, selectedTierName: string): string {
  const terms = {
    title: p.title,
    clientName: p.clientName,
    clientCompany: p.clientCompany,
    problemStatement: p.problemStatement,
    proposedSolution: p.proposedSolution,
    deliverables: p.deliverables || [],
    pricingTiers: (p.pricingTiers || []).map((t) => ({
      name: t.name,
      price: t.price,
      billingType: t.billingType,
      features: t.features || [],
    })),
    roiStatement: p.roiStatement,
    nextSteps: p.nextSteps,
    selectedTierName,
  };
  return crypto.createHash("sha256").update(JSON.stringify(terms)).digest("hex");
}

/** Unguessable public slug: readable prefix + 10 random hex chars. */
export function makePublicSlug(clientCompany?: string, clientName?: string): string {
  const prefix =
    (clientCompany || clientName || "proposal")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "proposal";
  return `${prefix}-${crypto.randomBytes(5).toString("hex")}`;
}
