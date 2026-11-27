import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { generateContentWithFallback } from "@/lib/ai";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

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

    const { objectionText, clientName, dealContext, category } = await req.json();

    if (!objectionText || !objectionText.trim()) {
      return NextResponse.json({ error: "Objection text is required" }, { status: 400 });
    }

    const prompt = `You are Closr's elite AI Sales Coach & Objection Handling Engine for high-ticket service professionals (consultants, agencies, freelancers, coaches).
    
    A prospect just delivered this objection:
    "${objectionText}"

    Additional Deal Context:
    - Client / Prospect: ${clientName || "Prospective Client"}
    - Category / Type: ${category || "General / Price / Timing / Trust"}
    - Background Notes: ${dealContext || "No additional context provided"}

    Service sales objections are rarely about what the client literally says — they are about risk asymmetry, uncertainty, or fear of making a mistake.
    Analyze the underlying psychological hesitation and craft 3 distinct, ready-to-use, battle-tested response strategies:
    
    1. Direct Reframe: A bold, respectful reframing that shifts focus from cost/friction to the cost of inaction or outcome value.
    2. Tactical Diagnostic (Chris Voss / SPIN): Labeling the emotion or asking a calibrated question to uncover the real underlying blocker.
    3. Low-Risk De-escalation: Softening the commitment or providing an asymmetric guarantee/pilot structure without discounting.

    Return ONLY a valid JSON object matching this exact structure without markdown backticks:
    {
      "detectedRootCause": "1-2 sentences diagnosing why the client is actually hesitating",
      "category": "price_budget",
      "responses": [
        {
          "approach": "Direct Reframe",
          "headline": "Punchy 3-5 word summary of the angle",
          "script": "The exact verbatim script/email to send to the client (2-4 sentences, high impact, empathetic yet firm)",
          "psychologicalMechanism": "Why this specific response works psychologically"
        },
        {
          "approach": "Tactical Diagnostic",
          "headline": "Calibrated discovery inquiry",
          "script": "The exact verbatim script to uncover the true objection",
          "psychologicalMechanism": "Why this specific response works psychologically"
        },
        {
          "approach": "Risk Reversal / Pilot",
          "headline": "De-risk without lowering fee",
          "script": "The exact verbatim script to move forward safely",
          "psychologicalMechanism": "Why this specific response works psychologically"
        }
      ]
    }`;

    const responseText = await generateContentWithFallback({ prompt, jsonMode: true });
    const parsed = JSON.parse(responseText || "{}");
    return NextResponse.json({ success: true, ...parsed });
  } catch (error: any) {
    console.error("Objection generation error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate objection responses" }, { status: 500 });
  }
}
