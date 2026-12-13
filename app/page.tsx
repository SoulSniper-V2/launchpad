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
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-[-0.03em]">From a click to a live URL</h2>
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
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="grid gap-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.03em]">What it runs</h2>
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
              <h3 className="text-xl font-semibold tracking-[-0.02em]">When the defaults are wrong</h3>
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
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-2 md:gap-16 md:py-28">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.03em]">Their account, their sandbox</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              The person who clicks pays for the sandbox they start: on boat a small one is $0.018 an hour, billed by
              the second, and it stops itself after an hour. You, the repo owner, pay nothing.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Sign-in tokens stay on this app&rsquo;s server, encrypted. They never go in a URL, a log or the browser.
              Anyone can disconnect it in the boat dashboard under OAuth apps, where it is listed as Launchpad.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">What it asks boat for, and why</h3>
            <dl className="mt-4 divide-y border-y">
              {BOAT_SCOPES.map((s) => (
                <div key={s} className="grid gap-1 py-3.5 sm:grid-cols-[10.5rem_1fr] sm:gap-6">
                  <dt className="font-mono text-sm text-foreground">{s}</dt>
                  <dd className="text-muted-foreground">{WHY[s]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <Cta />
    </>
  );
}
