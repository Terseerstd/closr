import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getSession, createSession } from "@/lib/auth";
import { HANDLE_PATTERN, ensureHandle } from "@/lib/handle";
import { validationError } from "@/lib/validation";

const RESERVED_HANDLES = new Set(["admin", "api", "closr", "dashboard", "login", "register", "support", "settings"]);

const accountInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  businessName: z.string().trim().max(120).default(""),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(HANDLE_PATTERN, "Handle: 3-40 lowercase letters, numbers or dashes, starting and ending with a letter or number")
    .refine((h) => !RESERVED_HANDLES.has(h), "That handle is reserved"),
  calendarUrl: z
    .string()
    .trim()
    .max(500)
    .refine((u) => u === "" || /^https:\/\/\S+$/.test(u), "Booking link must start with https://")
    .default(""),
  autoFollowUps: z.boolean().default(false),
});

// GET the signed-in user's profile
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  await ensureHandle(session.userId);
  const user = await User.findById(session.userId).select("name email businessName handle calendarUrl autoFollowUps");
  if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  return NextResponse.json({ account: user });
}

// PATCH update profile fields
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = accountInput.safeParse(await req.json());
    if (!parsed.success) return validationError(parsed.error);

    await dbConnect();
    const taken = await User.exists({ handle: parsed.data.handle, _id: { $ne: session.userId } });
    if (taken) return NextResponse.json({ error: "That handle is already taken" }, { status: 409 });

    const user = await User.findByIdAndUpdate(
      session.userId,
      {
        $set: {
          name: parsed.data.name,
          businessName: parsed.data.businessName || undefined,
          handle: parsed.data.handle,
          calendarUrl: parsed.data.calendarUrl || undefined,
          autoFollowUps: parsed.data.autoFollowUps,
        },
      },
      { new: true }
    ).select("name email businessName handle calendarUrl autoFollowUps");
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    // Name lives in the session token too: refresh it.
    if (user.name !== session.name) await createSession(user);

    return NextResponse.json({ success: true, account: user });
  } catch (error: unknown) {
    console.error("Update account error:", error);
    return NextResponse.json({ error: "Failed to update account" }, { status: 500 });
  }
}
