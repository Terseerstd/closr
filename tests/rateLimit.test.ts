import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rateLimit";

describe("rateLimit", () => {
  it("allows up to the limit, then returns 429", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000)).toBeNull();
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("Retry-After")).toBeTruthy();
  });

  it("resets after the window", async () => {
    const key = `test:${Math.random()}`;
    expect(rateLimit(key, 1, 20)).toBeNull();
    expect(rateLimit(key, 1, 20)?.status).toBe(429);
    await new Promise((r) => setTimeout(r, 30));
    expect(rateLimit(key, 1, 20)).toBeNull();
  });
});
