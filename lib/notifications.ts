import User from "@/models/User";
import type { IProposal } from "@/models/Proposal";
import { sendMail, emailLayout, escapeHtml, appUrl } from "@/lib/mailer";

type ProposalEvent = "viewed" | "signed" | "paid";

function formatAmount(amount?: number, currency?: string) {
  if (amount == null) return "";
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || process.env.PAYSTACK_CURRENCY || "NGN",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return amount.toLocaleString();
  }
}

/** Emails the proposal owner when a client views, signs or pays. Never throws to the caller's flow. */
export async function notifyOwnerOfProposalEvent(proposal: IProposal, event: ProposalEvent) {
  const owner = await User.findById(proposal.userId).select("email name");
  if (!owner?.email) return;

  const client = escapeHtml(proposal.clientCompany || proposal.clientName);
  const title = escapeHtml(proposal.title);
  const link = `${appUrl()}/dashboard/proposals`;

  const copy: Record<ProposalEvent, { subject: string; eyebrow: string; heading: string; body: string }> = {
    viewed: {
      subject: `${proposal.clientName} opened your proposal`,
      eyebrow: "Proposal opened",
      heading: `${client} is reading your proposal`,
      body: `<p style="margin: 0;"><strong>${title}</strong> was just opened for the first time. A quick follow-up in the next hour converts best.</p>`,
    },
    signed: {
      subject: `${proposal.clientName} signed your proposal`,
      eyebrow: "Proposal signed",
      heading: `${client} signed`,
      body: `<p style="margin: 0;"><strong>${title}</strong> was signed by ${escapeHtml(
        proposal.signature?.signedByName || proposal.clientName
      )} for the <strong>${escapeHtml(proposal.selectedTierName || "")}</strong> package. Payment is the next step.</p>`,
    },
    paid: {
      subject: `Payment received from ${proposal.clientName}`,
      eyebrow: "Payment received",
      heading: `${formatAmount(proposal.payment?.amount, proposal.payment?.currency)} from ${client}`,
      body: `<p style="margin: 0;"><strong>${title}</strong> is paid in full. Time to schedule the kickoff.</p>`,
    },
  };

  const c = copy[event];
  await sendMail({
    to: owner.email,
    subject: c.subject,
    html: emailLayout({ eyebrow: c.eyebrow, heading: c.heading, body: c.body, cta: { label: "Open Closr", href: link } }),
  });
}

/** Sends the public proposal link to the client. Replies go to the proposal owner. */
export async function sendProposalToClient(proposal: IProposal, message?: string) {
  const owner = await User.findById(proposal.userId).select("email name businessName");
  if (!owner) throw new Error("Proposal owner not found");

  const sender = escapeHtml(owner.businessName || owner.name);
  const firstName = escapeHtml(proposal.clientName.trim().split(/\s+/)[0] || "there");
  const note = message?.trim()
    ? `<p style="margin: 0 0 16px 0; white-space: pre-wrap;">${escapeHtml(message.trim())}</p>`
    : `<p style="margin: 0 0 16px 0;">As promised, here is the proposal we discussed. You can review the scope, pick the package that fits, and sign online.</p>`;

  await sendMail({
    to: proposal.clientEmail,
    replyTo: owner.email,
    subject: `Proposal: ${proposal.title}`,
    html: emailLayout({
      eyebrow: `Proposal from ${sender}`,
      heading: `Hi ${firstName},`,
      body: `${note}<p style="margin: 0;"><strong>${escapeHtml(proposal.title)}</strong></p>`,
      cta: { label: "View proposal", href: `${appUrl()}/proposal/${proposal.publicSlug}` },
      footnote: `Sent by ${sender} via Closr. Reply to this email to reach them directly.`,
    }),
  });
}

interface LeadForEmail {
  _id: unknown;
  name: string;
  email: string;
  company?: string;
  budgetRange: string;
  qualificationScore: number;
  tier: "high_priority" | "nurture" | "disqualify";
  summary?: string;
  recommendedOfferAngle?: string;
}

/** Tells the owner a new application arrived, with the AI assessment. */
export async function notifyOwnerOfNewLead(ownerId: string, lead: LeadForEmail) {
  const owner = await User.findById(ownerId).select("email");
  if (!owner?.email) return;

  const tierLabel = { high_priority: "High priority", nurture: "Nurture", disqualify: "Low fit" }[lead.tier];
  await sendMail({
    to: owner.email,
    replyTo: lead.email,
    subject: `New lead: ${lead.name}${lead.company ? ` (${lead.company})` : ""} · ${tierLabel} ${lead.qualificationScore}/100`,
    html: emailLayout({
      eyebrow: `New application · ${tierLabel}`,
      heading: `${escapeHtml(lead.name)} scored ${lead.qualificationScore}/100`,
      body: `<p style="margin: 0 0 12px 0;">${escapeHtml(lead.summary || "")}</p>
        <p style="margin: 0 0 12px 0;"><strong>Budget:</strong> ${escapeHtml(lead.budgetRange)}</p>
        <p style="margin: 0;"><strong>Suggested angle:</strong> ${escapeHtml(lead.recommendedOfferAngle || "")}</p>`,
      cta: { label: "Review lead", href: `${appUrl()}/dashboard/leads` },
      footnote: "Reply to this email to answer the applicant directly.",
    }),
  });
}

/** Confirms receipt to the applicant. High-priority leads get the owner's booking link when one is set. */
export async function sendLeadAutoReply(ownerId: string, lead: LeadForEmail) {
  const owner = await User.findById(ownerId).select("email name businessName calendarUrl");
  if (!owner) return;

  const sender = escapeHtml(owner.businessName || owner.name);
  const firstName = escapeHtml(lead.name.trim().split(/\s+/)[0] || "there");
  const calendarUrl = owner.calendarUrl && /^https:\/\//.test(owner.calendarUrl) ? owner.calendarUrl : null;
  const offerCall = lead.tier === "high_priority" && calendarUrl;

  const body =
    lead.tier === "disqualify"
      ? `<p style="margin: 0;">Thanks for reaching out and sharing the details of your project. We've received your application and will review it carefully. If it looks like a fit, we'll be in touch by email.</p>`
      : offerCall
        ? `<p style="margin: 0;">Thanks for the detailed application. Your project looks like a strong fit, so let's talk: pick a time that works for you below.</p>`
        : `<p style="margin: 0;">Thanks for the detailed application. We've received it and will get back to you within one business day with next steps.</p>`;

  await sendMail({
    to: lead.email,
    replyTo: owner.email,
    subject: `We received your application · ${owner.businessName || owner.name}`,
    html: emailLayout({
      eyebrow: `From ${sender}`,
      heading: `Hi ${firstName},`,
      body,
      cta: offerCall ? { label: "Book a call", href: calendarUrl! } : undefined,
      footnote: `Reply to this email to reach ${sender} directly.`,
    }),
  });
}
