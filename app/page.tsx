import type { Viewport } from "next";

import { ButtonMaker } from "@/components/button-maker";
import { Cta } from "@/components/cta";
import { Detector } from "@/components/detector";
import { Hero } from "@/components/hero";
import { BOAT_SCOPES, DEMO_REPO, appUrl } from "@/lib/config";

export const dynamic = "force-static";

// The browser's own chrome matches the sea at the top of this page.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2a44c2" },
    { media: "(prefers-color-scheme: dark)", color: "#13205a" },
  ],
};

const WHY: Record<string, string> = {
  "account.read": "who signed in",
  "sandbox.create": "start the sandbox",
  "sandbox.read": "see when it's ready",
  exec: "clone, install and start the repo",
  host: "publish its port on on.boat.dev",
  "sandbox.delete-own": "delete it, when they ask",
};


function Heading({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:items-end md:gap-14">
      <h2 className="max-w-[16ch] text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.05] font-medium tracking-[-0.025em]">{title}</h2>
      <p className="max-w-md text-[17px] leading-relaxed text-muted-foreground md:pb-1">{children}</p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Hero demoRepo={DEMO_REPO} />

      <section id="button" className="scroll-mt-4">
        <div className="mx-auto max-w-6xl px-6 pt-24 pb-20 md:pt-32">
          <Heading title="Put it in your README.">
            Paste your repo and copy the snippet. It works anywhere Markdown or HTML renders, and a coding agent can add
            it for you.
          </Heading>
          <div className="mt-12">
            <ButtonMaker origin={appUrl()} />
          </div>
        </div>
      </section>

      <section id="runs" className="scroll-mt-4">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Heading title="It works out how to run it.">
            Tick the files your repo has. The port is read from what the app actually opens, so it doesn&rsquo;t have to
            be 3000. For anything unusual, add a <span className="font-mono text-[0.9em] text-foreground">.run-on-boat.json</span>.
          </Heading>
          <div className="mt-12">
            <Detector />
          </div>
        </div>
      </section>

      <section id="access" className="scroll-mt-4">
        <div className="mx-auto max-w-6xl px-6 pt-20 pb-28 md:pb-32">
          <Heading title="It runs on their boat account, not yours.">
            Sign-in tokens stay encrypted on this server and never reach a URL, a log or the browser. Anyone can
            disconnect it in their boat dashboard, where it&rsquo;s listed as Launchpad.
          </Heading>

          <div className="mt-12 grid gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col justify-between gap-12 rounded-3xl bg-muted p-7 md:p-9 dark:bg-card">
              <p className="text-[clamp(3.25rem,6.4vw,5rem)] leading-[0.95] font-medium tracking-[-0.045em]">$0.018</p>
              <div>
                <p className="text-lg leading-snug">an hour for a small sandbox, billed by the second.</p>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  The person who clicks pays, it stops itself after an hour, and the repo owner pays nothing. A default
                  size is $0.036.
                </p>
              </div>
            </div>

            <div className="min-w-0 rounded-3xl bg-[oklch(0.16_0.02_266)] p-7 text-[oklch(0.93_0_0)] md:p-9 dark:bg-card">
              <p className="text-sm text-[oklch(0.72_0.02_266)]">What clicking the button asks boat for</p>
              <pre className="mt-5 overflow-x-auto font-mono text-[13.5px] leading-[1.9]">
                <span className="text-[oklch(0.72_0.02_266)]">GET</span> boat.dev/api/boat/oauth2/authorize{"\n"}
                {"  "}response_type=code{"\n"}
                {"  "}redirect_uri=run-on-boat.vercel.app/auth/callback{"\n"}
                {"  "}code_challenge_method=S256{"\n"}
                {"  "}scope=
                {BOAT_SCOPES.map((sc, i) => (
                  <span key={sc}>
                    {i === 0 ? "" : "        "}
                    <span className="text-[oklch(0.8_0.11_262)]">{sc.padEnd(19)}</span>
                    <span className="text-[oklch(0.6_0.02_266)]"># {WHY[sc]}</span>
                    {"\n"}
                  </span>
                ))}
              </pre>
              <p className="mt-5 text-sm leading-relaxed text-[oklch(0.72_0.02_266)]">
                Nothing for their secrets, their other sandboxes, or their agents. The sandbox starts with none of their
                keys or repos in it.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Cta origin={appUrl()} demoRepo={DEMO_REPO} />
    </>
  );
}
