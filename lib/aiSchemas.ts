import { z } from "zod";
import { generateContentWithFallback } from "@/lib/ai";

const billingType = z.enum(["one-time", "monthly", "milestone"]).catch("one-time");
const price = z.coerce.number().int().nonnegative().max(100_000_000);
const text = (max = 5000) => z.string().trim().min(1).max(max);
const textList = (maxItems = 20) => z.array(text(500)).max(maxItems).default([]);

export const offerSchema = z.object({
  title: text(200),
  uniqueApproach: text(1000),
  packages: z
    .array(
      z.object({
        name: text(120),
        tagline: text(300),
        positioning: text(600),
        scope: textList(),
        deliverables: textList(),
        price,
        billingType,
        estimatedROI: z.string().trim().max(600).default(""),
      })
    )
    .min(1)
    .max(5),
});

export const proposalSchema = z.object({
  title: text(200),
  problemStatement: text(),
  proposedSolution: text(),
  deliverables: textList(),
  pricingTiers: z
    .array(
      z.object({
        name: text(120),
        price,
        billingType,
        description: z.string().trim().max(1000).default(""),
        features: textList(),
        recommended: z.boolean().default(false),
      })
    )
    .min(1)
    .max(5),
  roiStatement: z.string().trim().max(2000).default(""),
  nextSteps: z.string().trim().max(2000).default(""),
});

export const leadScoreSchema = z
  .object({
    qualificationScore: z.coerce.number().min(0).max(100).transform(Math.round),
    tier: z.enum(["high_priority", "nurture", "disqualify"]).optional(),
    summary: text(1000),
    budgetFitAnalysis: text(1000),
    intentSignals: z.array(text(300)).max(6).default([]),
    recommendedOfferAngle: text(1000),
  })
  // The tier always follows the score, whatever the model said.
  .transform((v) => ({
    ...v,
    tier: (v.qualificationScore >= 75 ? "high_priority" : v.qualificationScore >= 45 ? "nurture" : "disqualify") as
      | "high_priority"
      | "nurture"
      | "disqualify",
  }));

export const objectionCategories = [
  "price_budget",
  "timing_urgency",
  "trust_risk",
  "competitor_scope",
  "authority_decision",
] as const;

export const objectionResponseSchema = z.object({
  detectedRootCause: text(1000),
  category: z.enum(objectionCategories).catch("price_budget"),
  responses: z
    .array(
      z.object({
        approach: text(120),
        headline: text(200),
        script: text(3000),
        psychologicalMechanism: text(1000),
      })
    )
    .min(1)
    .max(5),
});

function parseJsonLoose(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    const start = cleaned.search(/[[{]/);
    return JSON.parse(start > 0 ? cleaned.slice(start) : cleaned);
  }
}

/**
 * Asks the model for JSON and validates it. Retries once with the validation
 * errors appended, then throws.
 */
/** Pre-call brief generated from a lead's application. */
export const preCallBriefSchema = z.object({
  snapshot: text(1500),
  likelyGoals: textList(8),
  positioning: text(1500),
  discoveryQuestions: z.array(text(400)).min(3).max(12),
  anticipatedObjections: z
    .array(z.object({ objection: text(300), response: text(800) }))
    .max(6)
    .default([]),
  redFlagsToProbe: textList(6),
});

/** Post-call analysis from the user's call notes or transcript. */
export const callSummarySchema = z.object({
  summary: text(2000),
  painPoints: textList(10),
  desiredOutcomes: textList(10),
  budgetDiscussed: z.string().trim().max(500).default(""),
  timeline: z.string().trim().max(500).default(""),
  decisionMakers: z.string().trim().max(500).default(""),
  buyingSignals: textList(10),
  redFlags: textList(10),
  dealProbability: z.coerce.number().min(0).max(100).transform(Math.round),
  probabilityRationale: text(800),
  recommendedNextStep: text(800),
});

/** Contract body generated from a signed proposal. */
export const contractSchema = z.object({
  title: text(200),
  sections: z
    .array(z.object({ heading: text(200), body: text(8000) }))
    .min(4)
    .max(20),
});

/** A short follow-up email. */
export const followUpEmailSchema = z.object({
  subject: text(150),
  body: text(2000),
});

export async function generateValidatedJson<S extends z.ZodTypeAny>(prompt: string, schema: S): Promise<z.output<S>> {
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const fullPrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nYour previous answer was invalid: ${lastError}\nReturn ONLY corrected JSON matching the structure.`;
    const raw = await generateContentWithFallback({ prompt: fullPrompt, jsonMode: true });
    try {
      const result = schema.safeParse(parseJsonLoose(raw));
      if (result.success) return result.data;
      lastError = result.error.issues
        .slice(0, 5)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (e) {
      lastError = e instanceof Error ? e.message : "Unparseable JSON";
    }
  }
  throw new Error(`AI returned an invalid response (${lastError}). Please try again.`);
}
