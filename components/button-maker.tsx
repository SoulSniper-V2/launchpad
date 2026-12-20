"use client";

import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

function normalize(input: string): { slug: string; ref: string | null } | null {
  let s = input.trim().replace(/^https?:\/\//i, "").replace(/^(www\.)?github\.com\//i, "");
  s = s.replace(/\.git$/i, "").replace(/\/+$/, "");
  let ref: string | null = null;
  const tree = s.match(/^([^/]+)\/([^/]+)\/tree\/(.+)$/);
  if (tree) {
    s = `${tree[1]}/${tree[2]}`;
    ref = tree[3];
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/.test(s)) return null;
  return { slug: s, ref };
}

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        })
      }
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-2.5 text-[13px] font-medium text-foreground transition-[background-color,scale] duration-150 hover:bg-secondary active:scale-[0.97]",
        className,
      )}
    >
      {done ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
      <span className="max-[380px]:sr-only">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

const TABS = ["Markdown", "HTML", "Link", "Agent"] as const;
const DEMO = "SoulSniper-V2/run-on-boat-demo";

export function ButtonMaker({ origin }: { origin: string }) {
  const [value, setValue] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Markdown");
  const parsed = useMemo(() => normalize(value), [value]);
  const target = parsed ?? { slug: DEMO, ref: null };
  const [owner, name] = target.slug.split("/");

  const runUrl = `${origin}/run?repo=${target.slug}${target.ref ? `&ref=${encodeURIComponent(target.ref)}` : ""}`;
  const badge = `${origin}/badge.svg`;
  const snippets = {
    Markdown: `[![Run this repo](${badge})](${runUrl})`,
    HTML: `<a href="${runUrl}"><img src="${badge}" alt="Run this repo" height="32"></a>`,
    Link: runUrl,
    Agent: `Add a Launchpad run button to this repo's README. Follow ${origin}/skill.md`,
  } as const;

  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* The README, as it will look with the button in it. */}
      <div className="relative min-w-0 overflow-hidden rounded-3xl border bg-background px-5 pt-6 md:px-10 md:pt-10 dark:bg-card">
        <div className="rounded-t-2xl border border-b-0 bg-background shadow-[0_30px_60px_-30px_rgb(10_20_60/0.35)]">
          <div className="flex items-center gap-2 border-b px-5 py-3 text-sm text-muted-foreground">
            <img src={`https://avatars.githubusercontent.com/${owner}?s=40`} alt="" width={20} height={20} className="size-5 rounded-full bg-muted" />
            <span className="truncate">
              {owner} / <span className="font-medium text-foreground">{name}</span>
            </span>
            <span className="ml-auto shrink-0">README.md</span>
          </div>
          <div className="px-6 pt-6 pb-9 md:px-8">
            <p className="border-b pb-2.5 text-[28px] leading-tight font-semibold tracking-[-0.015em] break-words">
              {parsed ? name : "run-on-boat-demo"}
            </p>
            <a href={runUrl.replace(origin, "")} className="mt-4 inline-block transition-[scale] duration-150 active:scale-[0.97]">
              <img src="/badge.svg" alt="Run this repo" width={146} height={32} className="h-8" />
            </a>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {parsed
                ? "Click the button to run this repo in a sandbox on your own boat account. It's live in about a minute."
                : "The smallest app for trying the button: a zero-dependency Node web server that prints where it runs."}
            </p>
            <p className="mt-6 text-lg font-semibold">Run it locally</p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-muted px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground/90">
              {`git clone https://github.com/${target.slug}\ncd ${name}\nnpm start`}
            </pre>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col rounded-3xl border p-6 md:p-8">
        <label className="text-sm font-medium" htmlFor="repo">
          Your repo
        </label>
        <input
          id="repo"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="github.com/owner/repo"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="mt-2 h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3.5 font-mono text-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
        />
        <p className={cn("mt-2 text-sm", value && !parsed ? "text-destructive" : "text-muted-foreground")}>
          {value && !parsed ? "That doesn't look like owner/repo." : "Any public GitHub repo. Add /tree/branch to pin a branch."}
        </p>

        <div className="mt-7 flex min-w-0 flex-1 flex-col rounded-xl border">
          <div className="flex items-center justify-between border-b pr-1.5 pl-2">
            <div className="flex" role="tablist" aria-label="Snippet format">
              {TABS.map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "relative px-2 py-2.5 text-[13px] transition-colors duration-150 sm:px-2.5 sm:text-sm",
                    tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t}
                  {tab === t && <span className="absolute inset-x-2 -bottom-px h-px bg-foreground sm:inset-x-2.5" />}
                </button>
              ))}
            </div>
            <CopyButton text={snippets[tab]} />
          </div>
          <pre className="min-h-[6.5rem] flex-1 px-4 py-4 font-mono text-[13px] leading-relaxed break-all whitespace-pre-wrap text-foreground/90">
            {snippets[tab]}
          </pre>
        </div>
        {tab === "Agent" && (
          <p className="mt-3 text-sm text-muted-foreground">
            For Claude Code, Codex or boat&rsquo;s agent. It adds the button and checks the repo will start.
          </p>
        )}
      </div>
    </div>
  );
}
