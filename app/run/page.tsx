import type { Metadata } from "next";

import { configuredProviders } from "@/lib/config";
import { providerOf } from "@/lib/oauth";
import { parseRepo, repoSlug, runPath } from "@/lib/repo";
import { currentSession } from "@/lib/session";
import RunView from "./RunView";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ repo?: string; ref?: string; pr?: string; sha?: string; auth_error?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const repo = parseRepo(sp.repo, sp.ref, sp.pr, sp.sha);
  if (!repo) return { title: "Run a repo" };
  return { title: repo.pr ? `Try ${repoSlug(repo)} #${repo.pr}` : `Run ${repoSlug(repo)}` };
}

const AUTH_ERRORS: Record<string, string> = {
  cancelled: "Sign in was cancelled.",
  denied: "Access was not granted.",
  state_mismatch: "The sign in link expired or was opened in another browser. Try again.",
  expired: "The sign in took too long. Try again.",
  exchange_failed: "The sign in code was refused. Try again.",
  profile_failed: "Could not read your profile. Try again.",
  no_code: "No sign in code came back. Try again.",
};

export default async function RunPage({ searchParams }: Props) {
  const sp = await searchParams;
  const repo = parseRepo(sp.repo, sp.ref, sp.pr, sp.sha);

  if (!repo) {
    return (
      <section className="mx-auto max-w-xl px-6 py-24">
        <h1 className="text-3xl font-medium tracking-[-0.025em]">Which repo?</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          This link needs a public GitHub repository, like <code className="font-mono text-foreground">/run?repo=owner/name</code>.
        </p>
        <a className="mt-6 inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-secondary" href="/#button">
          Make a button
        </a>
      </section>
    );
  }

  const cur = await currentSession();
  return (
    <RunView
      owner={repo.owner}
      name={repo.name}
      gitRef={repo.ref}
      pr={repo.pr ?? null}
      providers={configuredProviders()}
      provider={cur ? providerOf(cur.session) : null}
      login={cur?.session.login ?? null}
      next={runPath(repo)}
      authError={sp.auth_error ? AUTH_ERRORS[sp.auth_error] || "Sign in failed. Try again." : null}
    />
  );
}
