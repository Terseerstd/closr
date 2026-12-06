import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { issueVerificationCode, normalizeEmail } from "@/lib/verification";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

// POST resend a verification code. Always answers the same way so it can't be
// used to discover which emails have accounts.
export async function POST(req: Request) {
  try {
    const { email: rawEmail } = await req.json();
    const email = normalizeEmail(rawEmail);
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const limited =
      rateLimit(`resend:ip:${getClientIp(req)}`, 10, FIFTEEN_MINUTES) ||
      rateLimit(`resend:email:${email}`, 3, FIFTEEN_MINUTES);
    if (limited) return limited;

    await dbConnect();
    const user = await User.findOne({ email });
    if (user && !user.isVerified) {
      await issueVerificationCode(user);
    }

    return NextResponse.json({ message: "If that account needs verification, a new code has been sent." });
  } catch (error: unknown) {
    console.error("Resend code error:", error);
    return NextResponse.json({ error: "Failed to resend code" }, { status: 500 });
  }
}
