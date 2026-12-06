import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { normalizeEmail } from "@/lib/verification";
import { createSession } from "@/lib/auth";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

// POST finish a password reset with the emailed token, then sign the user in.
export async function POST(req: Request) {
  try {
    const { email: rawEmail, token, password } = await req.json();
    const email = normalizeEmail(rawEmail);

    const limited = rateLimit(`reset:ip:${getClientIp(req)}`, 10, FIFTEEN_MINUTES);
    if (limited) return limited;

    if (!email || typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
      return NextResponse.json({ error: "This reset link is invalid. Request a new one." }, { status: 400 });
    }
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }

    await dbConnect();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      email,
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json({ error: "This reset link is invalid or has expired. Request a new one." }, { status: 400 });
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    await createSession(user);
    return NextResponse.json({ message: "Password updated" });
  } catch (error: unknown) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
