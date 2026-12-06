import { NextResponse } from "next/server";
import { loadOwnedContract } from "@/lib/ownerContract";
import { sendContractToClient } from "@/lib/contracts";
import { rateLimit } from "@/lib/rateLimit";

// POST sign as the provider (typed name) and email the contract to the client
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const loaded = await loadOwnedContract((await params).id);
    if ("response" in loaded) return loaded.response;
    const { contract, session } = loaded;

    if (contract.clientSignature?.signed) {
      return NextResponse.json({ error: "This contract is already signed." }, { status: 409 });
    }
    const limited = rateLimit(`send:${session.userId}:${contract._id}`, 5, 60 * 60 * 1000);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const signedByName = typeof body.signedByName === "string" ? body.signedByName.trim() : "";
    if (!signedByName || signedByName.length > 120) {
      return NextResponse.json({ error: "Type your full name to sign for your business." }, { status: 400 });
    }

    contract.providerSignature = { signedByName, signedAt: new Date() };
    contract.status = "sent";
    contract.sentAt = new Date();
    await contract.save();

    try {
      await sendContractToClient(contract, typeof body.message === "string" ? body.message.slice(0, 2000) : undefined);
    } catch (e) {
      console.error("Contract email failed", e);
      return NextResponse.json({
        success: true,
        contract,
        emailError: "Contract marked as sent, but the email failed. Copy the link and send it manually.",
      });
    }
    return NextResponse.json({ success: true, contract });
  } catch (error: unknown) {
    console.error("Send contract error:", error);
    return NextResponse.json({ error: "Failed to send the contract" }, { status: 500 });
  }
}
