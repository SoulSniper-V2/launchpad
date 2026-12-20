"use client";

import { Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Mark } from "@/components/logo";
import { setProviderTheme, useProviderTheme } from "@/components/provider-theme";
import { Wake } from "@/components/wake";
import type { Provider } from "@/lib/config";
import { cn } from "@/lib/utils";

type Info = { description: string | null; stargazers_count: number; language: string | null };
type PullInfo = {
  title: string;
  state: string;
  merged_at: string | null;
  html_url: string;
  user: { login: string } | null;
  head: { sha: string };
};

type Props = {
  owner: string;
  name: string;
  gitRef: string | null;
  pr: number | null;
  providers: Provider[];
  provider: Provider | null;
  login: string | null;
  next: string;
  authError: string | null;
};

const outlineBtn =
  "inline-flex h-12 items-center gap-2.5 rounded-md border bg-background px-5 text-[15px] font-medium transition-[background-color,scale] duration-150 ease-out hover:bg-secondary active:scale-[0.97]";

const signIn = (p: Provider, next: string) => `/auth/login?provider=${p}&next=${encodeURIComponent(next)}`;

const boatBtn =
  "inline-flex h-12 items-center gap-2.5 rounded-md bg-primary px-5 text-[15px] font-medium text-primary-foreground shadow-[0_12px_30px_-12px_color-mix(in_oklch,var(--primary)_70%,transparent)] transition-[filter,scale] duration-150 ease-out hover:brightness-110 active:scale-[0.97] disabled:opacity-60";

export default function RunView({ owner, name, gitRef, pr, providers, provider, login, next, authError }: Props) {
  const configured = providers.length > 0;
  const signedIn = Boolean(login && provider);
  const boat = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [missing, setMissing] = useState(false);
  const [pull, setPull] = useState<PullInfo | null>(null);
  const [size, setSize] = useState<"small" | "default">("small");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; actionUrl?: string; actionLabel?: string } | null>(
    authError ? { message: authError } : null,
  );

  // Repo details come from GitHub's public API, called from the browser.
  useEffect(() => {
    fetch(`https://api.github.com/repos/${owner}/${name}`, { headers: { accept: "application/vnd.github+json" } })
      .then((r) => {
        if (r.status === 404) setMissing(true);
        return r.ok ? r.json() : null;
      })
      .then((j) => j && setInfo(j))
      .catch(() => {});
  }, [owner, name]);

  useEffect(() => {
    if (!pr) return;
    fetch(`https://api.github.com/repos/${owner}/${name}/pulls/${pr}`, { headers: { accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setPull(j))
      .catch(() => {});
  }, [owner, name, pr]);

  const pinned = gitRef && /^[0-9a-f]{40}$/.test(gitRef) ? gitRef : null;
  const moved = pinned && pull && pull.head.sha !== pinned ? pull.head.sha : null;

  async function launch() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/launch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ repo: `${owner}/${name}`, ref: gitRef, pr, size }),
      });
      const j = await r.json();
      if (r.status === 401) {
        window.location.href = provider ? signIn(provider, next) : `/auth/login?next=${encodeURIComponent(next)}`;
        return;
      }
      if (!r.ok) {
        setError({ message: j.message || "Could not start the sandbox.", actionUrl: j.actionUrl, actionLabel: j.actionLabel });
        setBusy(false);
        return;
      }
      window.location.href = `/launch/${j.id}`;
    } catch {
      setError({ message: "Network error. Try again." });
      setBusy(false);
    }
  }

  // The page's provider (the switch on the home page, or the account you
  // signed in with) goes first.
  const theme = useProviderTheme();
  const ordered = [...providers].sort((a, b) => Number(b === theme) - Number(a === theme));
  useEffect(() => {
    if (signedIn && provider) setProviderTheme(provider);
  }, [signedIn, provider]);

  return (
    <section className="relative isolate overflow-hidden">
      <Wake boat={boat} clear={text} heading={0.42} reach={0.7} intensity={0.9} edge={0.12} className="-z-10" />
      <div className="mx-auto max-w-6xl px-6 pt-12 pb-64 md:pt-20 md:pb-56">
        <div className="ml-auto max-w-xl md:mr-[8%]">
          <div ref={text}>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <img src={`https://avatars.githubusercontent.com/${owner}?s=64`} alt="" width={24} height={24} className="size-6 rounded-full border" />
              <a href={`https://github.com/${owner}`} className="hover:text-foreground">{owner}</a>
              {info?.language && <span>· {info.language}</span>}
              {info && (
                <span className="inline-flex items-center gap-1">
                  · <Star className="size-3.5" /> {info.stargazers_count.toLocaleString()}
                </span>
              )}
            </div>
            {pr ? (
              <>
                <h1 className="mt-4 text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-medium tracking-[-0.035em] text-balance break-words">
                  <a href={`https://github.com/${owner}/${name}/pull/${pr}`} className="hover:underline hover:decoration-2 hover:underline-offset-8">
                    {pull?.title ?? `${name} #${pr}`}
                  </a>
                </h1>
                <p className="mt-3 font-mono text-sm text-muted-foreground">
                  {name} #{pr}
                  {pull?.user && <> by @{pull.user.login}</>}
                  {(pinned || pull) && (
                    <>
                      {" "}· @ <span className="text-foreground">{(pinned ?? pull!.head.sha).slice(0, 7)}</span>
                    </>
                  )}
                  {pull && pull.state !== "open" && <> · {pull.merged_at ? "merged" : "closed"}</>}
                </p>
                <p className="mt-5 text-[17px] leading-relaxed text-pretty text-muted-foreground">
                  {pinned
                    ? "This runs the exact commit the link was made for, in a fresh sandbox. Nothing to check out."
                    : "This runs the pull request\u2019s latest commit, in a fresh sandbox. Nothing to check out."}
                  {moved && (
                    <>
                      {" "}The PR has moved on to <span className="font-mono text-foreground">{moved.slice(0, 7)}</span>.{" "}
                      <a className="text-foreground underline underline-offset-4" href={`/run?repo=${owner}/${name}&pr=${pr}&sha=${moved}`}>
                        Run that instead
                      </a>
                      .
                    </>
                  )}
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-[clamp(2.2rem,6vw,3.5rem)] leading-[1.02] font-medium tracking-[-0.035em] break-words">
                  <a href={`https://github.com/${owner}/${name}`} className="hover:underline hover:decoration-2 hover:underline-offset-8">{name}</a>
                </h1>
                {gitRef && <p className="mt-2 font-mono text-sm text-muted-foreground">at {pinned ? gitRef.slice(0, 7) : gitRef}</p>}
                <p className="mt-5 text-[17px] leading-relaxed text-pretty text-muted-foreground">
                  {info?.description ?? (missing ? "GitHub doesn\u2019t show this repository publicly. Only public repos can run." : "\u00a0")}
                </p>
              </>
            )}

            <div className="mt-8 border-t pt-6">
              {!configured ? (
                <p className="leading-relaxed text-muted-foreground">
                  This deployment isn&rsquo;t connected to instabox or boat yet, so sign in is off for now. Check back soon.
                </p>
              ) : signedIn && provider === "instabox" ? (
                <p className="leading-relaxed text-muted-foreground">
                  Signed in to instabox as <span className="font-medium text-foreground">{login}</span>. The sandbox runs in
                  the workspace you picked, with none of your secrets in it, and is deleted after an hour. instabox&rsquo;s
                  free plan runs one sandbox at a time, at no cost.
                </p>
              ) : signedIn ? (
                <>
                  <p className="leading-relaxed text-muted-foreground">
                    Signed in to boat as <span className="font-medium text-foreground">{login}</span>. The sandbox runs on
                    your account with none of your secrets in it, and stops by itself after an hour.
                  </p>
                  <fieldset className="mt-5 flex flex-wrap gap-2" aria-label="Sandbox size">
                    {(
                      [
                        ["small", "Small", "2 vCPU · 4 GB · $0.018/h"],
                        ["default", "Default", "4 vCPU · 8 GB · $0.036/h"],
                      ] as const
                    ).map(([v, label, spec]) => (
                      <label
                        key={v}
                        className={cn(
                          "flex cursor-pointer flex-col rounded-md border px-3.5 py-2.5 text-sm transition-colors",
                          size === v ? "border-primary bg-primary/5" : "hover:bg-secondary",
                        )}
                      >
                        <input type="radio" name="size" value={v} checked={size === v} onChange={() => setSize(v)} className="sr-only" />
                        <span className="font-medium">{label}</span>
                        <span className="font-mono text-xs text-muted-foreground">{spec}</span>
                      </label>
                    ))}
                  </fieldset>
                </>
              ) : providers.includes("instabox") && providers.includes("boat") ? (
                <p className="leading-relaxed text-muted-foreground">
                  Sign in to run it in a sandbox on your own account: on{" "}
                  <a className="text-foreground underline underline-offset-4" href="https://instabox.sh">instabox</a>, whose
                  free plan runs one at no cost, or on{" "}
                  <a className="text-foreground underline underline-offset-4" href="https://boat.dev">boat</a>, where a small
                  one costs about $0.018 an hour. Either way it stops by itself after an hour.
                </p>
              ) : providers.includes("instabox") ? (
                <p className="leading-relaxed text-muted-foreground">
                  Sign in with instabox to run it in a sandbox on your own account. The free plan runs one at no cost, and it
                  is deleted after an hour.
                </p>
              ) : (
                <p className="leading-relaxed text-muted-foreground">
                  Sign in with boat to run it in a sandbox on your own account. A small one costs about $0.018 an hour and
                  stops by itself after an hour. No boat account? <a className="text-foreground underline underline-offset-4" href="https://boat.dev">Make one at boat.dev</a>.
                </p>
              )}
            </div>
          </div>

          <div className="mt-7 flex flex-row-reverse flex-wrap items-center justify-start gap-x-5 gap-y-3 md:flex-row">
              {!configured ? (
                <span ref={boat as React.RefObject<HTMLSpanElement>} aria-disabled className={cn(boatBtn, "cursor-not-allowed opacity-60 hover:brightness-100")}>
                  <Mark size={18} />
                  Sign in
                </span>
              ) : signedIn ? (
                <button ref={boat as React.RefObject<HTMLButtonElement>} className={boatBtn} onClick={launch} disabled={busy}>
                  <Mark size={18} />
                  {busy ? "Starting a sandbox…" : pr ? "Run this PR" : "Launch in my sandbox"}
                </button>
              ) : (
                <>
                  <a ref={boat as React.RefObject<HTMLAnchorElement>} className={boatBtn} href={signIn(ordered[0], next)}>
                    <Mark size={18} />
                    Sign in with {ordered[0]}
                  </a>
                  {ordered.slice(1).map((p) => (
                    <a key={p} className={outlineBtn} href={signIn(p, next)}>
                      Sign in with {p}
                    </a>
                  ))}
                </>
              )}
              {signedIn && (
                <form method="post" action="/auth/logout">
                  <button className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" type="submit">
                    Sign out
                  </button>
                </form>
              )}
              {signedIn &&
                providers
                  .filter((p) => p !== provider)
                  .map((p) => (
                    <a key={p} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" href={signIn(p, next)}>
                      Use {p} instead
                    </a>
                  ))}
            </div>

          {error && (
            <div role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error.message}{" "}
              {error.actionUrl && (
                <a className="font-medium underline underline-offset-4" href={error.actionUrl} target="_blank" rel="noreferrer">
                  {error.actionLabel || "Open your dashboard"}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
