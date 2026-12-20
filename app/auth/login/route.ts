import { NextResponse, type NextRequest } from "next/server";
import {
  BOAT_AUTHORIZE_URL,
  BOAT_SCOPES,
  INSTABOX_AUTHORIZE_URL,
  INSTABOX_SCOPES,
  appUrl,
  configuredProviders,
  isConfigured,
  isProvider,
  oauthClient,
  redirectUri,
  type Provider,
} from "@/lib/config";
import { pkcePair, randomId } from "@/lib/crypto";
import { STATE_COOKIE, lastProvider, safeNext, sessionCookieOptions } from "@/lib/session";
import { savePendingAuth } from "@/lib/store";

export const dynamic = "force-dynamic";

const AUTHORIZE: Record<Provider, { url: string; scopes: string[] }> = {
  boat: { url: BOAT_AUTHORIZE_URL, scopes: BOAT_SCOPES },
  instabox: { url: INSTABOX_AUTHORIZE_URL, scopes: INSTABOX_SCOPES },
};

// /auth/login?provider=boat|instabox&next=/run?repo=...
// Without a provider: the one this browser used last, else boat.
export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const asked = req.nextUrl.searchParams.get("provider");
  const provider: Provider | undefined = isProvider(asked)
    ? asked
    : ((await lastProvider()) ?? configuredProviders()[0]);
  if (!provider || !isConfigured(provider)) {
    return NextResponse.redirect(new URL(`/setup?next=${encodeURIComponent(next)}`, appUrl()));
  }
  const state = randomId(24);
  const { verifier, challenge } = pkcePair();
  await savePendingAuth(state, { verifier, next, createdAt: Date.now(), provider });

  const { url: authorize, scopes } = AUTHORIZE[provider];
  const url = new URL(authorize);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", oauthClient(provider).id);
  url.searchParams.set("redirect_uri", redirectUri(provider));
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");

  const res = NextResponse.redirect(url.toString());
  // Binds the OAuth state to this browser (login CSRF protection).
  res.cookies.set(STATE_COOKIE, state, sessionCookieOptions(600));
  res.headers.set("cache-control", "no-store");
  return res;
}
