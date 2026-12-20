import type { NextRequest } from "next/server";
import { errorResponse, json, signInMessage } from "@/lib/api-helpers";
import { accessTokenFor, providerOf } from "@/lib/oauth";
import { driverFor } from "@/lib/providers";
import { currentSessionId, lastProvider, sameOrigin } from "@/lib/session";
import { getLaunch, saveLaunch } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await sameOrigin())) return json({ error: "forbidden", message: "Cross-site request refused." }, 403);
  const { id } = await ctx.params;
  const sid = await currentSessionId();
  if (!sid) return json({ error: "not_signed_in", message: signInMessage(await lastProvider()) }, 401);
  try {
    const { token, session } = await accessTokenFor(sid);
    const launch = await getLaunch(id);
    if (!launch || providerOf(launch) !== providerOf(session) || launch.userId !== session.userId) {
      return json({ error: "not_found", message: "No such launch." }, 404);
    }
    await driverFor(providerOf(launch)).remove(token, launch.sandboxId);
    launch.deleted = true;
    launch.url = undefined;
    await saveLaunch(launch);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
