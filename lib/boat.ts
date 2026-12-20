import { BOAT_API } from "./config";
import type { Box, CommandResult, Driver } from "./driver";
import { ProviderError } from "./errors";
import { repoSlug } from "./repo";
import { startCommand } from "./runner";

// ---------- REST API ----------

type ApiInit = { method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number };

export async function api<T = any>(token: string, path: string, init: ApiInit = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 55_000);
  try {
    const res = await fetch(`${BOAT_API}${path}`, {
      method: init.method || "GET",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: ctrl.signal,
    });
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || json?.ok === false) {
      const err = json?.error && typeof json.error === "object" ? json.error : json;
      throw new ProviderError(
        res.status,
        err?.code || json?.code || `http_${res.status}`,
        err?.message || json?.message || `boat API error ${res.status}`,
        err?.details,
        "boat",
      );
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

export type Me = { id: string; login: string; displayName?: string; accountPlan?: string };

export async function getMe(token: string): Promise<Me> {
  const r = await api<{ user: Me }>(token, "/me");
  return r.user;
}

export type Sandbox = {
  id: string;
  name?: string;
  state: string;
  error?: string | null;
  type?: string;
  archiveAfter?: string | null;
  setupStatus?: string;
};

const sbPath = (id: string) => `/sandboxes/${encodeURIComponent(id)}`;

const READY = new Set(["ready", "idle", "running"]);

export const boat: Driver = {
  provider: "boat",
  sizes: ["small", "default"],

  async create(token, { repo, size, launchId }) {
    const r = await api<{ sandbox: Sandbox }>(token, "/sandboxes", {
      method: "POST",
      headers: { "Idempotency-Key": `run-on-boat-${launchId}` },
      body: {
        type: size,
        name: `Run on boat: ${repoSlug(repo)}`.slice(0, 120),
        ttlSeconds: 3600,
        // The sandbox runs code from a public repo: give it none of the
        // person's secrets, credentials or boat access.
        noEnv: true,
        labels: { app: "run-on-boat", repo: repoSlug(repo).slice(0, 256) },
      },
    });
    return { sandboxId: r.sandbox.id, size };
  },

  async get(token, id): Promise<Box> {
    let sb: Sandbox;
    try {
      sb = (await api<{ sandbox: Sandbox }>(token, sbPath(id))).sandbox;
    } catch (e) {
      if (e instanceof ProviderError && e.status === 404) return { phase: "gone", state: "deleted" };
      throw e;
    }
    const base = { state: sb.state, stopsAt: sb.archiveAfter ?? null, error: sb.error ?? null };
    if (sb.state === "archived" || sb.state === "archiving") return { ...base, phase: "stopped" };
    if (sb.state === "error" || sb.state === "cancelled") return { ...base, phase: "failed" };
    return { ...base, phase: READY.has(sb.state) ? "ready" : "starting" };
  },

  async start(token, id, repo) {
    // boat runs a detached command as its own process, so the launcher can
    // simply exec.
    await api(token, `${sbPath(id)}/commands`, {
      method: "POST",
      body: { command: startCommand(repo, { hostSuffix: ".on.boat.dev" }), detached: true },
    });
    return {};
  },

  exec(token, id, command, timeoutSeconds) {
    return api<CommandResult>(token, `${sbPath(id)}/commands`, {
      method: "POST",
      body: { command, timeoutSeconds },
      timeoutMs: (timeoutSeconds + 70) * 1000,
    });
  },

  async host(token, id, port, localOnly) {
    const r = await api<{ url: string }>(token, `${sbPath(id)}/host`, {
      method: "POST",
      body: { port, localhost: localOnly, title: "Run on boat" },
    });
    return r.url;
  },

  async remove(token, id) {
    try {
      await api(token, sbPath(id), { method: "DELETE", headers: { "X-Ascii-Confirm-Delete": id } });
    } catch (e) {
      if (!(e instanceof ProviderError && e.status === 404)) throw e;
    }
  },

  notReady(e) {
    return (
      e instanceof ProviderError &&
      (e.code === "sandbox_starting" || e.code === "boat_starting" || e.status === 409 || e.status === 502)
    );
  },
};
