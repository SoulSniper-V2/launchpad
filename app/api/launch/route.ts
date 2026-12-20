import type { NextRequest } from "next/server";
import { errorResponse, json, signInMessage } from "@/lib/api-helpers";
import { randomId } from "@/lib/crypto";
import { accessTokenFor, providerOf } from "@/lib/oauth";
import { driverFor } from "@/lib/providers";
import { parseRepo } from "@/lib/repo";
import { currentSessionId, lastProvider, sameOrigin } from "@/lib/session";
import { countLaunch, saveLaunch } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!(await sameOrigin())) return json({ error: "forbidden", message: "Cross-site request refused." }, 403);
  const sid = await currentSessionId();
  if (!sid) return json({ error: "not_signed_in", message: signInMessage(await lastProvider()) }, 401);

  const body = (await req.json().catch(() => ({}))) as { repo?: string; ref?: string; pr?: number | string; sha?: string; size?: string };
  const repo = parseRepo(body.repo, body.ref, body.pr, body.sha);
  if (!repo) return json({ error: "bad_repo", message: "That is not a GitHub repository (owner/name)." }, 400);

  try {
    const { token, session } = await accessTokenFor(sid);
    const provider = providerOf(session);
    const driver = driverFor(provider);
    const size = driver.sizes.includes(body.size || "") ? body.size! : driver.sizes[0];
    const id = randomId(16);
    const box = await driver.create(token, { repo, size, launchId: id });
    await saveLaunch({
      id,
      provider,
      userId: session.userId,
      owner: repo.owner,
      name: repo.name,
      ref: repo.ref,
      pr: repo.pr ?? null,
      size: box.size,
      sandboxId: box.sandboxId,
      createdAt: Date.now(),
    });
    await countLaunch();
    return json({ id, sandboxId: box.sandboxId });
  } catch (e) {
    return errorResponse(e);
  }
}
