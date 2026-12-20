import {
  BOAT_REVOKE_URL,
  BOAT_TOKEN_URL,
  INSTABOX_REVOKE_URL,
  INSTABOX_TOKEN_URL,
  oauthClient,
  redirectUri,
  type Provider,
} from "./config";
import { NotSignedIn, ProviderError } from "./errors";
import {
  acquireRefreshLock,
  deleteSession,
  getSession,
  releaseRefreshLock,
  saveSession,
  type Session,
} from "./store";

// The OAuth side of both providers: the token endpoint, revoke, and a fresh
// access token for a session. Both are plain RFC 6749 with PKCE, with the
// client secret sent in the form body, server to server only.

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
};

const TOKEN_URL: Record<Provider, string> = { boat: BOAT_TOKEN_URL, instabox: INSTABOX_TOKEN_URL };
const REVOKE_URL: Record<Provider, string> = { boat: BOAT_REVOKE_URL, instabox: INSTABOX_REVOKE_URL };

export const providerOf = (s: { provider?: Provider }): Provider => s.provider ?? "boat";

async function tokenRequest(provider: Provider, params: Record<string, string>): Promise<TokenResponse> {
  const { id, secret } = oauthClient(provider);
  const body = new URLSearchParams({ ...params, client_id: id, client_secret: secret });
  const res = await fetch(TOKEN_URL[provider], {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as Partial<TokenResponse> & {
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !json.access_token || !json.refresh_token) {
    // Never include the request or response body in the error: both hold secrets.
    throw new ProviderError(res.status, json.error || "token_error", json.error_description || "Token request failed", undefined, provider);
  }
  return json as TokenResponse;
}

export function exchangeCode(provider: Provider, code: string, verifier: string) {
  return tokenRequest(provider, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(provider),
    code_verifier: verifier,
  });
}

async function refresh(provider: Provider, refreshToken: string): Promise<TokenResponse> {
  try {
    return await tokenRequest(provider, { grant_type: "refresh_token", refresh_token: refreshToken });
  } catch (e) {
    // boat accepts the same refresh token again within a minute when an
    // answer was lost. instabox treats a second use as theft and revokes the
    // whole grant, so it is never retried there.
    if (provider !== "boat") throw e;
    if (e instanceof ProviderError && e.status >= 400 && e.status < 500) throw e;
    return tokenRequest(provider, { grant_type: "refresh_token", refresh_token: refreshToken });
  }
}

export async function revoke(provider: Provider, refreshToken: string) {
  try {
    const { id, secret } = oauthClient(provider);
    await fetch(REVOKE_URL[provider], {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken, client_id: id, client_secret: secret }),
      cache: "no-store",
    });
  } catch {
    /* best effort */
  }
}

export type Identity = { id: string; login: string; displayName?: string };

export function sessionFromTokens(provider: Provider, t: TokenResponse, me: Identity): Session {
  return {
    provider,
    userId: me.id,
    login: me.login,
    displayName: me.displayName || me.login,
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: Date.now() + t.expires_in * 1000,
    scope: t.scope,
    createdAt: Date.now(),
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Returns a fresh access token for the session, rotating the refresh token
// under a lock so that two requests never refresh in parallel.
export async function accessTokenFor(sid: string): Promise<{ token: string; session: Session }> {
  let s = await getSession(sid);
  if (!s) throw new NotSignedIn();
  if (s.expiresAt - 90_000 > Date.now()) return { token: s.accessToken, session: s };
  const provider = providerOf(s);

  if (await acquireRefreshLock(sid)) {
    try {
      s = await getSession(sid);
      if (!s) throw new NotSignedIn(provider);
      if (s.expiresAt - 90_000 > Date.now()) return { token: s.accessToken, session: s };
      let t: TokenResponse;
      try {
        t = await refresh(provider, s.refreshToken);
      } catch (e) {
        if (e instanceof ProviderError && (e.code === "invalid_grant" || e.status === 400 || e.status === 401)) {
          await deleteSession(sid);
          throw new NotSignedIn(provider);
        }
        throw e;
      }
      const next: Session = {
        ...s,
        accessToken: t.access_token,
        refreshToken: t.refresh_token,
        expiresAt: Date.now() + t.expires_in * 1000,
        scope: t.scope,
      };
      await saveSession(sid, next);
      return { token: next.accessToken, session: next };
    } finally {
      await releaseRefreshLock(sid);
    }
  }

  // Someone else is refreshing: wait for the new token.
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    const cur = await getSession(sid);
    if (!cur) throw new NotSignedIn(provider);
    if (cur.expiresAt - 90_000 > Date.now()) return { token: cur.accessToken, session: cur };
  }
  throw new ProviderError(503, "refresh_busy", "Token refresh is taking too long, try again.", undefined, provider);
}
