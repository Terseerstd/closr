import crypto from "crypto";
import { NextResponse } from "next/server";
import { runFollowUps } from "@/lib/followUps";

export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

// Called by a scheduler (Vercel Cron, GitHub Actions, cron-job.org...) with
// `Authorization: Bearer $CRON_SECRET`. Sends due follow-ups.
async function handler(req: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const result = await runFollowUps();
    console.log("[cron] follow-ups", result);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[cron] follow-ups failed", error);
    return NextResponse.json({ error: "Follow-up run failed" }, { status: 500 });
  }
}

export const GET = handler; // Vercel Cron uses GET
export const POST = handler;
