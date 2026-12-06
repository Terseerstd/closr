import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/db";
import ObjectionLog from "@/models/ObjectionLog";

// GET user's saved objections
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const objections = await ObjectionLog.find({ userId: session.userId }).sort({ createdAt: -1 });

    return NextResponse.json({ objections });
  } catch (error: unknown) {
    console.error("Fetch objections error:", error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "") || "Failed to fetch objections" }, { status: 500 });
  }
}

// POST save objection log
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();

    const objection = await ObjectionLog.create({
      userId: session.userId,
      clientName: body.clientName,
      dealContext: body.dealContext,
      objectionText: body.objectionText,
      category: body.category || "price_budget",
      responses: body.responses || [],
      selectedScript: body.selectedScript,
      outcome: body.outcome || "pending",
      notes: body.notes,
    });

    return NextResponse.json({ success: true, objection }, { status: 201 });
  } catch (error: unknown) {
    console.error("Save objection error:", error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "") || "Failed to save objection" }, { status: 500 });
  }
}

// PATCH update objection outcome or selected script
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id, outcome, selectedScript, notes } = await req.json();

    const updated = await ObjectionLog.findOneAndUpdate(
      { _id: id, userId: session.userId },
      { ...(outcome && { outcome }), ...(selectedScript && { selectedScript }), ...(notes && { notes }) },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Objection record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, objection: updated });
  } catch (error: unknown) {
    console.error("Update objection error:", error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : "") || "Failed to update objection" }, { status: 500 });
  }
}
