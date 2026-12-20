import { NextResponse } from "next/server";
import { INSTABOX_DASHBOARD, PROVIDER_LABEL, type Provider } from "./config";
import { NotSignedIn, ProviderError } from "./errors";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

// Only pass through links that point at boat itself.
function boatLink(u: unknown): string | undefined {
  if (typeof u !== "string") return undefined;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && (url.hostname === "boat.dev" || url.hostname.endsWith(".boat.dev")) ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export const signInMessage = (p?: Provider | null) =>
  p ? `Sign in with ${PROVIDER_LABEL[p]} to continue.` : "Sign in to continue.";

const BOAT_ERRORS: Record<string, string> = {
  billing_required: "Your boat account needs a plan or the free trial before it can start sandboxes.",
  trial_compute_limit_reached: "Your boat free trial has used its compute hours.",
  trial_machine_class_not_allowed: "That sandbox size needs a paid boat plan. Try the small size.",
  machine_class_plan_required: "That sandbox size needs a higher boat plan.",
  limit_reached: "You already have the most sandboxes your boat plan allows running at once. Stop one and try again.",
  rate_limited: "boat's start limit is full for now. Wait a minute and try again.",
  api_key_action_forbidden: "This app was not given that permission. Sign out and sign in again.",
  api_key_sandbox_forbidden: "When you signed in, you limited this app to other sandboxes. Sign in again and allow new sandboxes.",
  no_ready_machine: "boat has no machine of that size free right now. Try again in a moment.",
  unauthorized: "Your boat session ended. Sign in again.",
};

const INSTABOX_ERRORS: Record<string, string> = {
  quota_exceeded:
    "Your instabox plan is already running as many sandboxes as it allows (the free plan runs one). Delete one in instabox and try again.",
  concurrency_limit: "Your instabox plan is already running as many sandboxes as it allows. Delete one in instabox and try again.",
  payment_method_required: "Your instabox workspace needs a payment method before it can start this sandbox.",
  subscription_required: "Your instabox workspace needs a plan before it can start this sandbox.",
  credit_exhausted: "Your instabox workspace is out of credit.",
  spend_limit_reached: "Your instabox workspace reached its spend limit.",
  early_allowance_ended: "Your instabox workspace's free sandbox allowance ended.",
  invite_required: "Your instabox account needs an invite before it can start sandboxes.",
  account_disabled: "Your instabox account is disabled.",
  template_not_allowed: "Your instabox plan can't start this kind of sandbox.",
  spec_not_allowed: "Your instabox plan can't start a sandbox of that size.",
  no_capacity: "instabox has no room for a new sandbox right now. Try again in a minute.",
  rate_limited: "instabox's start limit is full for now. Wait a minute and try again.",
  missing_scope: "When you signed in, you didn't give this app every permission it needs. Sign out and sign in again.",
  insufficient_scope: "When you signed in, you didn't give this app every permission it needs. Sign out and sign in again.",
  permission_denied: "Your role in that instabox workspace can't start sandboxes. Sign in again and pick another workspace.",
};

const INSTABOX_SIGNED_OUT = new Set(["unauthenticated", "expired_key", "revoked_key", "session_expired", "invalid_key"]);
const INSTABOX_DASHBOARD_CODES = new Set([
  "quota_exceeded",
  "concurrency_limit",
  "payment_method_required",
  "subscription_required",
  "credit_exhausted",
  "spend_limit_reached",
  "early_allowance_ended",
  "invite_required",
]);

// Turns errors into short, user-facing JSON. Never echoes tokens or bodies.
export function errorResponse(e: unknown) {
  if (e instanceof NotSignedIn) {
    return json({ error: "not_signed_in", message: signInMessage(e.provider) }, 401);
  }
  if (e instanceof ProviderError) {
    const status = e.status >= 400 && e.status < 600 ? e.status : 502;
    if (e.provider === "instabox") {
      if (INSTABOX_SIGNED_OUT.has(e.code)) {
        return json({ error: "not_signed_in", message: "Your instabox session ended. Sign in again." }, 401);
      }
      // A retryable quota_exceeded is the per-person command limit, not the
      // sandbox limit.
      const message =
        e.code === "quota_exceeded" && e.retryable
          ? "instabox is busy with your other commands. Try again in a moment."
          : INSTABOX_ERRORS[e.code] || e.message || "instabox returned an error.";
      return json(
        {
          error: e.code,
          message,
          actionUrl: INSTABOX_DASHBOARD_CODES.has(e.code) && !e.retryable ? INSTABOX_DASHBOARD : undefined,
          actionLabel: "Open instabox",
        },
        status,
      );
    }
    const details = e.details as { setupUrl?: string; billingUrl?: string; url?: string } | undefined;
    return json(
      {
        error: e.code,
        message: BOAT_ERRORS[e.code] || e.message || "boat returned an error.",
        actionUrl: boatLink(details?.billingUrl || details?.setupUrl || details?.url),
        actionLabel: "Open boat",
      },
      e.code === "unauthorized" ? 401 : status,
    );
  }
  console.error("unexpected error", e instanceof Error ? e.name + ": " + e.message : "unknown");
  return json({ error: "internal", message: "Something went wrong. Try again." }, 500);
}
