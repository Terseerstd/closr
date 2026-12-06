import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { generateValidatedJson, proposalSchema } from "@/lib/aiSchemas";
import { rateLimit } from "@/lib/rateLimit";
import { getProposalQuota, quotaExceededMessage } from "@/lib/billing";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limited = rateLimit(`ai:${session.userId}`, 30, 60 * 60 * 1000);
    if (limited) return limited;

    const quota = await getProposalQuota(session.userId);
    if (quota.remaining <= 0) {
      return NextResponse.json({ error: quotaExceededMessage(quota.plan), upgrade: true }, { status: 402 });
    }

    const { clientName, clientCompany, clientEmail, discoveryNotes, selectedOffer } = await req.json();

    if (!clientName || !discoveryNotes) {
      return NextResponse.json(
        { error: "Client name and discovery notes are required." },
        { status: 400 }
      );
    }

    const offerContext = selectedOffer
      ? `Selected Base Offer: ${selectedOffer.title}\nOffer Approach: ${selectedOffer.uniqueApproach}\nPackages Reference: ${JSON.stringify(selectedOffer.packages)}`
      : "No pre-built offer selected; construct custom pricing tiers based on discovery notes.";

    const prompt = `You are Closr's AI Proposal Agent — an expert sales copywriter that turns discovery call notes into ultra-compelling, high-converting client proposals.

    Client Information:
    - Client Name: ${clientName}
    - Client Company: ${clientCompany || "Not provided (individual or unnamed business)"}
    - Client Email: ${clientEmail || "Not provided"}

    Discovery Call Notes & Context:
    ${discoveryNotes}

    ${offerContext}

    Draft a complete, investor-grade sales proposal.

    Return ONLY a valid JSON object matching this exact TypeScript structure without markdown wrapping:
    {
      "title": "Proposal Title (e.g. Strategic Growth & Revenue Infrastructure Proposal)",
      "problemStatement": "Deep 2-3 paragraph summary articulating the client's current pain points, bottleneck, and cost of inaction based on discovery call notes.",
      "proposedSolution": "Detailed 2-3 paragraph breakdown of the customized solution strategy designed specifically for ${clientCompany}.",
      "deliverables": [
        "Deliverable item 1 with key outcome",
        "Deliverable item 2 with outcome",
        "Deliverable item 3 with outcome",
        "Deliverable item 4 with outcome"
      ],
      "pricingTiers": [
        {
          "name": "Standard Tier Name",
          "price": 3500,
          "billingType": "one-time",
          "description": "Short explanation of what's included in this tier",
          "features": ["Feature 1", "Feature 2", "Feature 3"],
          "recommended": false
        },
        {
          "name": "Growth Tier Name (Recommended)",
          "price": 6000,
          "billingType": "one-time",
          "description": "Comprehensive implementation package",
          "features": ["Everything in Standard", "Feature 4", "Feature 5"],
          "recommended": true
        }
      ],
      "roiStatement": "Quantified statement of ROI, expected timeline to impact, and strategic outcome for ${clientCompany}.",
      "nextSteps": "Clear 3-step timeline for signing, payment, and kickoff call."
    }

    Ensure prices are integer numbers. billingType MUST be one of: "one-time", "monthly", or "milestone".`;

    const data = await generateValidatedJson(prompt, proposalSchema);

    return NextResponse.json({ success: true, proposalData: data });
  } catch (error: unknown) {
    console.error("Proposal generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate AI proposal." },
      { status: 500 }
    );
  }
}
