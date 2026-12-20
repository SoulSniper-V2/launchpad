import { INSTABOX_API } from "./config";
import type { Box, CommandResult, Driver } from "./driver";
import { ProviderError } from "./errors";
import { repoSlug } from "./repo";
import { startCommand } from "./runner";

// instabox.sh: https://instabox.sh/docs/api. Same launcher as on boat; the
// differences are that exec has no detached mode (the launcher is started
// with nohup instead), ports are published with POST /ports, and a refresh
// token must never be used twice (see lib/oauth.ts).

type ApiInit = { method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number };

async function api<T = any>(token: string, path: string, init: ApiInit = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 55_000);
  try {
    const res = await fetch(`${INSTABOX_API}${path}`, {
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
    if (!res.ok) {
      const err = json?.error && typeof json.error === "object" ? json.error : {};
      throw new ProviderError(
        res.status,
        err.code || `http_${res.status}`,
        err.message || `instabox API error ${res.status}`,
        { hint: err.hint, retryAfterSeconds: err.retryAfterSeconds },
        "instabox",
        Boolean(err.retryable),
      );
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

export type InstaboxMe = { userId: string | number; login: string; name?: string };

export async function getMe(token: string) {
  const me = await api<InstaboxMe>(token, "/me");
  return { id: String(me.userId), login: me.login || me.name || String(me.userId), displayName: me.name || me.login };
}

type Machine = {
  id: string;
  state: string;
  deleteAt?: string | null;
  runtime?: { ready?: boolean };
  lastError?: { code?: string; message?: string } | null;
};

type PublicPort = { url: string; tokenUrl?: string; access: "public" | "private" };

const mPath = (id: string) => `/machines/${encodeURIComponent(id)}`;

// Sandbox names: 1-63 lowercase letters, digits or "-".
function machineName(repoName: string, launchId: string) {
  const base = repoName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "app";
  const tail = launchId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
  return `run-${base}-${tail}`;
}

// The domain public ports live on (`https://<port>-<id>.<domain>`), learned
// by publishing a port nothing listens on and taking it down again. The
// launcher needs it before the app starts, so Vite accepts the host.
async function portDomain(token: string, id: string): Promise<string | undefined> {
  const probe = 65535;
  try {
    const p = await api<PublicPort>(token, `${mPath(id)}/ports`, {
      method: "POST",
      body: { port: probe, name: "Run on boat probe", access: "public" },
    });
    const host = new URL(p.url).hostname;
    const dot = host.indexOf(".");
    return dot > 0 ? host.slice(dot) : undefined;
  } catch {
    return undefined;
  } finally {
    await api(token, `${mPath(id)}/ports/${probe}`, { method: "DELETE" }).catch(() => {});
  }
}

const isCode = (e: unknown, ...codes: string[]) => e instanceof ProviderError && codes.includes(e.code);

export const instabox: Driver = {
  provider: "instabox",
  // instabox's default size (4 vCPU, 8 GB) is the one every plan has.
  sizes: ["default"],

  async create(token, { repo, launchId }) {
    const op = await api<{ machineId: string }>(token, "/machines", {
      method: "POST",
      headers: { "Idempotency-Key": `run-on-boat-${launchId}` },
      body: {
        name: machineName(repo.name, launchId),
        // Deleted after an hour whatever happens, so a forgotten launch
        // never keeps running.
        deleteAfterSeconds: 3600,
        // The sandbox runs code from a public repo: give it none of the
        // person's secrets.
        secrets: [],
        envSecrets: [],
        vault: false,
        metadata: { app: "run-on-boat", repo: repoSlug(repo).slice(0, 512) },
      },
    });
    return { sandboxId: op.machineId, size: "default" };
  },

  async get(token, id): Promise<Box> {
    let m: Machine;
    try {
      m = await api<Machine>(token, mPath(id));
    } catch (e) {
      if (e instanceof ProviderError && e.status === 404) return { phase: "gone", state: "deleted" };
      throw e;
    }
    const base = { state: m.state, stopsAt: m.deleteAt ?? null, error: m.lastError?.message ?? null };
    switch (m.state) {
      case "running":
        return { ...base, phase: m.runtime?.ready === false ? "starting" : "ready" };
      case "suspending":
      case "suspended":
        return { ...base, phase: "paused" };
      case "stopping":
      case "stopped":
        return { ...base, phase: "stopped" };
      case "deleting":
      case "deleted":
        return { ...base, phase: "gone" };
      case "error":
        return { ...base, phase: "failed" };
      default: // creating, starting, resuming
        return { ...base, phase: "starting" };
    }
  },

  async start(token, id, repo) {
    const hostSuffix = await portDomain(token, id);
    const r = await api<CommandResult>(token, `${mPath(id)}/exec`, {
      method: "POST",
      body: {
        cmd: startCommand(repo, { hostSuffix, background: true }),
        timeoutSeconds: 60,
        historyCommand: `run-on-boat launcher for ${repoSlug(repo)}`,
      },
      timeoutMs: 120_000,
    });
    if (r.exitCode !== 0) {
      throw new ProviderError(500, "launcher_failed", "Could not start the launcher in the sandbox.", undefined, "instabox");
    }
    return { hostSuffix };
  },

  exec(token, id, command, timeoutSeconds) {
    return api<CommandResult>(token, `${mPath(id)}/exec`, {
      method: "POST",
      // Status polls stay out of the sandbox's command history.
      body: { cmd: command, timeoutSeconds, noHistory: true },
      timeoutMs: (timeoutSeconds + 70) * 1000,
    });
  },

  async host(token, id, port) {
    // A private port, like boat's: only links that carry its token open it.
    const publish = (body: Record<string, unknown>) =>
      api<PublicPort>(token, `${mPath(id)}/ports`, { method: "POST", body: { port, name: "Run on boat", ...body } });
    let p: PublicPort;
    try {
      p = await publish({ access: "private" });
      // Already published (a lost answer): its token is only shown on
      // create or rotate.
      if (p.access === "private" && !p.tokenUrl) p = await publish({ access: "private", rotateToken: true });
    } catch (e) {
      if (!isCode(e, "private_ports_unavailable", "feature_disabled", "permission_denied")) throw e;
      p = await publish({ access: "public" });
    }
    return p.tokenUrl || p.url;
  },

  async remove(token, id) {
    try {
      await api(token, mPath(id), {
        method: "DELETE",
        headers: { "X-Confirm-Delete": id, "Idempotency-Key": `run-on-boat-delete-${id}` },
      });
    } catch (e) {
      if (!(e instanceof ProviderError && e.status === 404)) throw e;
    }
  },

  notReady(e) {
    return (
      isCode(e, "machine_not_running", "runtime_not_ready", "host_unavailable", "operation_conflict") ||
      (e instanceof ProviderError && e.retryable && (e.status === 409 || e.status === 503))
    );
  },
};
