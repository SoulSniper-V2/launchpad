---
name: add-launchpad-button
description: Add a Launchpad "Run this repo" button to a public GitHub repo's README, so anyone can run the repo in a sandbox of their own (instabox or boat) with one click.
---

# Add a Launchpad button

Launchpad (https://run-on-boat.vercel.app) launches a public GitHub repo in a
sandbox on the visitor's own instabox or boat account and gives them a live URL. Your job is
to add its button to this repo's README, and to make sure the repo will start.

## 1. Find the repo

Read `git remote get-url origin` and turn it into `owner/name`. Stop and tell the
user if there is no GitHub remote or the repo is private: the launcher clones
over public HTTPS.

## 2. Add the button

Put this near the top of `README.md`, under the title and any existing badges.
Replace `owner/name`; keep everything else as it is.

```markdown
[![Run this repo](https://run-on-boat.vercel.app/badge.svg)](https://run-on-boat.vercel.app/run?repo=owner/name)
```

To pin a branch or tag, add `&ref=<branch-or-tag>` to the link.

If the user also wants a button on every pull request, add the workflow that
comments a "Try this PR" badge pinned to each PR's head commit:

```bash
curl -fsSL --create-dirs -o .github/workflows/try-this-pr.yml https://run-on-boat.vercel.app/try-this-pr.yml
```

It never checks out or runs PR code. On PRs from forks the token is read-only,
so the link appears in the check's summary instead of a comment. Read it before
committing.

## 3. Check that it will start

The launcher looks at the repo root in this order and uses the first match:

1. `.run-on-boat.json`: whatever the file says.
2. `package.json`: the `dev` script, else `build` then `start`, else `build`
   then `preview`. npm, pnpm, yarn or bun, from `packageManager` or the lockfile.
   `.nvmrc` / `.node-version` pick the Node version.
3. `Dockerfile`: built and run on the port it `EXPOSE`s (else 8080).
4. `compose.yaml` / `docker-compose.yml`: `docker compose up --build`.
5. `index.html`: served as a static site.

The app must listen on a TCP port within 15 minutes. `PORT` is set (3000 by
default) and `HOST` is `0.0.0.0`. The launcher finds the port the app opens, so
it does not have to be 3000. Listen on `0.0.0.0`: apps listening only on
localhost are relayed on boat but may not be reachable on instabox.

If the default would be wrong (the app lives in a subfolder, needs a different
command, or a required setting), add `.run-on-boat.json` at the root. Every field
is optional:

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

Only add the file when the defaults would fail. Never put secrets in `env`: the
file is public. If the app cannot start without a secret (an API key, a database
URL), say so in the README next to the button rather than inventing a value.

## 4. Report

Tell the user what you added, what the launcher will run, and anything that may
stop the app from starting in a fresh sandbox (missing secrets, a database,
a port only reachable on localhost behind a proxy).
