import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/db";
import Offer from "@/models/Offer";
import { offerInput, validationError } from "@/lib/validation";

// GET user's offers
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const offers = await Offer.find({ userId: session.userId }).sort({ createdAt: -1 });

    return NextResponse.json({ offers });
  } catch (error: unknown) {
    console.error("Fetch offers error:", error);
    return NextResponse.json({ error: "Failed to fetch offers" }, { status: 500 });
  }
}

// POST save a new offer
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = offerInput.safeParse(await req.json());
    if (!parsed.success) return validationError(parsed.error);

    await dbConnect();
    const offer = await Offer.create({ ...parsed.data, userId: session.userId });

    return NextResponse.json({ success: true, offer }, { status: 201 });
  } catch (error: unknown) {
    console.error("Save offer error:", error);
    return NextResponse.json({ error: "Failed to save offer" }, { status: 500 });
  }
}
