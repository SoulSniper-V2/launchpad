import { CopyButton } from "@/components/button-maker";
import { PR_WORKFLOW_PATH } from "@/lib/pr-workflow";

// The "Try this PR" pitch: a pull request comment with the badge, as the
// GitHub Action leaves it, and the one line that installs the Action.
export function PrSection({ origin, demoRepo }: { origin: string; demoRepo: string }) {
  const install = `curl -fsSL --create-dirs -o ${PR_WORKFLOW_PATH} ${origin}/try-this-pr.yml`;
  const sha = "7c41e2a";
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0 rounded-3xl border bg-background p-5 md:p-10 dark:bg-card">
        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Make the header bigger</span> <span className="font-mono">#12</span>
        </div>
        <div className="mt-5 flex gap-3">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-background" aria-hidden>
            <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
              <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0Zm-1.5 4.5v7l5-3.5-5-3.5Z" />
            </svg>
          </span>
          <div className="min-w-0 flex-1 overflow-hidden rounded-lg border">
            <div className="border-b bg-muted/60 px-4 py-2 text-[13px] text-muted-foreground">
              <span className="font-medium text-foreground">github-actions</span> commented
            </div>
            <div className="px-4 py-4">
              <a href={`/run?repo=${demoRepo}`} aria-label="Try this PR (opens the demo)">
                <img src="/badge-pr.svg" alt="Try this PR" width={136} height={32} />
              </a>
              <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
                Runs <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12.5px] text-foreground">{sha}</code> in a fresh
                sandbox on your own boat or instabox account, live in about a minute. Nothing to check out.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-4 ml-11 font-mono text-xs text-muted-foreground">
          Pushed a commit? The badge moves to it.
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col overflow-hidden rounded-3xl border bg-background dark:bg-card">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
            <span className="truncate font-mono text-xs text-muted-foreground">{PR_WORKFLOW_PATH}</span>
            <CopyButton text={install} />
          </div>
          <pre className="px-4 py-4 font-mono text-[13px] leading-relaxed break-all whitespace-pre-wrap text-foreground/90">{install}</pre>
        </div>
        <p className="px-1 text-sm leading-relaxed text-muted-foreground">
          Run it at the root of your repo and commit the file. It only comments, and never runs the PR&rsquo;s code;
          on PRs from forks the link shows in the check&rsquo;s summary. Or link any PR by hand:{" "}
          <span className="font-mono text-[0.92em] whitespace-nowrap text-foreground">/run?repo=owner/name&amp;pr=12</span>.{" "}
          <a className="text-foreground underline underline-offset-4" href={`${origin}/try-this-pr.yml`}>
            Read the workflow
          </a>
          .
        </p>
      </div>
    </div>
  );
}
