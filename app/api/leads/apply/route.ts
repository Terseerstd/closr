import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Lead from "@/models/Lead";
import User from "@/models/User";
import { generateContentWithFallback } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { targetUserId, name, email, company, website, budgetRange, timeline, projectDescription } = body;

    if (!name || !email || !budgetRange || !projectDescription) {
      return NextResponse.json(
        { error: "Name, email, budget range, and project description are required." },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find recipient user
    let recipientUserId = targetUserId;
    if (!recipientUserId) {
      const firstUser = await User.findOne();
      if (!firstUser) {
        return NextResponse.json({ error: "No active service account found to receive applications." }, { status: 400 });
      }
      recipientUserId = firstUser._id;
    }

    // AI Lead Intelligence Analysis
    let score = 65;
    let tier: "high_priority" | "nurture" | "disqualify" = "nurture";
    let summary = "Prospective client seeking service engagement.";
    let budgetFitAnalysis = "Standard budget scope.";
    let intentSignals = ["Direct application submitted"];
    let recommendedOfferAngle = "Conduct discovery call to scope exact requirements.";

    try {
      const prompt = `You are Closr's Lead Intelligence Agent.
Evaluate this inbound client application for a high-end service provider:

Applicant Information:
- Name: ${name}
- Email: ${email}
- Company: ${company || "Not provided"}
- Website: ${website || "Not provided"}
- Self-Reported Budget: ${budgetRange}
- Desired Timeline: ${timeline || "Flexible"}
- Project Description / Pain Point:
${projectDescription}

Evaluate the lead on:
1. Budget & Buying Authority (Are they realistic about paying premium service rates?)
2. Pain Point Urgency & Fit (Is the problem clear, acute, and solvable?)
3. Intent Signals (Are they specific vs tire-kicking?)

Assign:
- qualificationScore: integer from 0 to 100
- tier: "high_priority" (score >= 75), "nurture" (score 45-74), or "disqualify" (score < 45)
- summary: 1-2 sentence executive assessment
- budgetFitAnalysis: 1 sentence assessment of their financial commitment
- intentSignals: list of 2-4 strong or weak intent indicators
- recommendedOfferAngle: 1 sentence guidance on what package tier or positioning to lead with

Return ONLY a valid JSON object matching this structure without markdown fences:
{
  "qualificationScore": 82,
  "tier": "high_priority",
  "summary": "...",
  "budgetFitAnalysis": "...",
  "intentSignals": ["...", "..."],
  "recommendedOfferAngle": "..."
}`;

      const responseText = await generateContentWithFallback({ prompt, jsonMode: true });
      const parsed = JSON.parse(responseText || "{}");
      if (typeof parsed.qualificationScore === "number") score = parsed.qualificationScore;
      if (parsed.tier) tier = parsed.tier;
      if (parsed.summary) summary = parsed.summary;
      if (parsed.budgetFitAnalysis) budgetFitAnalysis = parsed.budgetFitAnalysis;
      if (Array.isArray(parsed.intentSignals)) intentSignals = parsed.intentSignals;
      if (parsed.recommendedOfferAngle) recommendedOfferAngle = parsed.recommendedOfferAngle;
    } catch (aiErr) {
      console.error("AI Lead scoring failed, falling back to default evaluation", aiErr);
    }

    const lead = await Lead.create({
      userId: recipientUserId,
      name,
      email,
      company,
      website,
      budgetRange,
      timeline: timeline || "Immediate",
      projectDescription,
      qualificationScore: score,
      tier,
      summary,
      budgetFitAnalysis,
      intentSignals,
      recommendedOfferAngle,
      status: "new",
    });

    return NextResponse.json({
      success: true,
      message: "Application submitted and qualified successfully!",
      leadId: lead._id,
    }, { status: 201 });
  } catch (error: any) {
    console.error("Lead application submission error:", error);
    return NextResponse.json({ error: error.message || "Failed to submit application" }, { status: 500 });
  }
}
