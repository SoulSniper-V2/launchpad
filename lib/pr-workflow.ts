// The GitHub Action that puts a "Try this PR" badge on every pull request,
// pinned to the PR's head commit and updated on each push. It never checks
// out or runs the PR's code. It uses the plain pull_request event (GitHub
// restricts pull_request_target on public repos): a PR from a fork gets a
// read-only token, so there the link goes in the check's summary instead of
// a comment.

export const PR_WORKFLOW_PATH = ".github/workflows/try-this-pr.yml";

export function prWorkflow(origin: string): string {
  return `name: Try this PR

on:
  pull_request:
    types: [opened, reopened, synchronize]

permissions:
  pull-requests: write

jobs:
  badge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/github-script@v9
        with:
          script: |
            const pr = context.payload.pull_request;
            const { owner, repo } = context.repo;
            const sha = pr.head.sha;
            const url = \`${origin}/run?repo=\${owner}/\${repo}&pr=\${pr.number}&sha=\${sha}\`;
            const badge = \`[![Try this PR](${origin}/badge-pr.svg)](\${url})\`;
            const body = [
              "<!-- try-this-pr -->",
              badge,
              "",
              \`Runs \\\`\${sha.slice(0, 7)}\\\` in a fresh sandbox on your own boat or instabox account, live in about a minute. Nothing to check out.\`,
            ].join("\\n");
            await core.summary.addRaw(body).write();
            try {
              const comments = await github.paginate(github.rest.issues.listComments, { owner, repo, issue_number: pr.number });
              const mine = comments.find((c) => c.body?.includes("<!-- try-this-pr -->"));
              if (mine) await github.rest.issues.updateComment({ owner, repo, comment_id: mine.id, body });
              else await github.rest.issues.createComment({ owner, repo, issue_number: pr.number, body });
            } catch (e) {
              // A PR from a fork has a read-only token: the link stays in the summary.
              if (e.status !== 403) throw e;
              core.notice(\`Try this PR: \${url}\`);
            }
`;
}
