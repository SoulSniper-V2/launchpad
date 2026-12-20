import type { NextRequest } from "next/server";
import { errorResponse, json, signInMessage } from "@/lib/api-helpers";
import { PROVIDER_LABEL } from "@/lib/config";
import { accessTokenFor, providerOf } from "@/lib/oauth";
import { driverFor } from "@/lib/providers";
import { parseStatusOutput, statusCommand } from "@/lib/runner";
import { currentSessionId, lastProvider } from "@/lib/session";
import { acquireLock, getLaunch, releaseLock, saveLaunch } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const sid = await currentSessionId();
  if (!sid) return json({ error: "not_signed_in", message: signInMessage(await lastProvider()) }, 401);

  try {
    const { token, session } = await accessTokenFor(sid);
    const launch = await getLaunch(id);
    const provider = providerOf(session);
    if (!launch || providerOf(launch) !== provider || launch.userId !== session.userId) {
      return json({ error: "not_found", message: `No such launch on this ${PROVIDER_LABEL[provider]} account.` }, 404);
    }
    const driver = driverFor(provider);
    const base = {
      provider,
      repo: `${launch.owner}/${launch.name}`,
      ref: launch.ref,
      pr: launch.pr ?? null,
      sandboxId: launch.sandboxId,
      size: launch.size,
      createdAt: launch.createdAt,
      liveAt: launch.liveAt ?? null,
    };
    if (launch.deleted) return json({ ...base, phase: "deleted", message: "Sandbox deleted." });

    const box = await driver.get(token, launch.sandboxId);
    const sb = { sandboxState: box.state, archiveAfter: box.stopsAt ?? null };

    if (box.phase === "gone") return json({ ...base, phase: "deleted", message: "The sandbox no longer exists." });
    if (box.phase === "stopped") {
      return json({
        ...base,
        ...sb,
        phase: "stopped",
        message: `The sandbox stopped (it stops by itself after an hour, or was stopped from ${PROVIDER_LABEL[provider]}).`,
        url: launch.url ?? null,
      });
    }
    if (box.phase === "failed") {
      return json({ ...base, ...sb, phase: "failed", message: `The sandbox could not start (${box.error || box.state}).` });
    }

    if (!launch.started) {
      if (box.phase !== "ready") {
        return json({ ...base, ...sb, phase: "provisioning", message: "Starting your sandbox" });
      }
      if (await acquireLock(`start:${launch.id}`, 120_000)) {
        try {
          const extra = await driver.start(token, launch.sandboxId, {
            owner: launch.owner,
            name: launch.name,
            ref: launch.ref,
            pr: launch.pr ?? null,
          });
          Object.assign(launch, extra, { started: true });
          await saveLaunch(launch);
        } catch (e) {
          await releaseLock(`start:${launch.id}`);
          if (driver.notReady(e)) {
            return json({ ...base, ...sb, phase: "provisioning", message: "Waiting for the sandbox" });
          }
          throw e;
        }
      }
      return json({ ...base, ...sb, phase: "cloning", message: "Starting the launcher" });
    }

    // A sandbox paused when idle wakes on the next command.
    let out;
    try {
      out = await driver.exec(token, launch.sandboxId, statusCommand, 20);
    } catch (e) {
      if (driver.notReady(e)) {
        return json({ ...base, ...sb, phase: "provisioning", message: "Waking the sandbox", url: null });
      }
      throw e;
    }
    const { status, log } = parseStatusOutput(out.stdout || "");
    let url = launch.url ?? null;

    if ((status.phase === "ready" || status.phase === "exited") && status.port && (!url || launch.port !== status.port)) {
      if (status.phase === "ready" && (await acquireLock(`host:${launch.id}`, 30_000))) {
        try {
          url = await driver.host(token, launch.sandboxId, status.port, Boolean(status.localOnly));
          launch.url = url;
          launch.port = status.port;
          launch.liveAt ??= Date.now();
          await saveLaunch(launch);
        } finally {
          await releaseLock(`host:${launch.id}`);
        }
      }
    }

    const phase = status.phase === "ready" && !url ? "starting" : status.phase || "cloning";
    return json({
      ...base,
      ...sb,
      phase,
      message: status.message || "Starting the launcher",
      kind: status.kind || null,
      commit: status.commit || null,
      subject: status.subject || null,
      liveAt: launch.liveAt ?? null,
      start: status.start || null,
      port: status.port ?? null,
      localOnly: Boolean(status.localOnly),
      url: phase === "ready" || phase === "exited" ? url : null,
      log,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
