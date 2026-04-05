import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { exchangeCodeForTokens, getWhopUser } from "whop-kit/whop";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/db";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");

  if (!code || !state) {
    return NextResponse.redirect(new URL("/login?error=missing_params", request.url));
  }

  const cookieStore = await cookies();
  const pkceCookie = cookieStore.get("pkce")?.value;
  if (!pkceCookie) {
    return NextResponse.redirect(new URL("/login?error=missing_pkce", request.url));
  }

  const pkce = JSON.parse(pkceCookie);
  if (pkce.state !== state) {
    return NextResponse.redirect(new URL("/login?error=state_mismatch", request.url));
  }
  cookieStore.delete("pkce");

  const clientId = process.env.NEXT_PUBLIC_WHOP_APP_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=not_configured", request.url));
  }

  try {
    const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:3000";
    const redirectUri = `${proto}://${host}/api/auth/callback`;

    const tokens = await exchangeCodeForTokens(code, pkce.codeVerifier, redirectUri, clientId);
    const whopUser = await getWhopUser(tokens.access_token);

    const existingCount = await prisma.user.count();
    const user = await prisma.user.upsert({
      where: { whopUserId: whopUser.sub },
      update: {
        email: whopUser.email ?? null,
        name: whopUser.name ?? null,
        profileImageUrl: whopUser.picture ?? null,
      },
      create: {
        whopUserId: whopUser.sub,
        email: whopUser.email ?? null,
        name: whopUser.name ?? null,
        profileImageUrl: whopUser.picture ?? null,
        isAdmin: existingCount === 0,
      },
    });

    await setSessionCookie({
      userId: user.id,
      whopUserId: user.whopUserId,
      email: user.email,
      name: user.name,
      profileImageUrl: user.profileImageUrl,
      plan: user.plan,
      cancelAtPeriodEnd: user.cancelAtPeriodEnd,
      isAdmin: user.isAdmin,
    });

    const next = cookieStore.get("auth_next")?.value ?? "/dashboard";
    cookieStore.delete("auth_next");

    return NextResponse.redirect(new URL(next, request.url));
  } catch (err) {
    console.error("[Auth] Callback error:", err);
    return NextResponse.redirect(new URL("/login?error=auth_failed", request.url));
  }
}
