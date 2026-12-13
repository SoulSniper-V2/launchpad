import type { Viewport } from "next";
import Image from "next/image";

import { ButtonMaker } from "@/components/button-maker";
import { Cta } from "@/components/cta";
import { Detector } from "@/components/detector";
import { Hero } from "@/components/hero";
import { BOAT_SCOPES, DEMO_REPO, appUrl } from "@/lib/config";
import dock from "@/public/sea/dock.jpg";

export const dynamic = "force-static";

// The browser's own chrome matches the sea at the top of this page.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1c3a6e" },
    { media: "(prefers-color-scheme: dark)", color: "#1c3a6e" },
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
      <h2 className="font-display max-w-[15ch] text-[clamp(2.25rem,4.2vw,3.4rem)] leading-[1.02] tracking-[-0.02em] text-balance">{title}</h2>
      <p className="max-w-md text-[17px] leading-relaxed text-muted-foreground md:pb-1">{children}</p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Hero demoRepo={DEMO_REPO} />

      <section id="button" className="scroll-mt-4">
        <div className="mx-auto max-w-6xl px-6 pt-24 pb-20 md:pt-28 md:pb-24">
          <Heading title="Put it in your README.">
            Paste your repo and copy the snippet. It works anywhere Markdown or HTML renders, and a coding agent can add
            it for you.
          </Heading>
          <div className="mt-12">
            <ButtonMaker origin={appUrl()} />
          </div>
        </div>
      </section>

      <section id="access" className="relative isolate scroll-mt-4 overflow-hidden bg-[#183768] text-white">
        <Image src={dock} alt="" placeholder="blur" sizes="100vw" className="absolute inset-0 -z-10 size-full object-cover object-[0%_40%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(8_16_52/0)_25%,rgb(8_16_52/0.55)_45%,rgb(8_16_52/0.4))]" />
        <div className="mx-auto grid max-w-6xl gap-10 px-6 pt-72 pb-24 md:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)] md:py-32">
          <div aria-hidden className="hidden md:block" />
          <div className="grid min-w-0 gap-10">
          <div>
            <h2 className="font-display max-w-[16ch] text-[clamp(2.25rem,4.2vw,3.4rem)] leading-[1.02] tracking-[-0.02em] text-balance">
              It runs on their boat account, not yours.
            </h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/90">
              The person who clicks pays: $0.018 an hour for a small sandbox, billed by the second, and it stops itself
              after an hour. Their sign-in stays encrypted on this server and never reaches a URL, a log or the
              browser.
            </p>
          </div>

          <div className="min-w-0 rounded-2xl bg-[rgb(5_10_34/0.78)] p-6 ring-1 ring-white/10 backdrop-blur-xl md:p-8">
            <p className="text-[15px] text-white/65">What clicking the button asks boat for</p>
            <pre className="mt-5 overflow-x-auto font-mono text-[13.5px] leading-[1.9] text-white/90">
              <span className="text-white/55">GET</span> boat.dev/api/boat/oauth2/authorize{"\n"}
              {"  "}response_type=code{"\n"}
              {"  "}redirect_uri=run-on-boat.vercel.app/auth/callback{"\n"}
              {"  "}code_challenge_method=S256{"\n"}
              {"  "}scope=
              {BOAT_SCOPES.map((sc, i) => (
                <span key={sc}>
                  {i === 0 ? "" : "        "}
                  <span className="text-[oklch(0.82_0.1_250)]">{sc.padEnd(19)}</span>
                  <span className="text-white/45"># {WHY[sc]}</span>
                  {"\n"}
                </span>
              ))}
            </pre>
            <p className="mt-5 text-[15px] leading-relaxed text-white/65">
              Nothing for their secrets, their other sandboxes or their agents. They can disconnect it any time; boat
              lists it as Launchpad.
            </p>
          </div>
          </div>
        </div>
      </section>

      <section id="runs" className="scroll-mt-4">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
          <Heading title="It works out how to run it.">
            Change the files below to see what it would do. The port is read from what the app actually opens, so it doesn&rsquo;t have to
            be 3000. For anything unusual, add a <span className="font-mono text-[0.9em] text-foreground">.run-on-boat.json</span>.
          </Heading>
          <div className="mt-12">
            <Detector />
          </div>
        </div>
      </section>

      <Cta origin={appUrl()} demoRepo={DEMO_REPO} />
    </>
  );
}
