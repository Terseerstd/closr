import { NextResponse } from "next/server";

/**
 * Fixed-window, in-memory rate limiter.
 * Good enough for a single server instance; on serverless or multiple instances,
 * swap the Map for a shared store (e.g. Upstash Redis) with the same interface.
 */
type Bucket = { count: number; resetAt: number };
const buckets: Map<string, Bucket> =
  ((globalThis as Record<string, unknown>).__closrRateLimit as Map<string, Bucket>) || new Map();
(globalThis as Record<string, unknown>).__closrRateLimit = buckets;

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

/** Returns a 429 response when the key is over its limit, otherwise null. */
export function rateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return null;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }
  return null;
}

export const FIFTEEN_MINUTES = 15 * 60 * 1000;
