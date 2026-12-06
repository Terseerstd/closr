import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession } from "@/lib/auth";
import { rateLimit, FIFTEEN_MINUTES } from "@/lib/rateLimit";

// POST change password (requires the current one)
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const limited = rateLimit(`password:${session.userId}`, 5, FIFTEEN_MINUTES);
    if (limited) return limited;

    const { currentPassword, newPassword } = await req.json();
    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(session.userId);
    if (!user?.password || typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, user.password))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Change password error:", error);
    return NextResponse.json({ error: "Failed to change password" }, { status: 500 });
  }
}
