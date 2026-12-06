import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/proposalPayments", () => ({ confirmProposalPayment: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/lib/billing", () => ({
  SUBSCRIPTION_REF_PREFIX: "closrsub_",
  applySubscription: vi.fn(async () => null),
  confirmSubscriptionCheckout: vi.fn(async () => ({ ok: true })),
  markSubscriptionAttention: vi.fn(async () => undefined),
  refreshSubscriptionsForCustomer: vi.fn(async () => undefined),
}));

import { POST } from "@/app/api/webhooks/paystack/route";
import { confirmProposalPayment } from "@/lib/proposalPayments";
import { applySubscription, confirmSubscriptionCheckout, refreshSubscriptionsForCustomer } from "@/lib/billing";

function request(payload: unknown, signature?: string) {
  const body = JSON.stringify(payload);
  const sig = signature ?? crypto.createHmac("sha512", "sk_test_unit").update(body).digest("hex");
  return new Request("http://localhost/api/webhooks/paystack", {
    method: "POST",
    headers: { "x-paystack-signature": sig },
    body,
  });
}

beforeEach(() => vi.clearAllMocks());

describe("Paystack webhook", () => {
  it("rejects unsigned requests", async () => {
    const res = await POST(request({ event: "charge.success", data: {} }, "bad"));
    expect(res.status).toBe(401);
    expect(confirmProposalPayment).not.toHaveBeenCalled();
  });

  it("routes proposal charges to proposal confirmation", async () => {
    const res = await POST(request({ event: "charge.success", data: { reference: "closr_x_1", status: "success" } }));
    expect(res.status).toBe(200);
    expect(confirmProposalPayment).toHaveBeenCalledOnce();
    expect(confirmSubscriptionCheckout).not.toHaveBeenCalled();
  });

  it("routes first subscription charges to subscription checkout", async () => {
    await POST(request({ event: "charge.success", data: { reference: "closrsub_u_1", plan: { plan_code: "PLN_startup" } } }));
    expect(confirmSubscriptionCheckout).toHaveBeenCalledOnce();
    expect(confirmProposalPayment).not.toHaveBeenCalled();
  });

  it("refreshes the subscription on Paystack-initiated renewals", async () => {
    await POST(
      request({ event: "charge.success", data: { reference: "T123", plan: { plan_code: "PLN_startup" }, customer: { id: 7 } } })
    );
    expect(refreshSubscriptionsForCustomer).toHaveBeenCalledWith(7, undefined);
  });

  it("records cancellations", async () => {
    await POST(request({ event: "subscription.disable", data: { subscription_code: "SUB_1" } }));
    expect(applySubscription).toHaveBeenCalledWith({ subscription_code: "SUB_1" }, "cancelled");
  });

  it("acknowledges unknown events", async () => {
    const res = await POST(request({ event: "transfer.success", data: {} }));
    expect(res.status).toBe(200);
  });

  it("returns 500 so Paystack retries when processing fails", async () => {
    vi.mocked(confirmProposalPayment).mockRejectedValueOnce(new Error("db down"));
    const res = await POST(request({ event: "charge.success", data: { reference: "closr_x_1" } }));
    expect(res.status).toBe(500);
  });
});
