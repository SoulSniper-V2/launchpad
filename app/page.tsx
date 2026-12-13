import { Check, X } from "lucide-react";

import { Cta } from "@/components/cta";
import { Detector } from "@/components/detector";
import { Hero } from "@/components/hero";
import { Replay } from "@/components/replay";
import { BOAT_SCOPES, DEMO_REPO, appUrl } from "@/lib/config";

export const dynamic = "force-static";

const WHY: Record<string, string> = {
  "account.read": "Know who signed in.",
  "sandbox.create": "Start the sandbox, on your account.",
  "sandbox.read": "See when it is ready.",
  exec: "Clone, install and start the repo inside it.",
  host: "Publish the app's port on an on.boat.dev URL.",
  "sandbox.delete-own": "Delete a sandbox it started, when you ask it to.",
};

const CANT = [
  "Pass their secrets, keys or private repos into the sandbox. It starts with none.",
  "Delete a sandbox it didn't start.",
  "Prompt an agent or spend their AI credits.",
];

const CONFIG = `{
  "cwd": "web",
  "install": "pnpm install",
  "build": "pnpm build",
  "start": "pnpm start",
  "port": 3000,
  "node": "22",
  "env": { "NODE_ENV": "production" }
}`;

const code = "font-mono text-[0.9em] text-foreground";

/** Just enough colour for a small JSON file: keys plain, values in ink. */
function Json({ src }: { src: string }) {
  return (
    <>
      {src.split(/("[^"]*"\s*:|"[^"]*"|\b\d+\b)/).map((part, i) =>
        /^"[^"]*"\s*:$/.test(part) ? (
          <span key={i} className="text-foreground">{part}</span>
        ) : /^("[^"]*"|\d+)$/.test(part) ? (
          <span key={i} className="text-primary">{part}</span>
        ) : (
          <span key={i} className="text-muted-foreground">{part}</span>
        ),
      )}
    </>
  );
}

export default function Home() {
  return (
    <>
      <Hero origin={appUrl()} demoRepo={DEMO_REPO} />

      <section id="how" className="scroll-mt-6 border-t">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-20">
          <div className="max-w-xl">
            <h2 className="text-3xl font-medium tracking-[-0.025em]">From a click to a live URL</h2>
            <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">
              Here is the demo repo, start to finish. The person who clicks does nothing after signing in.
            </p>
          </div>
          <div className="mt-12">
            <Replay />
          </div>
        </div>
      </section>

      <section id="runs" className="scroll-mt-6 border-t bg-muted/50">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-20">
          <div className="grid gap-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
            <div>
              <h2 className="text-3xl font-medium tracking-[-0.025em]">What it runs</h2>
              <p className="mt-3 max-w-sm leading-relaxed text-pretty text-muted-foreground">
                Tick the files your repo has. The launcher checks them in this order and the first one wins.
              </p>
              <p className="mt-4 max-w-sm leading-relaxed text-pretty text-muted-foreground">
                The port is read from what the app actually listens on, and apps that only listen on localhost are
                relayed. Yarn, bun and <span className={code}>.nvmrc</span> are picked up too.
              </p>
            </div>
            <Detector />
          </div>

          <div id="config" className="mt-20 grid scroll-mt-6 gap-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
            <div>
              <h3 className="text-xl font-medium tracking-[-0.02em]">When the defaults are wrong</h3>
              <p className="mt-3 max-w-sm leading-relaxed text-pretty text-muted-foreground">
                Add <span className={code}>.run-on-boat.json</span> to the root of the repo, for a monorepo or an app
                that needs a particular command. Every field is optional.
              </p>
              <ul className="mt-5 max-w-sm space-y-2 leading-relaxed text-muted-foreground">
                <li><span className={code}>cwd</span> runs everything in a subfolder.</li>
                <li>With <span className={code}>start</span> set, detection is skipped.</li>
                <li><span className={code}>port</span> sets <span className={code}>PORT</span>; <span className={code}>node</span> picks a Node version.</li>
                <li><span className={code}>env</span> is for plain settings, not secrets: the file is public.</li>
              </ul>
            </div>
            <pre className="min-w-0 self-start overflow-x-auto rounded-xl border bg-card px-5 py-5 font-mono text-[13px] leading-[1.85]">
              <span className="mb-3 block font-sans text-xs text-muted-foreground">.run-on-boat.json</span>
              <Json src={CONFIG} />
            </pre>
          </div>
        </div>
      </section>

      <section className="border-t">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
          <div>
            <h2 className="text-3xl font-medium tracking-[-0.025em]">Their account, their sandbox</h2>
            <p className="mt-3 max-w-sm leading-relaxed text-pretty text-muted-foreground">
              Whoever clicks pays for their own sandbox, $0.018 an hour for a small one, and it stops itself after an
              hour. You pay nothing.
            </p>
            <p className="mt-4 max-w-sm leading-relaxed text-pretty text-muted-foreground">
              Sign-in tokens stay encrypted on this server and never reach a URL, a log or the browser. It shows up as
              Launchpad in their boat dashboard, where they can disconnect it.
            </p>
          </div>
          <div className="min-w-0 rounded-xl border bg-card">
            <p className="px-5 pt-5 text-sm font-medium">What Launchpad can do</p>
            <dl className="mt-2 px-5">
              {BOAT_SCOPES.map((s) => (
                <div key={s} className="grid grid-cols-[1rem_1fr] gap-x-3 border-b py-3 last:border-b-0 sm:grid-cols-[1rem_10rem_1fr]">
                  <Check className="mt-1 size-4 text-ok" aria-hidden />
                  <dt className="font-mono text-[13px] leading-6 text-foreground">{s}</dt>
                  <dd className="col-start-2 text-sm leading-6 text-muted-foreground sm:col-start-3">{WHY[s]}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t bg-muted/40 px-5 py-4 dark:bg-background/40">
              <p className="text-sm font-medium">What it can&rsquo;t</p>
              <ul className="mt-2">
                {CANT.map((c) => (
                  <li key={c} className="grid grid-cols-[1rem_1fr] gap-x-3 py-1.5 text-sm leading-6 text-muted-foreground">
                    <X className="mt-1 size-4 text-muted-foreground/70" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <Cta />
    </>
  );
}
