import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { isValidWebhookSignature, toSubunit } from "@/lib/paystack";

const sign = (body: string, key = "sk_test_unit") => crypto.createHmac("sha512", key).update(body).digest("hex");

describe("isValidWebhookSignature", () => {
  const body = JSON.stringify({ event: "charge.success", data: { reference: "abc" } });

  it("accepts a body signed with the secret key", () => {
    expect(isValidWebhookSignature(body, sign(body))).toBe(true);
  });

  it("rejects a missing, wrong-key or tampered signature", () => {
    expect(isValidWebhookSignature(body, null)).toBe(false);
    expect(isValidWebhookSignature(body, sign(body, "sk_test_other"))).toBe(false);
    expect(isValidWebhookSignature(body + " ", sign(body))).toBe(false);
    expect(isValidWebhookSignature(body, "deadbeef")).toBe(false);
  });
});

describe("toSubunit", () => {
  it("converts to integer kobo/cents", () => {
    expect(toSubunit(2500)).toBe(250000);
    expect(toSubunit(19.99)).toBe(1999);
  });
});
