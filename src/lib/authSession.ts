import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "klikkost_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type AppRole = "ADMIN" | "OWNER" | "STUDENT";

export type SessionPayload = {
  userId: string;
  role: AppRole;
};

function getAuthKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error("AUTH_SECRET harus diatur dan memiliki minimal 32 byte.");
  }
  return new TextEncoder().encode(secret);
}

export function assertAuthConfigured() {
  getAuthKey();
}

export async function createSessionToken({
  userId,
  role,
}: SessionPayload) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthKey());
}

function isAppRole(value: unknown): value is AppRole {
  return value === "ADMIN" || value === "OWNER" || value === "STUDENT";
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  const key = getAuthKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || !isAppRole(payload.role)) {
      return null;
    }
    return { userId: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_MAX_AGE,
    path: "/",
  };
}
