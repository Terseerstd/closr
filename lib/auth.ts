import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";

export const SESSION_COOKIE = "token";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

export interface Session {
  userId: string;
  email: string;
  name: string;
}

/** Fails loudly instead of falling back to a guessable secret. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET is missing or too short (min 16 characters). Set it in .env.");
  }
  return secret;
}

export async function createSession(user: { _id: unknown; email: string; name: string }) {
  const token = jwt.sign(
    { userId: String(user._id), email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: SESSION_MAX_AGE }
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // lax so the session survives returning from external links (e.g. emails)
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** The signed-in user, or null. Use in API routes. */
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded !== "object" || !decoded.userId) return null;
    return {
      userId: String(decoded.userId),
      email: String(decoded.email || ""),
      name: String(decoded.name || "User"),
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("JWT_SECRET")) throw err;
    return null;
  }
}

/** The signed-in user for a dashboard page; redirects to /login otherwise. */
export async function requirePageSession() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const username = session.name || "User";
  const userInitials = username
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);

  return { session, username, userInitials };
}
