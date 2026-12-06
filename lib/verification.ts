import crypto from "crypto";
import { sendVerificationEmail } from "@/lib/mailer";
import type { IUser } from "@/models/User";

export const MAX_VERIFICATION_ATTEMPTS = 5;
const CODE_TTL_MS = 15 * 60 * 1000;

/** Issues a fresh 6-digit code, resets the attempt counter, saves the user and emails the code. */
export async function issueVerificationCode(user: IUser) {
  const code = crypto.randomInt(100000, 1000000).toString();
  user.verificationCode = code;
  user.verificationCodeExpires = new Date(Date.now() + CODE_TTL_MS);
  user.verificationAttempts = 0;
  await user.save();
  await sendVerificationEmail(user.email, code);
}

export function normalizeEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}
