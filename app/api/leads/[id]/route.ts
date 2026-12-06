import { NextResponse } from "next/server";
import { loadOwnedLead } from "@/lib/ownerLead";

// GET one lead with its discovery brief and call summary
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const loaded = await loadOwnedLead((await params).id);
  if ("response" in loaded) return loaded.response;
  return NextResponse.json({ lead: loaded.lead });
}
