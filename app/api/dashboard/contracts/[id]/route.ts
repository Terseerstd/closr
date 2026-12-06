import { NextResponse } from "next/server";
import { z } from "zod";
import Contract from "@/models/Contract";
import { loadOwnedContract } from "@/lib/ownerContract";
import { validationError } from "@/lib/validation";

const contentInput = z.object({
  title: z.string().trim().min(1).max(200),
  sections: z
    .array(z.object({ heading: z.string().trim().min(1).max(200), body: z.string().trim().min(1).max(20000) }))
    .min(1)
    .max(40),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const loaded = await loadOwnedContract((await params).id);
  if ("response" in loaded) return loaded.response;
  return NextResponse.json({ contract: loaded.contract });
}

// PATCH edit title/sections until the client signs
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const loaded = await loadOwnedContract((await params).id);
  if ("response" in loaded) return loaded.response;
  const { contract } = loaded;
  if (contract.clientSignature?.signed) {
    return NextResponse.json({ error: "Signed contracts can't be edited." }, { status: 409 });
  }
  const parsed = contentInput.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return validationError(parsed.error);

  contract.title = parsed.data.title;
  contract.set("sections", parsed.data.sections);
  await contract.save();
  return NextResponse.json({ success: true, contract });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const loaded = await loadOwnedContract((await params).id);
  if ("response" in loaded) return loaded.response;
  if (loaded.contract.clientSignature?.signed) {
    return NextResponse.json({ error: "Signed contracts can't be deleted." }, { status: 409 });
  }
  await Contract.deleteOne({ _id: loaded.contract._id });
  return NextResponse.json({ success: true });
}
