"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

// The launch page, running the demo repo, at the speed you'd want it to
// run. The log lines are the launcher's real output for that repo.

type Kind = "step" | "cmd" | "dim" | "ok";
const LINES: { at: number; t: string; k?: Kind }[] = [
  { at: 650, t: "==> Cloning github.com/SoulSniper-V2/run-on-boat-demo", k: "step" },
  { at: 800, t: "Cloning into '/home/user/app'...", k: "dim" },
  { at: 1150, t: "==> Working out how to run it", k: "step" },
  { at: 1300, t: "Kind: node" },
  { at: 1380, t: "Start: npm run dev" },
  { at: 1700, t: "==> Installing dependencies", k: "step" },
  { at: 1850, t: "$ npm install --no-audit --no-fund", k: "cmd" },
  { at: 2450, t: "up to date in 392ms", k: "dim" },
  { at: 2700, t: "==> Starting: npm run dev", k: "step" },
  { at: 2850, t: "> node server.js", k: "dim" },
  { at: 3150, t: "Listening on http://0.0.0.0:3000" },
  { at: 3450, t: "==> Listening on port 3000", k: "ok" },
];
const PHASES = [
  { at: 0, bar: 0, status: "Starting the sandbox" },
  { at: 650, bar: 1, status: "Cloning" },
  { at: 1700, bar: 2, status: "Installing" },
  { at: 2700, bar: 4, status: "Starting" },
  { at: 3800, bar: 6, status: "Live" },
];
const END = 3800;
const BAR = ["Sandbox", "Clone", "Install", "Build", "Start", "Live"];

const tone: Record<Kind, string> = {
  step: "text-primary",
  ok: "text-ok",
  cmd: "text-foreground",
  dim: "text-muted-foreground",
};

export function LaunchWindow({ className }: { className?: string }) {
  // Server and no-JS render the finished run, so a still frame is never empty.
  const [ms, setMs] = useState(END);
  // 0 = not seen yet; each replay counts up.
  const [run, setRun] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const origin = useRef(0);

  const replay = useCallback(() => setRun((r) => r + 1), []);

  // The run starts the first time the window is mostly on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setMs(0);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setRun((r) => (r === 0 ? 1 : r));
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (run === 0) return;
    let raf = 0;
    setMs(0);
    const start = setTimeout(() => {
      origin.current = performance.now();
      const tick = () => {
        const t = performance.now() - origin.current;
        setMs(Math.min(t, END));
        if (t < END) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, 250);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [run]);

  const phase = [...PHASES].reverse().find((p) => ms >= p.at) ?? PHASES[0];
  const live = ms >= END;
  const lines = LINES.filter((l) => l.at <= ms);

  return (
    <div
      ref={root}
      className={cn(
        "overflow-hidden rounded-2xl bg-card text-card-foreground shadow-[0_0_0_1px_var(--border),0_30px_60px_-34px_color-mix(in_oklch,var(--primary)_40%,transparent)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_40px_80px_-30px_rgb(0_0_0/0.7)]",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <img src="https://avatars.githubusercontent.com/SoulSniper-V2?s=64" alt="" width={28} height={28} className="size-7 rounded-full bg-muted" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm text-muted-foreground">SoulSniper-V2</p>
          <p className="truncate font-medium">run-on-boat-demo</p>
        </div>
        <span
          className={cn(
            "ml-auto inline-flex h-7 shrink-0 items-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors duration-300",
            live ? "bg-ok/12 text-ok" : "bg-primary/10 text-primary",
          )}
        >
          <span className={cn("size-1.5 rounded-full", live ? "bg-ok" : "animate-pulse bg-primary motion-reduce:animate-none")} />
          {phase.status}
        </span>
      </div>

      <ol className="grid grid-cols-6 gap-1 px-5 pt-4 sm:gap-1.5" aria-label="Progress">
        {BAR.map((b, i) => {
          const done = i < phase.bar || live;
          const here = i === phase.bar && !live;
          return (
            <li key={b} className="min-w-0">
              <div className={cn("h-1 overflow-hidden rounded-full bg-border transition-colors duration-300", done && "bg-primary")}>
                {here && <div className="h-full w-1/2 animate-pulse rounded-full bg-primary/70 motion-reduce:animate-none" />}
              </div>
              <p className={cn("mt-1.5 hidden text-xs whitespace-nowrap sm:block", done || here ? "text-foreground" : "text-muted-foreground")}>{b}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 h-[17.5rem] overflow-hidden border-y bg-muted/60 px-5 py-3.5 font-mono text-[12.5px] leading-[1.75] dark:bg-background/50">
        <div className="flex h-full flex-col justify-start">
          {lines.map((l) => (
            <div key={l.at} className={cn("truncate", l.k ? tone[l.k] : "text-foreground/85")}>
              {l.t}
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-h-[3.75rem] items-center gap-3 px-5 py-3">
        {live ? (
          <>
            <span className="min-w-0 truncate font-mono text-[13px]">
              <span className="boat:hidden">https://3000-k7q2xw9fm4.instabox.tech</span>
              <span className="instabox:hidden">https://swift-otter-9021-3000.on.boat.dev</span>
            </span>
            <span className="ml-auto inline-flex h-8 shrink-0 items-center rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground">
              Open the app
            </span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">The link shows up once the app is listening.</span>
        )}
        <button
          type="button"
          onClick={replay}
          aria-label="Replay the launch"
          className={cn(!live && "ml-auto", "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground")}
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
