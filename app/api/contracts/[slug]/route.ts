import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Contract from "@/models/Contract";
import { hashContract, notifyOwnerOfContractSigned, toPublicContract, MAX_SIGNATURE_BYTES } from "@/lib/contracts";
import { getClientIp, rateLimit, FIFTEEN_MINUTES } from "@/lib/rateLimit";

// POST client signs the contract. `contentHash` must match the version they read.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const ip = getClientIp(req);
    const limited = rateLimit(`contract-sign:${ip}:${slug}`, 10, FIFTEEN_MINUTES);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const signedByName = typeof body.signedByName === "string" ? body.signedByName.trim() : "";
    const signatureDataUrl = typeof body.signatureDataUrl === "string" ? body.signatureDataUrl : "";
    if (!signedByName || signedByName.length > 120) {
      return NextResponse.json({ error: "Please enter your full legal name" }, { status: 400 });
    }
    if (!signatureDataUrl.startsWith("data:image/png;base64,") || signatureDataUrl.length > MAX_SIGNATURE_BYTES) {
      return NextResponse.json({ error: "Please draw your signature in the signature pad" }, { status: 400 });
    }
    if (body.agree !== true) {
      return NextResponse.json({ error: "Please confirm you agree to the terms" }, { status: 400 });
    }

    await dbConnect();
    const contract = await Contract.findOne({ publicSlug: slug });
    if (!contract || contract.status === "draft") {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }
    if (contract.clientSignature?.signed) {
      return NextResponse.json({ error: "This contract has already been signed" }, { status: 409 });
    }

    const contentHash = hashContract(contract);
    if (body.contentHash !== contentHash) {
      return NextResponse.json(
        { error: "This contract was updated while you were reading it. Please reload and review the latest version." },
        { status: 409 }
      );
    }

    const updated = await Contract.findOneAndUpdate(
      { _id: contract._id, "clientSignature.signed": { $ne: true }, updatedAt: contract.updatedAt },
      {
        $set: {
          status: "signed",
          clientSignature: {
            signed: true,
            signedAt: new Date(),
            signedByName,
            signatureDataUrl,
            ipAddress: ip,
            userAgent: (req.headers.get("user-agent") || "").slice(0, 300),
            contentHash,
          },
        },
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: "This contract changed or was already signed. Please reload." }, { status: 409 });
    }

    notifyOwnerOfContractSigned(updated).catch((e) => console.error("Contract signed notification failed", e));
    return NextResponse.json({ success: true, contract: toPublicContract(updated) });
  } catch (error: unknown) {
    console.error("Sign contract error:", error);
    return NextResponse.json({ error: "Failed to sign the contract" }, { status: 500 });
  }
}
