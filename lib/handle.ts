import crypto from "crypto";
import User from "@/models/User";

export const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export function slugifyHandle(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

/** Finds a free public handle based on the name, adding a short suffix if taken. */
export async function generateUniqueHandle(base: string): Promise<string> {
  const root = slugifyHandle(base) || "closr";
  const candidates = [root.length >= 3 ? root : `${root}-pro`];
  for (let i = 0; i < 5; i++) {
    candidates.push(`${root.slice(0, 32)}-${crypto.randomBytes(2).toString("hex")}`);
  }
  for (const candidate of candidates) {
    if (!(await User.exists({ handle: candidate }))) return candidate;
  }
  return `${root.slice(0, 24)}-${crypto.randomBytes(4).toString("hex")}`;
}

/** Returns the user's handle, creating one for accounts made before handles existed. */
export async function ensureHandle(userId: string): Promise<string | null> {
  const user = await User.findById(userId).select("handle name");
  if (!user) return null;
  if (user.handle) return user.handle;
  user.handle = await generateUniqueHandle(user.name);
  await user.save();
  return user.handle;
}
