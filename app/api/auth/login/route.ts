import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/auth";
import { issueVerificationCode, normalizeEmail } from "@/lib/verification";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, password } = await req.json();
    const email = normalizeEmail(rawEmail);

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const limited =
      rateLimit(`login:ip:${getClientIp(req)}`, 30, FIFTEEN_MINUTES) ||
      rateLimit(`login:email:${email}`, 10, FIFTEEN_MINUTES);
    if (limited) return limited;

    await dbConnect();
    const user = await User.findOne({ email });
    const isPasswordMatch = user?.password ? await bcrypt.compare(password, user.password) : false;

    if (!user || !isPasswordMatch) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
    }

    if (!user.isVerified) {
      await issueVerificationCode(user);
      return NextResponse.json(
        {
          error: "Account is not verified. A verification code has been sent to your email.",
          requiresVerification: true,
          email: user.email,
        },
        { status: 403 }
      );
    }

    await createSession(user);

    return NextResponse.json(
      { message: "Login successful", user: { name: user.name, email: user.email } },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Something went wrong during login" }, { status: 500 });
  }
}
