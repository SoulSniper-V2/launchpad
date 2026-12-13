"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

// What the launcher does with a repo, worked out the same way lib/runner.ts
// does it: the first match in this order wins.

const FILES = [".run-on-boat.json", "package.json", "pnpm-lock.yaml", "Dockerfile", "compose.yaml", "index.html"] as const;
const SCRIPTS = ["dev", "build", "start"] as const;
type File = (typeof FILES)[number];
type Script = (typeof SCRIPTS)[number];

type Plan =
  | { ok: true; kind: string; install?: string; build?: string; start: string; port: string; used: File[] }
  | { ok: false; why: string; used: File[] };

function plan(files: Set<File>, scripts: Set<Script>): Plan {
  if (files.has(".run-on-boat.json")) {
    return {
      ok: true,
      kind: "config",
      install: "pnpm install",
      build: "pnpm build",
      start: "pnpm start",
      port: "3000, from the file",
      used: [".run-on-boat.json"],
    };
  }
  if (files.has("package.json")) {
    const pm = files.has("pnpm-lock.yaml") ? "pnpm" : "npm";
    const used: File[] = files.has("pnpm-lock.yaml") ? ["package.json", "pnpm-lock.yaml"] : ["package.json"];
    const install = pm === "pnpm" ? "pnpm install" : "npm install --no-audit --no-fund";
    if (scripts.has("dev")) return { ok: true, kind: "node", install, start: `${pm} run dev`, port: "Whatever it opens. PORT is 3000.", used };
    if (scripts.has("start"))
      return {
        ok: true,
        kind: "node",
        install,
        build: scripts.has("build") ? `${pm} run build` : undefined,
        start: `${pm} run start`,
        port: "Whatever it opens. PORT is 3000.",
        used,
      };
    return { ok: false, why: "package.json has no dev or start script. Add one, or add a .run-on-boat.json.", used };
  }
  if (files.has("Dockerfile"))
    return { ok: true, kind: "docker", build: "docker build -t rob-app .", start: "docker run -p $PORT:$PORT rob-app", port: "The one it EXPOSEs, else 8080", used: ["Dockerfile"] };
  if (files.has("compose.yaml"))
    return { ok: true, kind: "compose", start: "docker compose up --build", port: "The first one a service opens", used: ["compose.yaml"] };
  if (files.has("index.html"))
    return { ok: true, kind: "static", start: "python3 -m http.server 8080", port: "8080", used: ["index.html"] };
  return { ok: false, why: "Could not tell how to run this repo. Add a .run-on-boat.json.", used: [] };
}

function Chip({ on, ignored, onClick, children }: { on: boolean; ignored?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      title={ignored ? "Present, but something earlier in the order wins" : undefined}
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-md border px-2.5 font-mono text-xs transition-colors",
        on
          ? "border-primary/35 bg-primary/[0.07] text-foreground dark:bg-primary/10"
          : "border-dashed text-muted-foreground hover:border-solid hover:text-foreground",
        on && ignored && "text-muted-foreground line-through decoration-muted-foreground/50",
      )}
    >
      <span
        className={cn(
          "grid size-3.5 place-items-center rounded-[3px] border transition-colors",
          on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
        )}
      >
        {on && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      {children}
    </button>
  );
}

export function Detector() {
  const [files, setFiles] = useState<Set<File>>(new Set(["package.json", "pnpm-lock.yaml"]));
  const [scripts, setScripts] = useState<Set<Script>>(new Set(["dev", "build", "start"]));
  const toggle = <T,>(set: Set<T>, v: T) => {
    const n = new Set(set);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };
  const p = plan(files, scripts);

  const rows: [string, string | undefined][] = p.ok
    ? [
        ["Install", p.install],
        ["Build", p.build],
        ["Start", p.start],
        ["Port", p.port],
      ]
    : [];

  return (
    <div className="min-w-0 rounded-xl border bg-card">
      <div className="px-5 pt-5">
        <p className="text-xs text-muted-foreground">Files in the repo</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FILES.map((f) => (
            <Chip key={f} on={files.has(f)} ignored={files.has(f) && !p.used.includes(f)} onClick={() => setFiles(toggle(files, f))}>
              {f}
            </Chip>
          ))}
        </div>
        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none",
            files.has("package.json") ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <p className="mt-5 text-xs text-muted-foreground">Scripts in package.json</p>
            <div className="mt-3 flex flex-wrap gap-2 pb-0.5">
              {SCRIPTS.map((s) => (
                <Chip key={s} on={scripts.has(s)} onClick={() => setScripts(toggle(scripts, s))}>
                  {s}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t px-5 py-4" aria-live="polite">
        {p.ok ? (
          <>
            <p className="flex items-baseline gap-2 text-sm">
              <span className="text-muted-foreground">Runs it as</span>
              <span className="font-mono font-medium text-primary">{p.kind}</span>
            </p>
            <dl className="mt-3 divide-y">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-4 py-2 text-sm">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className={cn("min-w-0 break-words", v ? (k === "Port" ? "text-foreground" : "font-mono text-[13px] text-foreground") : "text-muted-foreground/60")}>
                    {v ?? "Nothing to do"}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="py-1 text-sm text-destructive">{p.why}</p>
        )}
      </div>
    </div>
  );
}
