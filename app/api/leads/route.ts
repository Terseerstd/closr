import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/db";
import Lead from "@/models/Lead";

// GET user's leads
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const leads = await Lead.find({ userId: session.userId }).sort({ createdAt: -1 });

    return NextResponse.json({ leads });
  } catch (error: unknown) {
    console.error("Fetch leads error:", error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "") || "Failed to fetch leads" }, { status: 500 });
  }
}

// PATCH update lead status
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id, status } = await req.json();

    const lead = await Lead.findOneAndUpdate(
      { _id: id, userId: session.userId },
      { status },
      { new: true, runValidators: true }
    );

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (error: unknown) {
    console.error("Update lead error:", error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "") || "Failed to update lead" }, { status: 500 });
  }
}
