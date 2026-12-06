import { describe, expect, it } from "vitest";
import { hashProposalTerms, makePublicSlug } from "@/lib/publicProposal";
import type { IProposal } from "@/models/Proposal";

const proposal = {
  title: "Growth Plan",
  clientName: "Ada",
  clientCompany: "Acme",
  problemStatement: "p",
  proposedSolution: "s",
  deliverables: ["one"],
  pricingTiers: [{ name: "Core", price: 1000, billingType: "one-time", features: ["x"], description: "" }],
  roiStatement: "r",
  nextSteps: "n",
} as unknown as IProposal;

describe("hashProposalTerms", () => {
  it("is stable for the same terms", () => {
    expect(hashProposalTerms(proposal, "Core")).toBe(hashProposalTerms(proposal, "Core"));
  });

  it("changes when a price or the chosen tier changes", () => {
    const pricier = { ...proposal, pricingTiers: [{ ...proposal.pricingTiers[0], price: 2000 }] } as unknown as IProposal;
    expect(hashProposalTerms(pricier, "Core")).not.toBe(hashProposalTerms(proposal, "Core"));
    expect(hashProposalTerms(proposal, "Other")).not.toBe(hashProposalTerms(proposal, "Core"));
  });
});

describe("makePublicSlug", () => {
  it("has a readable prefix and an unguessable suffix", () => {
    const slug = makePublicSlug("Acme & Sons Ltd", "Ada");
    expect(slug).toMatch(/^acme-sons-ltd-[0-9a-f]{10}$/);
    expect(makePublicSlug("Acme", "Ada")).not.toBe(makePublicSlug("Acme", "Ada"));
  });
});
