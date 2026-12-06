import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";
import { MAX_VERIFICATION_ATTEMPTS, normalizeEmail } from "@/lib/verification";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

function codesMatch(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export async function POST(req: Request) {
  try {
    const { email: rawEmail, code } = await req.json();
    const email = normalizeEmail(rawEmail);

    if (!email || !code) {
      return NextResponse.json({ error: "Email and verification code are required" }, { status: 400 });
    }

    const limited = rateLimit(`verify:ip:${getClientIp(req)}`, 30, FIFTEEN_MINUTES);
    if (limited) return limited;

    await dbConnect();
    const user = await User.findOne({ email });

    if (!user || user.isVerified || !user.verificationCode) {
      return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 400 });
    }

    if ((user.verificationAttempts || 0) >= MAX_VERIFICATION_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many incorrect attempts. Please request a new code." },
        { status: 429 }
      );
    }

    if (user.verificationCodeExpires && new Date() > user.verificationCodeExpires) {
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (!codesMatch(user.verificationCode, String(code).trim())) {
      user.verificationAttempts = (user.verificationAttempts || 0) + 1;
      await user.save();
      const remaining = MAX_VERIFICATION_ATTEMPTS - user.verificationAttempts;
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`
              : "Too many incorrect attempts. Please request a new code.",
        },
        { status: 400 }
      );
    }

    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 0;
    await user.save();

    await createSession(user);

    return NextResponse.json(
      { message: "Account verified successfully", user: { name: user.name, email: user.email } },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Verification error:", error);
    return NextResponse.json({ error: "Something went wrong during verification" }, { status: 500 });
  }
}
