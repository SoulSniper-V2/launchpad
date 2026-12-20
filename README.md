# Run on boat

[![Run on boat](https://run-on-boat.vercel.app/badge.svg)](https://run-on-boat.vercel.app/run?repo=SoulSniper-V2/run-on-boat-demo)

A "Deploy to Vercel"-style button for GitHub READMEs. Whoever clicks it signs in with [boat](https://boat.dev) or [instabox](https://instabox.sh), and the repo is cloned, started and published on a live URL, in a sandbox **on their own account**.

**Make a button:** [run-on-boat.vercel.app](https://run-on-boat.vercel.app)

```md
[![Run on boat](https://run-on-boat.vercel.app/badge.svg)](https://run-on-boat.vercel.app/run?repo=OWNER/REPO)
```

Add `&ref=branch-or-tag` to pin a branch or tag, or `&sha=<commit>` to pin an exact commit.

## Try this PR

[![Try this PR](https://run-on-boat.vercel.app/badge-pr.svg)](https://run-on-boat.vercel.app/#prs)

Every pull request can get its own button. It runs that PR's exact commit, live, so reviewers see the change without checking out the branch:

```bash
curl -fsSL --create-dirs -o .github/workflows/try-this-pr.yml https://run-on-boat.vercel.app/try-this-pr.yml
```

Commit that file. On each PR a GitHub Action comments a **Try this PR** badge pinned to the head commit, and moves it on every push. It never checks out or runs the PR's code. It uses the plain `pull_request` event (GitHub restricts `pull_request_target` on public repos), so on PRs from forks, whose token is read-only, the link shows in the check's summary instead of a comment. Or link a PR by hand: `/run?repo=owner/name&pr=12`, optionally with `&sha=<commit>`. The launch page shows the repo, PR and commit it runs; the [demo app](https://github.com/SoulSniper-V2/run-on-boat-demo) prints its commit too.

**Or ask a coding agent:** paste `Add a Run on boat button to this repo's README. Follow https://run-on-boat.vercel.app/skill.md` into Claude Code, Codex or boat's own agent. [skill.md](public/skill.md) tells it how to add the button and check the repo will start.

## What happens when someone clicks it

1. `/run?repo=owner/name` shows the repo and **Sign in with boat** / **Sign in with instabox** (OAuth 2 with PKCE).
2. They click **Launch**. A sandbox is created on *their* account, and they pay for its compute (instabox's free plan runs one at no cost). It gets none of their secrets, credentials or account access (`noEnv` on boat; no Secrets on instabox). It stops by itself after 1 hour on boat, and is deleted after 1 hour on instabox.
3. A small launcher script runs inside the sandbox. It clones the repo, works out how to run it, installs, builds, starts it, and watches which port it listens on.
4. That port is published (boat's `host` API, or an instabox port at an unguessable address), and the page shows the live URL, the app itself in a preview, the log, and a link to the sandbox in the provider's dashboard.

## What it can run

| Repo has | It runs |
| - | - |
| `.run-on-boat.json` | what the file says (see below) |
| `package.json` | `dev`, else `start` (after `build` if present), else `build` + `preview`. npm, pnpm, yarn or bun, picked from `packageManager` or the lockfile. `.nvmrc` / `.node-version` are respected. |
| `Dockerfile` | `docker build` + `docker run`, on the port it `EXPOSE`s |
| `docker-compose.yml` / `compose.yaml` | `docker compose up --build` |
| `index.html` | a static file server |

The port is detected from what the app's own processes listen on, so it does not have to be 3000. On boat, apps that listen on `localhost` only (Vite's default) are relayed. `PORT`, `HOST=0.0.0.0` and the Vite / CRA allowed-host variables are set for you. If the sandbox lacks `jq`, `git` or Node, the launcher installs them first.

### `.run-on-boat.json` (optional)

```json
{
  "cwd": "web",
  "install": "pnpm install",
  "build": "pnpm build",
  "start": "pnpm start",
  "port": 3000,
  "node": "22",
  "env": { "NODE_ENV": "production" }
}
```

Every field is optional. `start` skips detection. `env` is for plain settings only: the file is public.

## Permissions it asks for

**boat:** `account.read`, `sandbox.create`, `sandbox.read`, `exec`, `host`, `sandbox.delete-own`. Nothing else: it cannot read your other sandboxes' files, touch billing, or create API keys. Disconnect it any time in the boat dashboard under **OAuth apps** (it is listed as *Launchpad*).

**instabox:** `machines:read`, `machines:write`, `machines:delete`, in the one workspace you pick. Nothing for Secrets, snapshots, billing or keys. instabox's scopes are broader than boat's, so it only ever touches the sandboxes it created. Revoke it any time in the instabox dashboard (also listed as *Launchpad*).

## Security

- The authorization code is exchanged on the server. Access and rotating refresh tokens are stored only on the server, sealed with AES-256-GCM, in Postgres. They never go in a URL, a log, or the browser. The browser gets only an opaque, httpOnly session cookie.
- Refreshes happen under a lock, so two requests never rotate the same refresh token in parallel. instabox refresh tokens are never retried, since a second use revokes the grant.
- The instabox callback checks `iss` (RFC 9207) before trading the code.
- `repo` and `ref` are checked against a strict character set before they reach the launcher.
- State-changing requests check the `Origin`. The OAuth `state` is bound to the browser with a short-lived cookie.
- Signing out revokes the refresh token.

## Run it yourself

```bash
npm install
cp .env.example .env.local   # fill it in
npm run dev
```

You need an OAuth app for each provider you want (a server app needs an `https` redirect URI, so test sign-in on a deployment or through an https tunnel). For boat (its name cannot contain "boat"), set `BOAT_CLIENT_ID` and `BOAT_CLIENT_SECRET`:

```bash
boat app create "Launchpad" --redirect-uri https://YOUR-DOMAIN/auth/callback
```

For instabox, make a confidential app in the dashboard under **OAuth apps** with the redirect URI `https://YOUR-DOMAIN/auth/instabox/callback` and the scopes `machines:read`, `machines:write` and `machines:delete`, then set `INSTABOX_CLIENT_ID` and `INSTABOX_CLIENT_SECRET`. Either provider can be left out.

and a Postgres database (`DATABASE_URL`; Neon's free tier works). The one table it needs is created on first use.

```bash
npm test         # unit tests
npm run build
```

## License

MIT. Built by [@be_arsh](https://x.com/be_arsh) ([SoulSniper-V2](https://github.com/SoulSniper-V2)). An independent project, not made by boat or instabox.
