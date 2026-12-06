import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/followUps", async (orig) => {
  const actual = await orig<typeof import("@/lib/followUps")>();
  return { ...actual, runFollowUps: vi.fn(async () => ({ proposalsChecked: 0, proposalFollowUpsSent: 0, objectionDraftsSent: 0, errors: 0 })) };
});

import { nextFollowUpDue } from "@/lib/followUps";
import { GET as cron } from "@/app/api/cron/follow-ups/route";

const DAY = 24 * 60 * 60 * 1000;
const sent = new Date("2026-12-01T09:00:00Z");

describe("nextFollowUpDue", () => {
  it("follows the day 3 / 7 / 14 cadence from the last contact", () => {
    expect(nextFollowUpDue({ lastContactAt: sent, createdAt: sent, followUps: [] })?.getTime()).toBe(sent.getTime() + 3 * DAY);
    const afterFirst = new Date(sent.getTime() + 3 * DAY);
    expect(nextFollowUpDue({ lastContactAt: afterFirst, createdAt: sent, followUps: [{ step: 1 }] })?.getTime()).toBe(
      sent.getTime() + 7 * DAY
    );
  });

  it("falls back to createdAt and stops after three follow-ups", () => {
    expect(nextFollowUpDue({ createdAt: sent })?.getTime()).toBe(sent.getTime() + 3 * DAY);
    expect(nextFollowUpDue({ createdAt: sent, followUps: [{ step: 1 }, { step: 2 }, { step: 3 }] })).toBeNull();
  });
});

describe("cron endpoint", () => {
  const call = (auth?: string) =>
    cron(new Request("http://localhost/api/cron/follow-ups", { headers: auth ? { authorization: auth } : {} }));

  it("is disabled without CRON_SECRET", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer x")).status).toBe(503);
    vi.unstubAllEnvs();
  });

  it("requires the bearer secret", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret-value");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call("Bearer s3cret-value")).status).toBe(200);
    vi.unstubAllEnvs();
  });
});
