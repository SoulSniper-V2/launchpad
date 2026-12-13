"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

// A replay of the launcher running the demo repo, with the launch page's own
// progress bar on top. The log lines are the launcher's real output.

type Kind = "step" | "cmd" | "dim" | "ok" | undefined;
const LINES: { at: number; t: string; k?: Kind }[] = [
  { at: 3200, t: "==> Cloning github.com/SoulSniper-V2/run-on-boat-demo", k: "step" },
  { at: 3550, t: "Cloning into '/home/user/app'...", k: "dim" },
  { at: 4300, t: "==> Working out how to run it", k: "step" },
  { at: 4600, t: "Kind: node" },
  { at: 4780, t: "Start: npm run dev" },
  { at: 5400, t: "==> Installing dependencies", k: "step" },
  { at: 5650, t: "$ npm install --no-audit --no-fund", k: "cmd" },
  { at: 6500, t: "up to date in 392ms", k: "dim" },
  { at: 7100, t: "==> Starting: npm run dev", k: "step" },
  { at: 7400, t: "> node server.js", k: "dim" },
  { at: 7950, t: "Listening on http://0.0.0.0:3000" },
  { at: 8500, t: "==> Listening on port 3000", k: "ok" },
];

const STAGES = [
  { at: 0, title: "Sign in", body: "They sign in with boat and allow what this app asks for. Nobody pastes an API key.", status: "Signing in with boat" },
  { at: 1500, title: "Sandbox", body: "A sandbox starts on their account, with none of their secrets in it. It stops itself after an hour.", status: "Starting the sandbox" },
  { at: 3200, title: "Clone", body: "Your repo is cloned and the launcher works out how to run it.", status: "Cloning the repo" },
  { at: 5400, title: "Install", body: "Dependencies are installed, and the app is built if it needs to be.", status: "Installing dependencies" },
  { at: 7100, title: "Start", body: "The app starts and the launcher watches which port it opens. It doesn't have to be 3000.", status: "Starting the app" },
  { at: 9200, title: "Live", body: "The port is published on on.boat.dev. They get the link, the log, and the sandbox in their dashboard.", status: "Live" },
] as const;
const END = 9200;

// The launch page's bar: Sandbox, Clone, Install, Build, Start, Live.
const BAR = ["Sandbox", "Clone", "Install", "Build", "Start", "Live"] as const;
const barIndex = (stage: number) => [0, 0, 1, 2, 4, 5][stage];

const tone: Record<string, string> = {
  step: "font-medium text-primary",
  ok: "font-medium text-ok",
  cmd: "text-foreground",
  dim: "text-muted-foreground",
};

export function Replay() {
  const root = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const [ms, setMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const origin = useRef(0);

  const play = useCallback((from = 0) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMs(END);
      return;
    }
    origin.current = performance.now() - from;
    setMs(from);
    setPlaying(true);
  }, []);

  // Start once the replay is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMs(END);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          play(0);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now() - origin.current;
      setMs(Math.min(t, END));
      if (t >= END) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const lines = LINES.filter((l) => l.at <= ms);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  let stage = 0;
  STAGES.forEach((s, i) => {
    if (ms >= s.at) stage = i;
  });
  const live = ms >= END;
  const bar = barIndex(stage);

  return (
    <div ref={root} className="grid gap-10 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
      <ol className="self-center">
        {STAGES.map((s, i) => {
          const here = i === stage;
          const past = i < stage || live;
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => play(s.at)}
                aria-current={here ? "step" : undefined}
                className={cn(
                  "group grid w-full grid-cols-[2rem_1fr] border-l-2 py-2.5 pl-4 text-left transition-colors",
                  here || past ? "border-primary" : "border-border hover:border-muted-foreground/40",
                )}
              >
                <span className={cn("font-mono text-xs leading-6 tabular-nums", here ? "text-primary" : "text-muted-foreground")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className={cn("block font-medium transition-colors", here || past ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                    {s.title}
                  </span>
                  <span
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none",
                      here ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <span className="overflow-hidden">
                      <span className="block pt-1 pb-0.5 leading-relaxed text-pretty text-muted-foreground">{s.body}</span>
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <figure className="order-first min-w-0 self-center md:order-none">
        <div className="overflow-hidden rounded-xl border bg-card shadow-[0_1px_0_rgb(0_0_0/0.03),0_24px_48px_-28px_color-mix(in_oklch,var(--primary)_40%,transparent)]">
          <div className="flex items-center justify-between gap-4 px-5 pt-4">
            <p className="flex min-w-0 items-center gap-2.5 text-sm">
              <span className="relative flex size-2 shrink-0">
                {!live && <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />}
                <span className={cn("relative size-2 rounded-full", live ? "bg-ok" : "bg-primary")} />
              </span>
              <span className="truncate font-medium">{STAGES[stage].status}</span>
            </p>
            <button
              type="button"
              onClick={() => play(0)}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Replay
            </button>
          </div>

          <ol className="grid grid-cols-6 gap-1.5 px-5 pt-4" aria-label="Progress">
            {BAR.map((b, i) => {
              const done = i < bar || live || (b === "Build" && bar > 3);
              const here = i === bar && !live;
              return (
                <li key={b} className="min-w-0">
                  <div className={cn("h-1 overflow-hidden rounded-full bg-border transition-colors duration-300", done && "bg-primary")}>
                    {here && <div className="h-full w-1/2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-primary/70 motion-reduce:animate-none" />}
                  </div>
                  <p className={cn("mt-1.5 truncate text-[11px]", done || here ? "text-foreground" : "text-muted-foreground")}>{b}</p>
                </li>
              );
            })}
          </ol>

          <div
            ref={logRef}
            className="mt-4 h-[17.5rem] overflow-y-auto border-t bg-muted/40 px-5 py-4 font-mono text-[12.5px] leading-[1.8] [scrollbar-width:thin] dark:bg-background/40"
          >
            {lines.length === 0 ? (
              <p className="text-muted-foreground">The log starts once the sandbox is up.</p>
            ) : (
              lines.map((l) => (
                <div key={l.at} className={cn("animate-in fade-in slide-in-from-bottom-1 duration-300 whitespace-pre-wrap break-all", l.k ? tone[l.k] : "text-foreground/85")}>
                  {l.t}
                </div>
              ))
            )}
            {!live && lines.length > 0 && <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] animate-pulse bg-foreground/60 motion-reduce:animate-none" />}
          </div>

          <div className="flex min-h-14 items-center gap-3 border-t px-5 py-3 text-sm">
            {live ? (
              <>
                <span className="size-2 shrink-0 rounded-full bg-ok" />
                <span className="truncate font-mono text-[13px] text-foreground animate-in fade-in duration-500">
                  https://swift-otter-9021-3000.on.boat.dev
                </span>
                <span className="ml-auto hidden shrink-0 text-xs text-muted-foreground sm:block">Open the app</span>
              </>
            ) : (
              <span className="text-muted-foreground">The link shows up here once the app is listening.</span>
            )}
          </div>
        </div>
        <figcaption className="mt-3 text-xs text-muted-foreground">
          A replay of the launcher running the demo repo. Click a step to jump to it.
        </figcaption>
      </figure>
    </div>
  );
}
