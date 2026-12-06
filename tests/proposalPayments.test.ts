import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  proposal: null as null | Record<string, unknown>,
  updateResult: { modifiedCount: 1 },
}));

vi.mock("@/lib/db", () => ({ default: vi.fn(async () => undefined) }));
vi.mock("@/lib/notifications", () => ({ notifyOwnerOfProposalEvent: vi.fn(async () => undefined) }));
vi.mock("@/models/Proposal", () => ({
  default: {
    findOne: vi.fn(async (q: Record<string, unknown>) =>
      store.proposal && (store.proposal.payment as { reference?: string })?.reference === q["payment.reference"] ? store.proposal : null
    ),
    findById: vi.fn(async () => store.proposal),
    updateOne: vi.fn(async () => store.updateResult),
  },
}));

import Proposal from "@/models/Proposal";
import { confirmProposalPayment, getPayableTier } from "@/lib/proposalPayments";
import type { PaystackTransaction } from "@/lib/paystack";

const tx = (over: Partial<PaystackTransaction> = {}): PaystackTransaction => ({
  id: 99,
  status: "success",
  reference: "closr_abc_1",
  amount: 250000,
  currency: "NGN",
  paid_at: "2026-12-01T10:00:00Z",
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  store.updateResult = { modifiedCount: 1 };
  store.proposal = {
    _id: "507f1f77bcf86cd799439011",
    publicSlug: "acme-1234567890",
    payment: { paid: false, amount: 2500, currency: "NGN", reference: "closr_abc_1" },
  };
});

describe("confirmProposalPayment", () => {
  it("marks the proposal paid when amount and currency match", async () => {
    const result = await confirmProposalPayment(tx());
    expect(result).toEqual({ ok: true, alreadyPaid: false, slug: "acme-1234567890" });
    expect(Proposal.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ "payment.paid": { $ne: true } }),
      expect.objectContaining({ $set: expect.objectContaining({ "payment.paid": true, status: "paid" }) })
    );
  });

  it("rejects an underpayment", async () => {
    const result = await confirmProposalPayment(tx({ amount: 100 }));
    expect(result.ok).toBe(false);
    expect(Proposal.updateOne).not.toHaveBeenCalled();
  });

  it("rejects a different currency", async () => {
    const result = await confirmProposalPayment(tx({ currency: "USD" }));
    expect(result.ok).toBe(false);
  });

  it("ignores unsuccessful transactions", async () => {
    expect((await confirmProposalPayment(tx({ status: "abandoned" }))).ok).toBe(false);
  });

  it("is idempotent when the proposal is already paid", async () => {
    (store.proposal!.payment as { paid: boolean }).paid = true;
    expect(await confirmProposalPayment(tx())).toEqual({ ok: true, alreadyPaid: true, slug: "acme-1234567890" });
    expect(Proposal.updateOne).not.toHaveBeenCalled();
  });

  it("finds the proposal through metadata when an older checkout reference was paid", async () => {
    const result = await confirmProposalPayment(
      tx({ reference: "closr_abc_old", metadata: { proposalId: "507f1f77bcf86cd799439011" } })
    );
    expect(result.ok).toBe(true);
    expect(Proposal.findById).toHaveBeenCalledWith("507f1f77bcf86cd799439011");
  });
});

describe("getPayableTier", () => {
  const tiers = [
    { name: "Lite", price: 1, billingType: "one-time" as const, description: "", features: [] },
    { name: "Core", price: 2, billingType: "one-time" as const, description: "", features: [], recommended: true },
  ];
  it("prefers the selected tier, then the recommended one", () => {
    expect(getPayableTier({ pricingTiers: tiers, selectedTierName: "Lite" })?.name).toBe("Lite");
    expect(getPayableTier({ pricingTiers: tiers, selectedTierName: undefined })?.name).toBe("Core");
  });
});
