import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Offer from "@/models/Offer";
import { getSession } from "@/lib/auth";
import { offerInput, objectIdParam, validationError } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function ownedOfferFilter(id: string) {
  const session = await getSession();
  if (!session) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  if (!objectIdParam.safeParse(id).success) {
    return { response: NextResponse.json({ error: "Offer not found" }, { status: 404 }) } as const;
  }
  return { filter: { _id: id, userId: session.userId } } as const;
}

// PATCH replace an offer's content
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const owned = await ownedOfferFilter((await params).id);
    if ("response" in owned) return owned.response;

    const parsed = offerInput.safeParse(await req.json());
    if (!parsed.success) return validationError(parsed.error);

    await dbConnect();
    const offer = await Offer.findOneAndUpdate(owned.filter, { $set: parsed.data }, { new: true, runValidators: true });
    if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    return NextResponse.json({ success: true, offer });
  } catch (error: unknown) {
    console.error("Update offer error:", error);
    return NextResponse.json({ error: "Failed to update offer" }, { status: 500 });
  }
}

// DELETE an offer. Proposals built from it keep their own copy of the content.
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const owned = await ownedOfferFilter((await params).id);
    if ("response" in owned) return owned.response;

    await dbConnect();
    const result = await Offer.deleteOne(owned.filter);
    if (result.deletedCount === 0) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete offer error:", error);
    return NextResponse.json({ error: "Failed to delete offer" }, { status: 500 });
  }
}
