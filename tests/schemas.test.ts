import { describe, expect, it } from "vitest";
import { leadScoreSchema, offerSchema } from "@/lib/aiSchemas";
import { proposalContentInput } from "@/lib/validation";

describe("leadScoreSchema", () => {
  const base = {
    summary: "Clear need",
    budgetFitAnalysis: "Fits",
    intentSignals: ["Specific scope"],
    recommendedOfferAngle: "Lead with the core tier",
  };

  it("derives the tier from the score, ignoring the model's tier", () => {
    expect(leadScoreSchema.parse({ ...base, qualificationScore: 80, tier: "disqualify" }).tier).toBe("high_priority");
    expect(leadScoreSchema.parse({ ...base, qualificationScore: 60 }).tier).toBe("nurture");
    expect(leadScoreSchema.parse({ ...base, qualificationScore: 10 }).tier).toBe("disqualify");
  });

  it("rejects out-of-range scores and rounds decimals", () => {
    expect(leadScoreSchema.safeParse({ ...base, qualificationScore: 140 }).success).toBe(false);
    expect(leadScoreSchema.parse({ ...base, qualificationScore: "74.6" }).qualificationScore).toBe(75);
  });
});

describe("offerSchema", () => {
  it("coerces prices and falls back to one-time billing for unknown values", () => {
    const parsed = offerSchema.parse({
      title: "Growth Suite",
      uniqueApproach: "Outcome-led",
      packages: [{ name: "Core", tagline: "t", positioning: "p", price: "2500", billingType: "weekly" }],
    });
    expect(parsed.packages[0].price).toBe(2500);
    expect(parsed.packages[0].billingType).toBe("one-time");
  });
});

describe("proposalContentInput", () => {
  const proposal = {
    title: "Proposal",
    clientName: "Ada",
    clientEmail: "ADA@Example.com ",
    problemStatement: "Problem",
    proposedSolution: "Solution",
    pricingTiers: [{ name: "Core", price: 1000 }],
  };

  it("normalizes the client email", () => {
    expect(proposalContentInput.parse(proposal).clientEmail).toBe("ada@example.com");
  });

  it("rejects duplicate tier names and missing tiers", () => {
    expect(
      proposalContentInput.safeParse({ ...proposal, pricingTiers: [{ name: "A", price: 1 }, { name: "A", price: 2 }] }).success
    ).toBe(false);
    expect(proposalContentInput.safeParse({ ...proposal, pricingTiers: [] }).success).toBe(false);
  });
});
