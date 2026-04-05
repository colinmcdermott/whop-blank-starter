import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { buildAuthorizationUrl } from "whop-kit/whop";

export async function GET(request: NextRequest) {
  const clientId = process.env.NEXT_PUBLIC_WHOP_APP_ID;
  if (!clientId) {
    return NextResponse.json({ error: "NEXT_PUBLIC_WHOP_APP_ID not configured" }, { status: 500 });
  }

  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:3000";
  const redirectUri = `${proto}://${host}/api/auth/callback`;

  const { url, codeVerifier, state, nonce } = await buildAuthorizationUrl(redirectUri, clientId);

  const cookieStore = await cookies();
  cookieStore.set("pkce", JSON.stringify({ codeVerifier, state, nonce }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  const next = request.nextUrl.searchParams.get("next") ?? "/dashboard";
  cookieStore.set("auth_next", next, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  return NextResponse.redirect(url);
}
