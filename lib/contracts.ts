import crypto from "crypto";
import User from "@/models/User";
import type { IContract, ContractType } from "@/models/Contract";
import { sendMail, emailLayout, escapeHtml, appUrl } from "@/lib/mailer";

export const CONTRACT_TYPES: Record<ContractType, { label: string; guidance: string }> = {
  sow: {
    label: "Statement of Work",
    guidance:
      "A Statement of Work for a defined project: parties, background, scope of work, deliverables, out-of-scope items, timeline and milestones, client responsibilities, fees and payment schedule, change requests, acceptance of deliverables, IP ownership on payment, confidentiality, termination, limitation of liability, general terms.",
  },
  retainer: {
    label: "Retainer Agreement",
    guidance:
      "A monthly Retainer Agreement: parties, services included each month, monthly fee and billing date, what counts as out-of-retainer work, response times, minimum term and notice period, unused hours policy, client responsibilities, IP ownership, confidentiality, termination, limitation of liability, general terms.",
  },
  msa: {
    label: "Master Services Agreement",
    guidance:
      "A Master Services Agreement that governs this and future engagements, with the proposal attached as the first Statement of Work: parties, definitions, how SOWs are created, fees and invoicing, payment terms and late payment, client responsibilities, IP ownership and licences, confidentiality, warranties, limitation of liability, indemnities, term and termination, non-solicitation, dispute resolution, general terms.",
  },
};

/** SHA-256 of the exact contract text the client signs. */
export function hashContract(c: Pick<IContract, "title" | "sections" | "providerName" | "clientName" | "clientCompany">) {
  const canonical = JSON.stringify({
    title: c.title,
    providerName: c.providerName,
    clientName: c.clientName,
    clientCompany: c.clientCompany || "",
    sections: c.sections.map((s) => ({ heading: s.heading, body: s.body })),
  });
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

export interface PublicContract {
  publicSlug: string;
  type: ContractType;
  typeLabel: string;
  title: string;
  providerName: string;
  clientName: string;
  clientCompany?: string;
  sections: { heading: string; body: string }[];
  status: IContract["status"];
  sentAt?: string;
  providerSignature?: { signedByName: string; signedAt: string };
  clientSignature: { signed: boolean; signedAt?: string; signedByName?: string; signatureDataUrl?: string; contentHash?: string };
}

export function toPublicContract(c: IContract): PublicContract {
  const result = {
    publicSlug: c.publicSlug,
    type: c.type,
    typeLabel: CONTRACT_TYPES[c.type].label,
    title: c.title,
    providerName: c.providerName,
    clientName: c.clientName,
    clientCompany: c.clientCompany,
    sections: c.sections.map((s) => ({ heading: s.heading, body: s.body })),
    status: c.status,
    sentAt: c.sentAt,
    providerSignature: c.providerSignature?.signedByName ? c.providerSignature : undefined,
    clientSignature: c.clientSignature?.signed
      ? {
          signed: true,
          signedAt: c.clientSignature.signedAt,
          signedByName: c.clientSignature.signedByName,
          signatureDataUrl: c.clientSignature.signatureDataUrl,
          contentHash: c.clientSignature.contentHash,
        }
      : { signed: false },
  };
  return JSON.parse(JSON.stringify(result)) as PublicContract;
}

export async function sendContractToClient(contract: IContract, message?: string) {
  const owner = await User.findById(contract.userId).select("email name businessName");
  if (!owner) throw new Error("Contract owner not found");
  const sender = escapeHtml(contract.providerName);
  const firstName = escapeHtml(contract.clientName.trim().split(/\s+/)[0] || "there");
  const note = message?.trim()
    ? `<p style="margin: 0 0 16px 0; white-space: pre-wrap;">${escapeHtml(message.trim())}</p>`
    : `<p style="margin: 0 0 16px 0;">Thanks for accepting the proposal. Here is the agreement covering the work. Please review it and sign online.</p>`;

  await sendMail({
    to: contract.clientEmail,
    replyTo: owner.email,
    subject: `Agreement to sign: ${contract.title}`,
    html: emailLayout({
      eyebrow: `${CONTRACT_TYPES[contract.type].label} from ${sender}`,
      heading: `Hi ${firstName},`,
      body: `${note}<p style="margin: 0;"><strong>${escapeHtml(contract.title)}</strong></p>`,
      cta: { label: "Review & sign", href: `${appUrl()}/contract/${contract.publicSlug}` },
      footnote: `Sent by ${sender} via Closr. Reply to this email to reach them directly.`,
    }),
  });
}

export async function notifyOwnerOfContractSigned(contract: IContract) {
  const owner = await User.findById(contract.userId).select("email");
  if (!owner?.email) return;
  await sendMail({
    to: owner.email,
    subject: `${contract.clientName} signed ${contract.title}`,
    html: emailLayout({
      eyebrow: "Contract signed",
      heading: `${escapeHtml(contract.clientCompany || contract.clientName)} signed`,
      body: `<p style="margin: 0;"><strong>${escapeHtml(contract.title)}</strong> was signed by ${escapeHtml(
        contract.clientSignature?.signedByName || contract.clientName
      )}.</p>`,
      cta: { label: "Open contracts", href: `${appUrl()}/dashboard/contracts` },
    }),
  });
}

export const MAX_SIGNATURE_BYTES = 300 * 1024;
