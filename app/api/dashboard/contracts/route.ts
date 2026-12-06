import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getSession } from "@/lib/auth";
import Contract from "@/models/Contract";

// GET the user's contracts (without signature images)
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await dbConnect();
  const contracts = await Contract.find({ userId: session.userId })
    .select("-clientSignature.signatureDataUrl -sections")
    .sort({ createdAt: -1 })
    .lean();
  return NextResponse.json({ contracts });
}
