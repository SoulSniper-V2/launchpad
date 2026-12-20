<div align="center">

<img src="public/icon.svg" width="56" height="56" alt="">

# Launchpad

**A one-click run button for READMEs and pull requests.**<br>
Whoever clicks it gets your repo, or the exact commit of a PR, running live on a URL,<br>
in a sandbox on their own [instabox](https://instabox.sh) or [boat](https://boat.dev) account.

[![Run this repo](https://run-on-boat.vercel.app/badge.svg)](https://run-on-boat.vercel.app/run?repo=SoulSniper-V2/run-on-boat-demo)&nbsp;
[![Try this PR](https://run-on-boat.vercel.app/badge-pr.svg)](https://run-on-boat.vercel.app/run?repo=SoulSniper-V2/run-on-boat-demo&pr=1&sha=4b0429cda86563214e01afeeb90cdcb87a0a48d9)

[Website](https://run-on-boat.vercel.app) · [Make a button](https://run-on-boat.vercel.app/#button) · [Try this PR](#try-this-pr) · [For coding agents](https://run-on-boat.vercel.app/skill.md)

<br>

<a href="https://run-on-boat.vercel.app"><img src=".github/assets/hero.png" alt="Launchpad: let anyone run your repo in one click" width="900"></a>

</div>

<br>

## Add the button

```md
[![Run this repo](https://run-on-boat.vercel.app/badge.svg)](https://run-on-boat.vercel.app/run?repo=OWNER/REPO)
```

Add `&ref=branch-or-tag` to pin a branch or tag, or `&sha=<commit>` to pin an exact commit. The [website](https://run-on-boat.vercel.app/#button) builds the snippet for you.

Or ask a coding agent: paste `Add a Launchpad run button to this repo's README. Follow https://run-on-boat.vercel.app/skill.md` into Claude Code, Codex or boat's own agent. [skill.md](public/skill.md) tells it how to add the button and check the repo will start.

## Try this PR

Every pull request can get its own button. It runs that PR's exact commit, live, so reviewers see the change without checking out the branch.

```bash
curl -fsSL --create-dirs -o .github/workflows/try-this-pr.yml https://run-on-boat.vercel.app/try-this-pr.yml
```

Commit that file. On each PR, a GitHub Action comments a **Try this PR** badge pinned to the head commit, and moves it on every push. It never checks out or runs the PR's code. It uses the plain `pull_request` event, because GitHub restricts `pull_request_target` on public repos. On PRs from forks the token is read-only, so there the link shows in the check's summary instead of a comment.

You can also link any PR by hand: `/run?repo=owner/name&pr=12`, optionally with `&sha=<commit>`. [run-on-boat-demo#1](https://github.com/SoulSniper-V2/run-on-boat-demo/pull/1) shows it end to end.

## What happens when someone clicks it

<img src=".github/assets/proof.png" alt="A launch page: run-on-boat-demo #1 at commit 4b0429c, live in 13 seconds, with the app running in a preview" width="100%">

1. **Sign in.** `/run` shows the repo (or the PR's title, author and commit) with **Sign in with boat** and **Sign in with instabox**. Both use OAuth 2 with PKCE.
2. **Launch.** A sandbox is created on *their* account, and they pay for its compute: about $0.018 an hour for a small one on boat, or nothing on instabox's free plan. It gets none of their secrets, credentials or account access. It stops by itself after an hour on boat, and is deleted after an hour on instabox.
3. **Clone and start.** A small launcher in the sandbox clones the repo (or fetches the PR's commit, forks included), works out how to run it, installs, builds and starts it, then watches which port it opens.
4. **Live.** The port is published, and the page shows `repo #PR @ commit`, how many seconds it took, the live URL, the app itself in a preview, and the log.

## What it can run

| Repo has | It runs |
| - | - |
| `.run-on-boat.json` | what the file says (see below) |
| `package.json` | `dev`, else `start` (after `build` if present), else `build` + `preview`. npm, pnpm, yarn or bun, picked from `packageManager` or the lockfile. `.nvmrc` / `.node-version` are respected. |
| `Dockerfile` | `docker build` + `docker run`, on the port it `EXPOSE`s |
| `docker-compose.yml` / `compose.yaml` | `docker compose up --build` |
| `index.html` | a static file server |

The port is detected from what the app's own processes listen on, so it does not have to be 3000. On boat, apps that listen on `localhost` only (Vite's default) are relayed. `PORT`, `HOST=0.0.0.0` and the Vite / CRA allowed-host variables are set for you. If the sandbox lacks `jq`, `git` or Node, the launcher installs them first.

<details>
<summary><b><code>.run-on-boat.json</code></b> (optional)</summary>

<br>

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

</details>

## Permissions it asks for

| | Scopes | It cannot |
| - | - | - |
| **boat** | `account.read` `sandbox.create` `sandbox.read` `exec` `host` `sandbox.delete-own` | read your other sandboxes' files, touch billing, or create API keys |
| **instabox** | `machines:read` `machines:write` `machines:delete`, in the one workspace you pick | read Secrets or snapshots, touch billing, or create keys |

Both list the app as **Launchpad**, and you can revoke it any time: on boat under **OAuth apps**, on instabox under **Settings → OAuth Apps**. instabox's scopes are broader than boat's, so the limits live in the sandbox itself: no Secrets go in, and it only touches sandboxes it created.

## Security

- The authorization code is exchanged on the server. Access and rotating refresh tokens are stored only on the server, sealed with AES-256-GCM, in Postgres. They never go in a URL, a log, or the browser. The browser gets only an opaque, httpOnly session cookie.
- Refreshes happen under a lock, so two requests never rotate the same refresh token in parallel. instabox refresh tokens are never retried, since a second use revokes the grant.
- The instabox callback checks `iss` (RFC 9207) before trading the code.
- `repo`, `ref`, `pr` and `sha` are checked against a strict character set before they reach the launcher.
- State-changing requests check the `Origin`. The OAuth `state` is bound to the browser with a short-lived cookie.
- Signing out, or signing in again, revokes the old refresh token.
- On instabox the app is published at an unguessable `https://<port>-<sandbox id>.instabox.tech` address rather than behind a token cookie, so the launch page can show it in a preview. The sandbox is deleted within the hour.

## Run it yourself

```bash
npm install
cp .env.example .env.local   # fill it in
npm run dev
```

You need an OAuth app for each provider you want. A server app needs an `https` redirect URI, so test sign-in on a deployment or through an https tunnel. Either provider can be left out.

- **boat** (the app's name cannot contain "boat"). Set `BOAT_CLIENT_ID` and `BOAT_CLIENT_SECRET`:
  ```bash
  boat app create "Launchpad" --redirect-uri https://YOUR-DOMAIN/auth/callback
  ```
- **instabox:** make a confidential app in the dashboard under **OAuth apps** with the redirect URI `https://YOUR-DOMAIN/auth/instabox/callback` and the scopes `machines:read`, `machines:write` and `machines:delete`. Set `INSTABOX_CLIENT_ID` and `INSTABOX_CLIENT_SECRET`.

You also need a Postgres database (`DATABASE_URL`; Neon's free tier works). The one table it needs is created on first use.

```bash
npm test         # unit tests
npm run build
```

<details>
<summary><b>How the code is laid out</b></summary>

<br>

| Path | What it does |
| - | - |
| `lib/runner.ts` | the launcher script that runs inside the sandbox |
| `lib/driver.ts` | what a provider has to do: create, read, start, exec, publish, delete |
| `lib/boat.ts`, `lib/instabox.ts` | the two providers |
| `lib/oauth.ts`, `lib/auth-callback.ts` | token exchange, refresh under a lock, revoke |
| `lib/pr-workflow.ts` | the Try this PR GitHub Action, served at `/try-this-pr.yml` |
| `app/run`, `app/launch/[id]` | the run page and the live launch page |

</details>

## License

MIT. Built by [@be_arsh](https://x.com/be_arsh) ([SoulSniper-V2](https://github.com/SoulSniper-V2)). An independent project, not made by instabox or boat.
