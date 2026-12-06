import { z } from "zod";
import { NextResponse } from "next/server";

const billingType = z.enum(["one-time", "monthly", "milestone"]);
const line = z.string().trim().min(1).max(500);

export const pricingTierInput = z.object({
  name: z.string().trim().min(1, "Every tier needs a name").max(120),
  price: z.coerce.number().int("Prices must be whole numbers").min(0).max(100_000_000),
  billingType: billingType.default("one-time"),
  description: z.string().trim().max(1000).default(""),
  features: z.array(line).max(20).default([]),
  recommended: z.boolean().default(false),
});

export const proposalContentInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  clientName: z.string().trim().min(1, "Client name is required").max(120),
  clientEmail: z.string().trim().toLowerCase().email("A valid client email is required").max(200),
  clientCompany: z.string().trim().max(200).default(""),
  problemStatement: z.string().trim().min(1, "Problem statement is required").max(10000),
  proposedSolution: z.string().trim().min(1, "Proposed solution is required").max(10000),
  deliverables: z.array(line).max(30).default([]),
  pricingTiers: z
    .array(pricingTierInput)
    .min(1, "Add at least one pricing tier")
    .max(5)
    .refine((tiers) => new Set(tiers.map((t) => t.name)).size === tiers.length, "Tier names must be unique"),
  roiStatement: z.string().trim().max(3000).default(""),
  nextSteps: z.string().trim().max(3000).default(""),
});

export const offerPackageInput = z.object({
  name: z.string().trim().min(1).max(120),
  tagline: z.string().trim().min(1).max(300),
  positioning: z.string().trim().min(1).max(600),
  scope: z.array(line).max(20).default([]),
  deliverables: z.array(line).max(20).default([]),
  price: z.coerce.number().int().min(0).max(100_000_000),
  billingType: billingType.default("one-time"),
  estimatedROI: z.string().trim().max(600).default(""),
});

export const offerInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  category: z.string().trim().min(1, "Category is required").max(120),
  targetAudience: z.string().trim().min(1, "Target audience is required").max(500),
  coreProblem: z.string().trim().min(1, "Core problem is required").max(2000),
  uniqueApproach: z.string().trim().max(1000).default(""),
  packages: z.array(offerPackageInput).min(1, "Add at least one package").max(5),
});

export const objectIdParam = z.string().regex(/^[0-9a-fA-F]{24}$/);

/** 400 response with the first validation message. */
export function validationError(error: z.ZodError) {
  const issue = error.issues[0];
  const where = issue?.path.length ? ` (${issue.path.join(".")})` : "";
  return NextResponse.json({ error: `${issue?.message || "Invalid input"}${where}` }, { status: 400 });
}
