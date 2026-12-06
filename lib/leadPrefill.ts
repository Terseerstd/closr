import type { ILead } from "@/models/Lead";

type CallSummary = {
  summary?: string;
  painPoints?: string[];
  desiredOutcomes?: string[];
  budgetDiscussed?: string;
  timeline?: string;
  decisionMakers?: string;
  recommendedNextStep?: string;
};

const list = (items?: string[]) => (items && items.length ? items.map((i) => `- ${i}`).join("\n") : "");

/** Builds the proposal generator's discovery notes from everything known about a lead. */
export function leadToProposalPrefill(lead: ILead) {
  const call = (lead.callSummary || null) as CallSummary | null;
  const sections = [
    `Prospect: ${lead.name}${lead.company ? ` (${lead.company})` : ""}${lead.website ? `, ${lead.website}` : ""}`,
    `Stated budget: ${lead.budgetRange}. Timeline: ${lead.timeline}.`,
    `What they asked for:\n${lead.projectDescription}`,
    lead.summary ? `Qualification summary: ${lead.summary}` : "",
    lead.recommendedOfferAngle ? `Recommended angle: ${lead.recommendedOfferAngle}` : "",
  ];
  if (call) {
    sections.push(
      [
        "Discovery call:",
        call.summary || "",
        call.painPoints?.length ? `Pain points:\n${list(call.painPoints)}` : "",
        call.desiredOutcomes?.length ? `Desired outcomes:\n${list(call.desiredOutcomes)}` : "",
        call.budgetDiscussed ? `Budget discussed: ${call.budgetDiscussed}` : "",
        call.timeline ? `Timeline discussed: ${call.timeline}` : "",
        call.decisionMakers ? `Decision makers: ${call.decisionMakers}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  } else if (lead.callNotes) {
    sections.push(`Call notes:\n${lead.callNotes.slice(0, 6000)}`);
  }

  return {
    leadId: String(lead._id),
    clientName: lead.name,
    clientCompany: lead.company || "",
    clientEmail: lead.email,
    discoveryNotes: sections.filter(Boolean).join("\n\n"),
  };
}
