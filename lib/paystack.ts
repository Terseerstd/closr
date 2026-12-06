import crypto from "crypto";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export const PAYSTACK_CURRENCY = (process.env.PAYSTACK_CURRENCY || "NGN").toUpperCase();

function getSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }
  return key;
}

/** Paystack amounts are integers in the currency's subunit (kobo, pesewas, cents). */
export function toSubunit(amount: number): number {
  return Math.round(amount * 100);
}

export interface PaystackTransaction {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed";
  reference: string;
  amount: number; // subunit
  currency: string;
  channel?: string;
  paid_at?: string | null;
  customer?: { email?: string; customer_code?: string; id?: number };
  plan?: { plan_code?: string } | string | null;
  metadata?: Record<string, unknown> | string | null;
}

interface PaystackResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  const body = (await res.json().catch(() => null)) as PaystackResponse<T> | null;

  if (!res.ok || !body?.status) {
    throw new Error(body?.message || `Paystack request failed with status ${res.status}`);
  }

  return body.data;
}

export async function initializeTransaction(params: {
  email: string;
  amount: number; // main currency unit, e.g. naira
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorization_url: string; access_code: string; reference: string }> {
  return paystackRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: toSubunit(params.amount),
      currency: PAYSTACK_CURRENCY,
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
    }),
  });
}

export async function verifyTransaction(reference: string): Promise<PaystackTransaction> {
  return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Checks the x-paystack-signature header: HMAC-SHA512 of the raw body, keyed with the secret key. */
export function isValidWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = crypto.createHmac("sha512", getSecretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- Subscriptions ----------

export interface PaystackPlan {
  id: number;
  name: string;
  plan_code: string;
  amount: number; // subunit
  interval: string;
  currency: string;
}

export interface PaystackSubscription {
  id: number;
  subscription_code: string;
  email_token: string;
  status: string;
  next_payment_date?: string | null;
  plan?: { plan_code?: string; name?: string };
  customer?: { customer_code?: string; email?: string; id?: number };
}

const planCache = new Map<string, { plan: PaystackPlan; at: number }>();

/** Plan details (price, interval), cached for 10 minutes. */
export async function fetchPlan(planCode: string): Promise<PaystackPlan> {
  const cached = planCache.get(planCode);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.plan;
  const plan = await paystackRequest<PaystackPlan>(`/plan/${encodeURIComponent(planCode)}`);
  planCache.set(planCode, { plan, at: Date.now() });
  return plan;
}

/** Starts checkout for a subscription: Paystack bills the plan's amount and creates the subscription on success. */
export async function initializeSubscription(params: {
  email: string;
  planCode: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorization_url: string; reference: string }> {
  const plan = await fetchPlan(params.planCode);
  return paystackRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: plan.amount,
      currency: plan.currency,
      plan: params.planCode,
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
    }),
  });
}

export async function listSubscriptions(customerId: number | string): Promise<PaystackSubscription[]> {
  return paystackRequest(`/subscription?customer=${encodeURIComponent(String(customerId))}`);
}

export async function fetchSubscription(code: string): Promise<PaystackSubscription> {
  return paystackRequest(`/subscription/${encodeURIComponent(code)}`);
}

export async function disableSubscription(code: string, emailToken: string): Promise<void> {
  await paystackRequest("/subscription/disable", {
    method: "POST",
    body: JSON.stringify({ code, token: emailToken }),
  });
}

/** Paystack-hosted page where the customer can update their card. */
export async function subscriptionManageLink(code: string): Promise<string> {
  const data = await paystackRequest<{ link: string }>(`/subscription/${encodeURIComponent(code)}/manage/link`);
  return data.link;
}
