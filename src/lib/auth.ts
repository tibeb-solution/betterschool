import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

export type Role = "admin" | "teacher" | "student" | "parent";

export interface Session {
  userId: number;
  name: string;
  email: string;
  role: Role;
  studentId: number | null;
}

const authSecret = process.env.AUTH_SECRET;
if (!authSecret || authSecret.length < 32) {
  throw new Error("AUTH_SECRET must be set to a random value of at least 32 characters.");
}
const secret = new TextEncoder().encode(authSecret);

export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);
  (await cookies()).set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as Session;
  } catch {
    return null;
  }
});

/** Redirects to /login if signed out, or to /dashboard if the role is not allowed. */
export async function requireUser(roles?: Role[]): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (roles && !roles.includes(s.role)) redirect("/dashboard");
  return s;
}

export async function destroySession() {
  (await cookies()).delete("session");
}

export const isStaff = (r: Role) => r === "admin" || r === "teacher";
