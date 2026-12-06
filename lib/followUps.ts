import dbConnect from "@/lib/db";
import User from "@/models/User";
import Proposal, { IProposal } from "@/models/Proposal";
import ObjectionLog, { IObjectionLog } from "@/models/ObjectionLog";
import { followUpEmailSchema, generateValidatedJson } from "@/lib/aiSchemas";
import { sendMail, emailLayout, escapeHtml, appUrl } from "@/lib/mailer";

const DAY = 24 * 60 * 60 * 1000;

/** Days to wait after the last contact before each follow-up: day 3, day 7 and day 14 after sending. */
export const FOLLOW_UP_GAPS_DAYS = [3, 4, 7];
export const OBJECTION_STALL_DAYS = 3;
const BATCH = 50;

export interface FollowUpRunResult {
  proposalsChecked: number;
  proposalFollowUpsSent: number;
  objectionDraftsSent: number;
  errors: number;
}

/** When the next follow-up is due, or null if the sequence is finished. Pure, for testing. */
export function nextFollowUpDue(p: {
  lastContactAt?: Date | null;
  createdAt: Date;
  followUps?: { step: number }[];
}): Date | null {
  const step = p.followUps?.length || 0;
  if (step >= FOLLOW_UP_GAPS_DAYS.length) return null;
  const base = new Date(p.lastContactAt || p.createdAt).getTime();
  return new Date(base + FOLLOW_UP_GAPS_DAYS[step] * DAY);
}

const textToHtml = (t: string) =>
  escapeHtml(t)
    .split(/\n{2,}/)
    .map((para) => `<p style="margin: 0 0 14px 0;">${para.replace(/\n/g, "<br>")}</p>`)
    .join("");

async function writeProposalFollowUp(proposal: IProposal, senderName: string, step: number) {
  const viewed = (proposal.analytics?.opensCount || 0) > 0;
  const tone = [
    "a friendly check-in that makes replying easy",
    "a short note that adds one useful idea or answers a likely question, then asks a simple yes/no question",
    "a polite close-the-loop message: ask whether to keep the proposal open or close the file for now",
  ][step];

  const prompt = `Write follow-up email #${step + 1} of 3 from ${senderName} to ${proposal.clientName} about a proposal they haven't signed yet.
Proposal: "${proposal.title}". Problem it solves: ${proposal.problemStatement.slice(0, 600)}
The client ${viewed ? `has opened the proposal ${proposal.analytics.opensCount} time(s)` : "has not opened the proposal yet"}.
Goal of this email: ${tone}.
Rules: under 110 words; plain text; warm and direct; no fake urgency, discounts or invented facts; don't include a link (a button is added below); sign off as ${senderName}.
Return ONLY JSON: { "subject": "...", "body": "..." }`;

  return generateValidatedJson(prompt, followUpEmailSchema);
}

async function runProposalFollowUps(ownerIds: string[], now: Date, result: FollowUpRunResult) {
  const candidates = await Proposal.find({
    userId: { $in: ownerIds },
    status: { $in: ["sent", "viewed"] },
    followUpsStopped: { $ne: true },
    "signature.signed": { $ne: true },
    [`followUps.${FOLLOW_UP_GAPS_DAYS.length - 1}`]: { $exists: false },
  })
    .sort({ lastContactAt: 1 })
    .limit(BATCH * 4);

  const owners = new Map(
    (await User.find({ _id: { $in: ownerIds } }).select("email name businessName")).map((u) => [String(u._id), u])
  );

  let sent = 0;
  for (const proposal of candidates) {
    if (sent >= BATCH) break;
    result.proposalsChecked++;
    const due = nextFollowUpDue(proposal);
    if (!due || due > now) continue;

    const owner = owners.get(String(proposal.userId));
    if (!owner) continue;
    const step = proposal.followUps?.length || 0;
    const previousContact = proposal.lastContactAt;

    // Claim this step so overlapping runs can't send it twice.
    const claim = await Proposal.updateOne(
      {
        _id: proposal._id,
        [`followUps.${step}`]: { $exists: false },
        lastContactAt: previousContact ?? { $exists: false },
      },
      { $set: { lastContactAt: now } }
    );
    if (claim.modifiedCount !== 1) continue;

    try {
      const senderName = owner.businessName || owner.name;
      const email = await writeProposalFollowUp(proposal, senderName, step);
      await sendMail({
        to: proposal.clientEmail,
        replyTo: owner.email,
        subject: email.subject,
        html: emailLayout({
          eyebrow: `Message from ${escapeHtml(senderName)}`,
          heading: escapeHtml(proposal.title),
          body: textToHtml(email.body),
          cta: { label: "View proposal", href: `${appUrl()}/proposal/${proposal.publicSlug}` },
          footnote: `Sent by ${escapeHtml(senderName)} via Closr. Reply to this email to reach them directly.`,
        }),
      });
      await Proposal.updateOne(
        { _id: proposal._id },
        { $push: { followUps: { step: step + 1, sentAt: now, subject: email.subject } } }
      );
      sent++;
      result.proposalFollowUpsSent++;
    } catch (e) {
      result.errors++;
      console.error(`[follow-ups] Proposal ${proposal._id} step ${step + 1} failed`, e);
      // Release the claim so the next run retries.
      await Proposal.updateOne(
        { _id: proposal._id, lastContactAt: now },
        previousContact ? { $set: { lastContactAt: previousContact } } : { $unset: { lastContactAt: 1 } }
      );
    }
  }
}

async function writeObjectionFollowUp(log: IObjectionLog) {
  const prompt = `A service provider got this objection from ${log.clientName || "a prospect"} ${OBJECTION_STALL_DAYS}+ days ago and the deal is still stalled.
Objection: "${log.objectionText.slice(0, 1000)}"
Context: ${log.dealContext?.slice(0, 800) || "-"}
${log.selectedScript ? `What they already replied: "${log.selectedScript.slice(0, 1000)}"` : ""}
Write the next follow-up message the provider can send to restart the conversation. Under 90 words, plain text, no pressure tactics or discounts, end with one easy question.
Return ONLY JSON: { "subject": "...", "body": "..." }`;
  return generateValidatedJson(prompt, followUpEmailSchema);
}

async function runObjectionFollowUps(ownerIds: string[], now: Date, result: FollowUpRunResult) {
  const stalled = await ObjectionLog.find({
    userId: { $in: ownerIds },
    outcome: { $in: ["pending", "still_stalled"] },
    followUpSentAt: { $exists: false },
    updatedAt: { $lte: new Date(now.getTime() - OBJECTION_STALL_DAYS * DAY) },
  })
    .sort({ updatedAt: 1 })
    .limit(BATCH);

  const byOwner = new Map<string, { log: IObjectionLog; subject: string; body: string }[]>();
  for (const log of stalled) {
    try {
      const draft = await writeObjectionFollowUp(log);
      const list = byOwner.get(String(log.userId)) || [];
      list.push({ log, ...draft });
      byOwner.set(String(log.userId), list);
    } catch (e) {
      result.errors++;
      console.error(`[follow-ups] Objection ${log._id} draft failed`, e);
    }
  }

  for (const [ownerId, items] of byOwner) {
    const owner = await User.findById(ownerId).select("email");
    if (!owner?.email) continue;
    const body = items
      .map(
        ({ log, subject, body }) => `
        <div style="margin: 0 0 18px 0; padding: 14px; border: 1px solid #48294e; border-radius: 10px;">
          <p style="margin: 0 0 6px 0; color: #ffffff;"><strong>${escapeHtml(log.clientName || "Prospect")}</strong>: &ldquo;${escapeHtml(
            log.objectionText.slice(0, 200)
          )}&rdquo;</p>
          <p style="margin: 0 0 6px 0; font-size: 12px;">Suggested subject: ${escapeHtml(subject)}</p>
          ${textToHtml(body)}
        </div>`
      )
      .join("");
    try {
      await sendMail({
        to: owner.email,
        subject: `${items.length} stalled objection${items.length > 1 ? "s" : ""}: follow-ups ready`,
        html: emailLayout({
          eyebrow: "Follow-up drafts",
          heading: "These deals have gone quiet",
          body: `<p style="margin: 0 0 16px 0;">Here's a follow-up you can send for each. Copy, tweak and send.</p>${body}`,
          cta: { label: "Open Objection Engine", href: `${appUrl()}/dashboard/objections` },
        }),
      });
      for (const { log, body } of items) {
        await ObjectionLog.updateOne({ _id: log._id }, { $set: { followUpSentAt: now, followUpDraft: body } });
      }
      result.objectionDraftsSent += items.length;
    } catch (e) {
      result.errors++;
      console.error(`[follow-ups] Objection digest to ${ownerId} failed`, e);
    }
  }
}

/** Runs one pass of all follow-up sequences. Safe to call repeatedly (e.g. hourly). */
export async function runFollowUps(now = new Date()): Promise<FollowUpRunResult> {
  await dbConnect();
  const result: FollowUpRunResult = { proposalsChecked: 0, proposalFollowUpsSent: 0, objectionDraftsSent: 0, errors: 0 };
  const ownerIds = (await User.find({ autoFollowUps: true }).select("_id").lean()).map((u) => String(u._id));
  if (ownerIds.length === 0) return result;

  await runProposalFollowUps(ownerIds, now, result);
  await runObjectionFollowUps(ownerIds, now, result);
  return result;
}
