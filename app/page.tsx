import { ButtonMaker } from "@/components/button-maker";
import { Cta } from "@/components/cta";
import { Detector } from "@/components/detector";
import { Hero } from "@/components/hero";
import { LaunchWindow } from "@/components/launch-window";
import { PrSection } from "@/components/pr-section";
import { BOAT_SCOPES, DEMO_REPO, INSTABOX_SCOPES, appUrl } from "@/lib/config";

export const dynamic = "force-static";

const WHY: Record<string, string> = {
  "account.read": "who signed in",
  "sandbox.create": "start the sandbox",
  "sandbox.read": "see when it's ready",
  exec: "clone, install and start the repo",
  host: "publish its port on on.boat.dev",
  "sandbox.delete-own": "delete it, when they ask",
  "machines:read": "see when it's ready",
  "machines:write": "start it, run the repo, publish its port",
  "machines:delete": "delete it, when they ask",
};

const h2 = "max-w-[16ch] text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.05] font-medium tracking-[-0.035em]";

function Heading({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:items-end md:gap-14">
      <h2 className={h2}>{title}</h2>
      <p className="max-w-md text-[17px] leading-relaxed text-muted-foreground md:pb-1">{children}</p>
    </div>
  );
}

function Request({ url, redirect, scopes }: { url: string; redirect: string; scopes: readonly string[] }) {
  return (
    <pre className="mt-5 overflow-x-auto font-mono text-[13.5px] leading-[1.9] text-white/90">
      <span className="text-white/50">GET</span> {url}
      {"\n"}
      {"  "}response_type=code{"\n"}
      {"  "}redirect_uri={redirect}
      {"\n"}
      {"  "}code_challenge_method=S256{"\n"}
      {"  "}scope=
      {scopes.map((sc, i) => (
        <span key={sc}>
          {i === 0 ? "" : "        "}
          <span className="text-[oklch(0.8_0.11_258)] instabox:text-white">{sc.padEnd(19)}</span>
          <span className="text-white/40"># {WHY[sc]}</span>
          {"\n"}
        </span>
      ))}
    </pre>
  );
}

export default function Home() {
  return (
    <>
      <Hero demoRepo={DEMO_REPO} />

      <section id="how" className="scroll-mt-4 border-t">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center md:gap-16 md:py-32">
          <div>
            <h2 className={h2}>From a click to a live URL.</h2>
            <p className="mt-5 max-w-sm text-[17px] leading-relaxed text-muted-foreground">
              This is the demo repo, start to finish, in about four seconds. After signing in, the person who clicked
              doesn&rsquo;t do anything else.
            </p>
          </div>
          <LaunchWindow className="min-w-0" />
        </div>
      </section>

      <section id="button" className="scroll-mt-4 border-t bg-muted/60">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
          <Heading title="Put it in your README.">
            Paste your repo and copy the snippet. It works anywhere Markdown or HTML renders, and a coding agent can add
            it for you.
          </Heading>
          <div className="mt-12">
            <ButtonMaker origin={appUrl()} />
          </div>
        </div>
      </section>

      <section id="prs" className="scroll-mt-4 border-t">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
          <Heading title="And one for every pull request.">
            A GitHub Action puts a Try this PR badge on each pull request, pinned to its latest commit. Reviewers click
            it and see the change running live, without checking out the branch.
          </Heading>
          <div className="mt-12">
            <PrSection origin={appUrl()} demoRepo={DEMO_REPO} />
          </div>
        </div>
      </section>

      <section id="runs" className="scroll-mt-4 border-t bg-muted/60">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
          <Heading title="It works out how to run it.">
            Change the files below to see what it would do. The port is read from what the app actually opens, so it
            doesn&rsquo;t have to be 3000. For anything unusual, add a{" "}
            <span className="font-mono text-[0.9em] text-foreground">.run-on-boat.json</span>.
          </Heading>
          <div className="mt-12">
            <Detector />
          </div>
        </div>
      </section>

      <section id="access" className="scroll-mt-4 border-t">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16 md:py-32">
          <div>
            <h2 className={h2}>It runs on their account, not yours.</h2>
            <p className="mt-5 max-w-sm text-[17px] leading-relaxed text-muted-foreground">
              The person who clicks pays, if anything: nothing on instabox&rsquo;s free plan, or $0.018 an hour for a
              small boat sandbox, billed by the second. Either way it stops itself after an hour.
            </p>
            <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-muted-foreground">
              Their sign-in stays encrypted on this server and never reaches a URL, a log or the browser.
            </p>
          </div>

          {/* The panel shows the request for whichever provider the page is set to. */}
          <div className="min-w-0 rounded-2xl bg-[oklch(0.2_0.05_266)] p-6 text-white shadow-[0_30px_60px_-34px_oklch(0.2_0.1_266/0.7)] instabox:bg-[oklch(0.18_0_0)] instabox:shadow-[0_30px_60px_-34px_oklch(0_0_0/0.6)] md:p-8 dark:bg-card dark:shadow-[0_0_0_1px_var(--border)]">
            <div className="boat:hidden">
              <p className="text-[15px] text-white/60">What clicking the button asks instabox for</p>
              <Request
                url="api.instabox.sh/oauth/authorize"
                redirect="trylaunchpad.vercel.app/auth/instabox/callback"
                scopes={INSTABOX_SCOPES}
              />
              <p className="mt-5 text-[15px] leading-relaxed text-white/60">
                instabox&rsquo;s scopes are broad, so the limits live in the sandbox instead: none of their secrets or
                vault go in, and it is deleted after an hour. instabox lists it as Launchpad.
              </p>
            </div>
            <div className="instabox:hidden">
              <p className="text-[15px] text-white/60">What clicking the button asks boat for</p>
              <Request url="boat.dev/api/boat/oauth2/authorize" redirect="trylaunchpad.vercel.app/auth/callback" scopes={BOAT_SCOPES} />
              <p className="mt-5 text-[15px] leading-relaxed text-white/60">
                Nothing for their secrets, their other sandboxes or their agents. They can disconnect it any time; boat
                lists it as Launchpad.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Cta origin={appUrl()} demoRepo={DEMO_REPO} />
    </>
  );
}
