import { cache } from "react";
import { redirect } from "next/navigation";
import {
  createSessionToken as _createSessionToken,
  verifySessionToken as _verifySessionToken,
  setSessionCookie as _setSessionCookie,
  clearSessionCookie as _clearSessionCookie,
  getSessionFromCookie,
  generateSecret,
  encodeSecret,
} from "whop-kit/auth";
import type { Session as BaseSession } from "whop-kit/auth";
import { nextCookieAdapter } from "./adapters/next";
import { prisma } from "@/db";

export interface Session extends BaseSession {}

// ---------------------------------------------------------------------------
// Secret management
// ---------------------------------------------------------------------------

let cachedSecret: Uint8Array | null = null;

async function getSecret(): Promise<Uint8Array> {
  if (cachedSecret) return cachedSecret;

  const envSecret = process.env.SESSION_SECRET;
  if (envSecret) {
    cachedSecret = encodeSecret(envSecret);
    return cachedSecret;
  }

  const existing = await prisma.systemConfig.findUnique({
    where: { key: "session_secret" },
  });
  if (existing) {
    cachedSecret = encodeSecret(existing.value);
    return cachedSecret;
  }

  const generated = generateSecret();
  try {
    await prisma.systemConfig.create({ data: { key: "session_secret", value: generated } });
  } catch {
    const raced = await prisma.systemConfig.findUnique({ where: { key: "session_secret" } });
    if (raced) { cachedSecret = encodeSecret(raced.value); return cachedSecret; }
  }

  cachedSecret = encodeSecret(generated);
  return cachedSecret;
}

// ---------------------------------------------------------------------------
// Session helpers
// ---------------------------------------------------------------------------

const isProduction = process.env.NODE_ENV === "production";

export async function createSessionToken(session: Session) {
  return _createSessionToken(session, await getSecret());
}

export async function setSessionCookie(session: Session) {
  return _setSessionCookie(session, await getSecret(), nextCookieAdapter(), isProduction);
}

export async function clearSessionCookie() {
  return _clearSessionCookie(nextCookieAdapter(), isProduction);
}

export const getSession = cache(async (): Promise<Session | null> => {
  return getSessionFromCookie(
    nextCookieAdapter(),
    await getSecret(),
    ["free"], // Add your plan keys here
    "free",
    async (userId) => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { plan: true, cancelAtPeriodEnd: true },
      });
      if (!user) return null;
      return { plan: user.plan, cancelAtPeriodEnd: user.cancelAtPeriodEnd };
    },
  );
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
