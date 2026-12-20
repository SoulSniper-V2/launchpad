import { NextResponse, type NextRequest } from "next/server";
import * as boatApi from "./boat";
import { INSTABOX_ISSUER, appUrl, type Provider } from "./config";
import { randomId, safeEqual } from "./crypto";
import * as instaboxApi from "./instabox";
import { exchangeCode, providerOf, revoke, sessionFromTokens, type Identity } from "./oauth";
import { PROVIDER_COOKIE, SESSION_COOKIE, STATE_COOKIE, sessionCookieOptions } from "./session";
import { deleteSession, getSession, saveSession, takePendingAuth } from "./store";

function back(path: string, error?: string) {
  const url = new URL(path, appUrl());
  if (error) url.searchParams.set("auth_error", error);
  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, "", sessionCookieOptions(0));
  res.headers.set("cache-control", "no-store");
  return res;
}

const whoAmI: Record<Provider, (token: string) => Promise<Identity>> = {
  boat: (t) => boatApi.getMe(t),
  instabox: (t) => instaboxApi.getMe(t),
};

// The OAuth redirect back from boat (/auth/callback) or instabox
// (/auth/instabox/callback). Trades the code server-side; tokens never
// reach the browser.
export async function handleCallback(req: NextRequest, provider: Provider) {
  const p = req.nextUrl.searchParams;
  const state = p.get("state") || "";
  const cookieState = req.cookies.get(STATE_COOKIE)?.value || "";
  if (!state || !cookieState || !safeEqual(state, cookieState)) return back("/", "state_mismatch");

  const pending = await takePendingAuth(state);
  if (!pending || (pending.provider ?? "boat") !== provider) return back("/", "expired");
  const next = pending.next || "/";

  // instabox names itself in every answer (RFC 9207): a code from anyone
  // else is never traded.
  if (provider === "instabox" && p.get("iss") !== INSTABOX_ISSUER) return back(next, "denied");

  const error = p.get("error");
  if (error) return back(next, error === "access_denied" ? "cancelled" : "denied");
  const code = p.get("code");
  if (!code) return back(next, "no_code");

  let tokens;
  try {
    tokens = await exchangeCode(provider, code, pending.verifier);
  } catch {
    return back(next, "exchange_failed");
  }
  let me;
  try {
    me = await whoAmI[provider](tokens.access_token);
  } catch {
    await revoke(provider, tokens.refresh_token);
    return back(next, "profile_failed");
  }

  // Signing in again (or with the other provider) ends the old session and
  // revokes its grant, so no tokens are left behind.
  const oldSid = req.cookies.get(SESSION_COOKIE)?.value;
  if (oldSid && /^[A-Za-z0-9_-]{40,64}$/.test(oldSid)) {
    const old = await getSession(oldSid).catch(() => null);
    if (old) {
      await revoke(providerOf(old), old.refreshToken);
      await deleteSession(oldSid);
    }
  }

  const sid = randomId(32);
  await saveSession(sid, sessionFromTokens(provider, tokens, me));
  const res = back(next);
  res.cookies.set(SESSION_COOKIE, sid, sessionCookieOptions(30 * 86400));
  res.cookies.set(PROVIDER_COOKIE, provider, sessionCookieOptions(365 * 86400));
  return res;
}
