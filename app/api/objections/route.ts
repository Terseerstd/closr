import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import dbConnect from "@/lib/db";
import ObjectionLog from "@/models/ObjectionLog";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

// GET user's saved objections
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let decoded: any = null;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    await dbConnect();
    const objections = await ObjectionLog.find({ userId: decoded.userId }).sort({ createdAt: -1 });

    return NextResponse.json({ objections });
  } catch (error: any) {
    console.error("Fetch objections error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch objections" }, { status: 500 });
  }
}

// POST save objection log
export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let decoded: any = null;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();

    const objection = await ObjectionLog.create({
      userId: decoded.userId,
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
  } catch (error: any) {
    console.error("Save objection error:", error);
    return NextResponse.json({ error: error.message || "Failed to save objection" }, { status: 500 });
  }
}

// PATCH update objection outcome or selected script
export async function PATCH(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let decoded: any = null;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    await dbConnect();
    const { id, outcome, selectedScript, notes } = await req.json();

    const updated = await ObjectionLog.findOneAndUpdate(
      { _id: id, userId: decoded.userId },
      { ...(outcome && { outcome }), ...(selectedScript && { selectedScript }), ...(notes && { notes }) },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Objection record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, objection: updated });
  } catch (error: any) {
    console.error("Update objection error:", error);
    return NextResponse.json({ error: error.message || "Failed to update objection" }, { status: 500 });
  }
}
