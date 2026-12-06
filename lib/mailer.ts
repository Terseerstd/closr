import nodemailer from "nodemailer";

/**
 * Email transport. Uses Resend (https://resend.com) when RESEND_API_KEY is set,
 * otherwise falls back to Gmail SMTP with EMAIL_USER / EMAIL_PASS.
 * Set EMAIL_FROM (e.g. "Closr <hello@yourdomain.com>") once a domain is verified in Resend.
 */
const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;
const resendKey = process.env.RESEND_API_KEY;
const fromAddress = process.env.EMAIL_FROM || `"Closr. AI" <${emailUser}>`;

let smtpTransport: nodemailer.Transporter | null = null;
function getSmtpTransport() {
  if (!emailUser || !emailPass) {
    throw new Error("No email provider configured: set RESEND_API_KEY, or EMAIL_USER and EMAIL_PASS.");
  }
  smtpTransport ??= nodemailer.createTransport({ service: "gmail", auth: { user: emailUser, pass: emailPass } });
  return smtpTransport;
}

export async function sendMail(opts: { to: string; subject: string; html: string; replyTo?: string }) {
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromAddress,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend error ${res.status}: ${await res.text()}`);
    }
    return;
  }

  await getSmtpTransport().sendMail({ from: fromAddress, ...opts });
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Shared branded layout. `body` is trusted HTML: escape any user input before passing it in. */
export function emailLayout({
  eyebrow,
  heading,
  body,
  cta,
  footnote,
}: {
  eyebrow: string;
  heading: string;
  body: string;
  cta?: { label: string; href: string };
  footnote?: string;
}) {
  const button = cta
    ? `<p style="margin: 24px 0 0 0;"><a href="${cta.href}" style="display: inline-block; background-color: #ff066d; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 10px;">${cta.label}</a></p>`
    : "";
  return `
    <div style="background-color: #1d0225; padding: 40px 20px; font-family: Arial, sans-serif; color: #fcd6ff; max-width: 560px; margin: 0 auto; border-radius: 16px; border: 1px solid #48294e;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0 0 5px 0; letter-spacing: -0.02em;">Closr<span style="color: #ff066d;">.</span></h1>
        <p style="color: #e6bcc2; font-size: 10px; text-transform: uppercase; letter-spacing: 2px; margin: 0; font-weight: 600;">AI Revenue Intelligence Platform</p>
      </div>
      <div style="background-color: #2c0f33; padding: 30px; border-radius: 12px; border: 1px solid rgba(255, 6, 109, 0.15); margin-bottom: 25px;">
        <p style="color: #ff066d; font-size: 12px; font-weight: 700; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1.5px;">${eyebrow}</p>
        <h2 style="color: #ffffff; font-size: 22px; margin: 0 0 14px 0; font-weight: 700;">${heading}</h2>
        <div style="color: #e6bcc2; font-size: 14px; line-height: 1.6;">${body}</div>
        ${button}
      </div>
      ${footnote ? `<p style="color: #e6bcc2; font-size: 11px; line-height: 1.5; max-width: 380px; margin: 0 auto 20px auto; text-align: center;">${footnote}</p>` : ""}
      <div style="height: 1px; background-color: #3c1e43; margin-bottom: 20px;"></div>
      <p style="color: #e6bcc2; opacity: 0.4; font-size: 10px; margin: 0; text-align: center;">&copy; ${new Date().getFullYear()} Closr. Inc. All rights reserved.</p>
    </div>`;
}

export async function sendVerificationEmail(email: string, code: string) {
  await sendMail({
    to: email,
    subject: "Verify Your Closr. Account - Activation Code",
    html: emailLayout({
      eyebrow: "Account verification",
      heading: "Your activation code",
      body: `<p style="margin: 0 0 20px 0;">Enter this 6-digit code to activate your account. It expires in 15 minutes.</p>
        <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #ff066d; padding: 12px 20px; border-radius: 8px; display: inline-block; background-color: #1d0225; border: 1px solid rgba(255, 6, 109, 0.3); font-family: monospace;">${escapeHtml(code)}</div>`,
      footnote: "If you did not sign up for a Closr. account, you can safely ignore this email.",
    }),
  });
}

export async function sendWaitlistConfirmationEmail(email: string, name: string) {
  const firstName = escapeHtml(name.trim().split(/\s+/)[0] || "there");
  await sendMail({
    to: email,
    subject: "You're on the Closr. waitlist",
    html: emailLayout({
      eyebrow: "Waitlist confirmed",
      heading: `You're on the list, ${firstName}.`,
      body: `<p style="margin: 0 0 18px 0;">Thanks for joining the Closr. waitlist. We'll reach out when the next beta invites open and share early access details with this email address.</p>
        <p style="margin: 0;">We're building Closr. to help teams package offers, move follow-ups forward, and close cleaner deals with less manual drag.</p>`,
      footnote: "If you did not join the Closr. waitlist, you can safely ignore this email.",
    }),
  });
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  await sendMail({
    to: email,
    subject: "Reset your Closr. password",
    html: emailLayout({
      eyebrow: "Password reset",
      heading: "Choose a new password",
      body: `<p style="margin: 0;">Someone (hopefully you) asked to reset the password for this account. The link below works for 30 minutes.</p>`,
      cta: { label: "Reset password", href: resetUrl },
      footnote: "If you didn't ask for this, ignore this email: your password stays the same.",
    }),
  });
}
