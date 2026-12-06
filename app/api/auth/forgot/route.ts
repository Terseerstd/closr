import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { normalizeEmail } from "@/lib/verification";
import { sendPasswordResetEmail, appUrl } from "@/lib/mailer";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

const RESET_TTL_MS = 30 * 60 * 1000;

// POST start a password reset. Same answer whether or not the account exists.
export async function POST(req: Request) {
  try {
    const { email: rawEmail } = await req.json();
    const email = normalizeEmail(rawEmail);
    if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });

    const limited =
      rateLimit(`forgot:ip:${getClientIp(req)}`, 10, FIFTEEN_MINUTES) ||
      rateLimit(`forgot:email:${email}`, 3, FIFTEEN_MINUTES);
    if (limited) return limited;

    await dbConnect();
    const user = await User.findOne({ email, isVerified: true });
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.passwordResetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
      user.passwordResetExpires = new Date(Date.now() + RESET_TTL_MS);
      await user.save();

      const url = `${appUrl()}/reset-password?email=${encodeURIComponent(email)}&token=${token}`;
      await sendPasswordResetEmail(email, url);
    }

    return NextResponse.json({ message: "If an account exists for that email, a reset link is on its way." });
  } catch (error: unknown) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
