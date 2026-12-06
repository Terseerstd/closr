import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { issueVerificationCode, normalizeEmail } from "@/lib/verification";
import { generateUniqueHandle } from "@/lib/handle";
import { rateLimit, getClientIp, FIFTEEN_MINUTES } from "@/lib/rateLimit";

const MIN_PASSWORD_LENGTH = 8;

export async function POST(req: Request) {
  try {
    const { name: rawName, email: rawEmail, password } = await req.json();
    const name = typeof rawName === "string" ? rawName.trim() : "";
    const email = normalizeEmail(rawEmail);

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
        { status: 400 }
      );
    }

    const limited =
      rateLimit(`register:ip:${getClientIp(req)}`, 10, FIFTEEN_MINUTES) ||
      rateLimit(`register:email:${email}`, 5, FIFTEEN_MINUTES);
    if (limited) return limited;

    await dbConnect();
    const hashedPassword = await bcrypt.hash(password, 10);
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.isVerified) {
        return NextResponse.json({ error: "Email is already registered" }, { status: 400 });
      }
      // Unverified sign-up retried: update details and send a fresh code.
      existingUser.name = name;
      existingUser.password = hashedPassword;
      await issueVerificationCode(existingUser);
      return NextResponse.json({ message: "Registration updated. Verification code sent.", email }, { status: 200 });
    }

    const user = new User({
      name,
      email,
      password: hashedPassword,
      isVerified: false,
      handle: await generateUniqueHandle(name),
    });
    await issueVerificationCode(user); // saves the user, then emails the code

    return NextResponse.json({ message: "User registered. Verification code sent.", email }, { status: 201 });
  } catch (error: unknown) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Something went wrong during registration" }, { status: 500 });
  }
}
