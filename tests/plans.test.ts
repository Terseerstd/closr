import { describe, expect, it } from "vitest";
import { effectivePlan, planIdForPaystackCode } from "@/lib/plans";

const DAY = 24 * 60 * 60 * 1000;
const future = new Date(Date.now() + 10 * DAY);
const longPast = new Date(Date.now() - 10 * DAY);

describe("effectivePlan", () => {
  it("defaults to Free", () => {
    expect(effectivePlan(undefined).id).toBe("free");
    expect(effectivePlan({ plan: "free" }).id).toBe("free");
  });

  it("grants the paid plan while the period is paid", () => {
    expect(effectivePlan({ plan: "startup", status: "active", nextPaymentDate: future }).id).toBe("startup");
  });

  it("keeps access after cancelling until the period ends", () => {
    expect(effectivePlan({ plan: "professional", status: "cancelled", nextPaymentDate: future }).id).toBe("professional");
    expect(effectivePlan({ plan: "professional", status: "cancelled", nextPaymentDate: longPast }).id).toBe("free");
  });

  it("falls back to Free once a lapsed period passes the grace window", () => {
    expect(effectivePlan({ plan: "startup", status: "attention", nextPaymentDate: longPast }).id).toBe("free");
    expect(effectivePlan({ plan: "startup", status: "completed", nextPaymentDate: future }).id).toBe("free");
  });
});

describe("planIdForPaystackCode", () => {
  it("maps configured Paystack plan codes", () => {
    expect(planIdForPaystackCode("PLN_startup")).toBe("startup");
    expect(planIdForPaystackCode("PLN_pro")).toBe("professional");
    expect(planIdForPaystackCode("PLN_unknown")).toBeNull();
    expect(planIdForPaystackCode(undefined)).toBeNull();
  });
});
