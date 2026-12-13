"use client";

import { File as FileIcon } from "lucide-react";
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

const KIND: Record<string, string> = {
  config: "your config",
  node: "a Node app",
  docker: "a Docker image",
  compose: "a Compose stack",
  static: "a static site",
};

const CONFIG = `{
  "cwd": "web",
  "install": "pnpm install",
  "build": "pnpm build",
  "start": "pnpm start",
  "port": 3000
}`;

const SCRIPT_CMD: Record<Script, string> = { dev: "node --watch server.js", build: "tsc -p .", start: "node server.js" };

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
      ]
    : [];

  return (
    <div className="grid min-w-0 overflow-hidden rounded-3xl border bg-card md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* The repo, as a file list. Click a file to add or remove it. */}
      <div className="min-w-0 border-b md:border-r md:border-b-0">
        <div className="flex items-center justify-between border-b px-5 py-3.5 text-sm">
          <span className="font-medium">your-repo</span>
          <span className="text-muted-foreground">Click a file to add or remove it</span>
        </div>
        <ul>
          {FILES.map((f) => {
            const has = files.has(f);
            const used = p.used.includes(f);
            return (
              <li key={f} className="border-b last:border-b-0">
                <button
                  type="button"
                  aria-pressed={has}
                  onClick={() => setFiles(toggle(files, f))}
                  className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-[background-color] duration-150 hover:bg-muted/60 active:bg-muted"
                >
                  <FileIcon className={cn("size-4 shrink-0", has ? "text-muted-foreground" : "text-muted-foreground/40")} />
                  <span
                    className={cn(
                      "font-mono text-[13.5px] transition-colors",
                      has ? "text-foreground" : "text-muted-foreground/50 line-through decoration-muted-foreground/30",
                    )}
                  >
                    {f}
                  </span>
                  <span className={cn("ml-auto text-[13px]", used ? "text-primary" : "text-muted-foreground/70")}>
                    {used ? "Used" : has ? "" : "Not in repo"}
                  </span>
                </button>
                {f === "package.json" && has && (
                  <div className="bg-muted/50 px-5 pt-1 pb-3 font-mono text-[13px] leading-[1.9] dark:bg-background/40">
                    <span className="text-muted-foreground">&quot;scripts&quot;: {"{"}</span>
                    {SCRIPTS.map((sc) => {
                      const on = scripts.has(sc);
                      return (
                        <button
                          key={sc}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setScripts(toggle(scripts, sc))}
                          title={on ? "Click to remove" : "Click to add back"}
                          className={cn(
                            "block w-full pl-5 text-left transition-[color] duration-150",
                            on ? "text-foreground hover:text-destructive" : "text-muted-foreground/45 line-through hover:text-foreground",
                          )}
                        >
                          <span className="text-primary">&quot;{sc}&quot;</span>: &quot;{SCRIPT_CMD[sc]}&quot;,
                        </button>
                      );
                    })}
                    <span className="text-muted-foreground">{"}"}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex min-w-0 flex-col p-6 md:p-8" aria-live="polite">
        {p.ok ? (
          <>
            <p className="font-display text-[28px] leading-tight tracking-[-0.015em]">Runs it as {KIND[p.kind]}.</p>
            <dl className="mt-6 space-y-4">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className={cn("mt-1 font-mono text-[14px]", v ? "text-foreground" : "text-muted-foreground/60")}>
                    {v ? `$ ${v}` : "Nothing to do"}
                  </dd>
                </div>
              ))}
              <div>
                <dt className="text-sm text-muted-foreground">Port</dt>
                <dd className="mt-1 text-[15px]">{p.port}</dd>
              </div>
            </dl>
            {p.kind === "config" && (
              <pre className="mt-6 overflow-x-auto rounded-xl bg-muted px-4 py-3.5 font-mono text-[13px] leading-[1.7] text-foreground/90">
                {CONFIG}
              </pre>
            )}
            <p className="mt-auto pt-8 text-sm leading-relaxed text-muted-foreground">
              Checked top to bottom; the first match wins. Yarn, bun and <span className="font-mono text-[0.92em] text-foreground">.nvmrc</span> are picked up too.
            </p>
          </>
        ) : (
          <div className="grid flex-1 place-items-center px-6 py-10 text-center">
            <p className="max-w-xs text-[15px] text-destructive">{p.why}</p>
          </div>
        )}
      </div>
    </div>
  );
}
