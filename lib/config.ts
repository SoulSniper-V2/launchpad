// Server-only configuration. Every value comes from the environment; nothing
// secret is ever sent to the browser.

export const BOAT_ORIGIN = "https://boat.dev";
export const BOAT_API = `${BOAT_ORIGIN}/api/v1`;
export const BOAT_AUTHORIZE_URL = `${BOAT_ORIGIN}/api/boat/oauth2/authorize`;
export const BOAT_TOKEN_URL = `${BOAT_ORIGIN}/api/boat/oauth2/token`;
export const BOAT_REVOKE_URL = `${BOAT_ORIGIN}/api/boat/oauth2/revoke`;
export const BOAT_DASHBOARD_SANDBOXES = `${BOAT_ORIGIN}/dashboard?tab=sandboxes`;
export const BOAT_DASHBOARD_APPS = `${BOAT_ORIGIN}/dashboard?tab=apps`;

// A tiny public repo used by the demo button on the landing page.
export const DEMO_REPO = "SoulSniper-V2/run-on-boat-demo";

// The smallest set of scopes the launch flow needs:
//   account.read        GET /me, to know who signed in
//   sandbox.create      create the sandbox (billed to the person)
//   sandbox.read        poll its state
//   exec                clone, install and start the app inside it
//   host                publish the app's port on an on.boat.dev URL
//   sandbox.delete-own  let the person delete a sandbox this app created
export const BOAT_SCOPES = [
  "account.read",
  "sandbox.create",
  "sandbox.read",
  "exec",
  "host",
  "sandbox.delete-own",
];

// instabox.sh, the second place a launch can run. Its OAuth app is the same
// "Launchpad" app, registered separately on instabox.
export const INSTABOX_ISSUER = "https://api.instabox.sh";
export const INSTABOX_API = `${INSTABOX_ISSUER}/v1`;
export const INSTABOX_AUTHORIZE_URL = `${INSTABOX_ISSUER}/oauth/authorize`;
export const INSTABOX_TOKEN_URL = `${INSTABOX_ISSUER}/oauth/token`;
export const INSTABOX_REVOKE_URL = `${INSTABOX_ISSUER}/oauth/revoke`;
export const INSTABOX_DASHBOARD = "https://dashboard.instabox.sh";

// instabox's scopes are coarser:
//   machines:read    poll the sandbox's state
//   machines:write   create it, run the launcher in it, publish its port
//   machines:delete  let the person delete it from the launch page
export const INSTABOX_SCOPES = ["machines:read", "machines:write", "machines:delete"];

export const PROVIDERS = ["boat", "instabox"] as const;
export type Provider = (typeof PROVIDERS)[number];

export function isProvider(v: unknown): v is Provider {
  return typeof v === "string" && (PROVIDERS as readonly string[]).includes(v);
}

export const PROVIDER_LABEL: Record<Provider, string> = { boat: "boat", instabox: "instabox" };

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export function appUrl(): string {
  const explicit = process.env.APP_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export function redirectUri(provider: Provider = "boat"): string {
  return provider === "instabox" ? `${appUrl()}/auth/instabox/callback` : `${appUrl()}/auth/callback`;
}

export function oauthClient(provider: Provider = "boat") {
  return provider === "instabox"
    ? { id: required("INSTABOX_CLIENT_ID"), secret: required("INSTABOX_CLIENT_SECRET") }
    : { id: required("BOAT_CLIENT_ID"), secret: required("BOAT_CLIENT_SECRET") };
}

export const boatClient = () => oauthClient("boat");

function storageConfigured(): boolean {
  return Boolean(process.env.TOKEN_ENCRYPTION_KEY && (process.env.DATABASE_URL || process.env.POSTGRES_URL));
}

// Whether sign in with this provider works on this deployment. With no
// provider: whether any does.
export function isConfigured(provider?: Provider): boolean {
  if (!provider) return PROVIDERS.some((p) => isConfigured(p));
  if (!storageConfigured()) return false;
  return provider === "instabox"
    ? Boolean(process.env.INSTABOX_CLIENT_ID && process.env.INSTABOX_CLIENT_SECRET)
    : Boolean(process.env.BOAT_CLIENT_ID && process.env.BOAT_CLIENT_SECRET);
}

export function configuredProviders(): Provider[] {
  return PROVIDERS.filter((p) => isConfigured(p));
}

export function encryptionKey(): Buffer {
  const raw = required("TOKEN_ENCRYPTION_KEY");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes, base64-encoded");
  }
  return key;
}
