import { NextResponse } from "next/server";
import Contract from "@/models/Contract";
import User from "@/models/User";
import { loadOwnedProposal } from "@/lib/ownerProposal";
import { contractSchema, generateValidatedJson } from "@/lib/aiSchemas";
import { CONTRACT_TYPES } from "@/lib/contracts";
import { getPayableTier } from "@/lib/proposalPayments";
import { makePublicSlug } from "@/lib/publicProposal";
import { formatMoney } from "@/lib/money";
import { rateLimit } from "@/lib/rateLimit";
import type { ContractType } from "@/models/Contract";

// POST draft a contract (SOW, retainer or MSA) from a signed proposal
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const loaded = await loadOwnedProposal((await params).id);
    if ("response" in loaded) return loaded.response;
    const { proposal, session } = loaded;

    const { type } = await req.json().catch(() => ({}));
    if (!Object.keys(CONTRACT_TYPES).includes(type)) {
      return NextResponse.json({ error: "Choose a contract type: sow, retainer or msa." }, { status: 400 });
    }
    if (!proposal.signature?.signed) {
      return NextResponse.json({ error: "The client needs to sign the proposal first." }, { status: 400 });
    }

    const limited = rateLimit(`ai:${session.userId}`, 30, 60 * 60 * 1000);
    if (limited) return limited;

    const owner = await User.findById(session.userId).select("name businessName");
    const providerName = owner?.businessName || owner?.name || session.name;
    const tier = getPayableTier(proposal);
    const kind = CONTRACT_TYPES[type as ContractType];

    const prompt = `You draft clear, balanced service agreements in plain English for independent service providers.
Draft a ${kind.label}. Include these parts: ${kind.guidance}

Facts (use exactly; don't invent other facts):
- Service provider: ${providerName}
- Client: ${proposal.clientName}${proposal.clientCompany ? `, ${proposal.clientCompany}` : ""}
- Project: ${proposal.title}
- Problem: ${proposal.problemStatement}
- Solution: ${proposal.proposedSolution}
- Deliverables: ${(proposal.deliverables || []).join("; ") || "as described in the proposal"}
- Package accepted: ${tier ? `${tier.name}, ${formatMoney(tier.price, proposal.payment?.currency)} (${tier.billingType})` : "see proposal"}
- Package includes: ${tier?.features?.join("; ") || "-"}
- Proposal accepted on: ${proposal.signature.signedAt ? new Date(proposal.signature.signedAt).toDateString() : "-"}
- Next steps from the proposal: ${proposal.nextSteps || "-"}

Rules:
- Where a fact is unknown (governing law, start date, addresses, notice periods), write a bracketed placeholder like [Governing law] for the provider to fill in.
- Don't include signature blocks; signing happens on the page.
- Each section body is plain text; use short numbered clauses (1.1, 1.2) separated by newlines.

Return ONLY JSON: { "title": "agreement title", "sections": [{ "heading": "1. Parties", "body": "..." }] }`;

    const draft = await generateValidatedJson(prompt, contractSchema);
    const contract = await Contract.create({
      userId: session.userId,
      proposalId: proposal._id,
      type,
      publicSlug: makePublicSlug(proposal.clientCompany, proposal.clientName),
      title: draft.title,
      providerName,
      clientName: proposal.clientName,
      clientEmail: proposal.clientEmail,
      clientCompany: proposal.clientCompany,
      sections: draft.sections,
      status: "draft",
      clientSignature: { signed: false },
    });

    return NextResponse.json({ success: true, contract }, { status: 201 });
  } catch (error: unknown) {
    console.error("Contract generation error:", error);
    return NextResponse.json({ error: "Could not draft the contract. Please try again." }, { status: 500 });
  }
}
