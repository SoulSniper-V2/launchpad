// Parsing and validation for the `repo`, `ref`, `pr` and `sha` query
// parameters. They end up in a shell script, so only a strict character set
// is accepted.

export type RepoSpec = { owner: string; name: string; ref: string | null; pr?: number | null };

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const NAME = /^[A-Za-z0-9._-]{1,100}$/;
const REF = /^[A-Za-z0-9][A-Za-z0-9._\/-]{0,199}$/;

const SHA = /^[0-9a-f]{40}$/;
export const isSha = (s: string | null | undefined) => !!s && SHA.test(s);

// `pr` is a pull request number; `sha` pins a commit (with or without a PR)
// and wins over `ref`.
export function parseRepo(
  input: string | null | undefined,
  refInput?: string | null,
  prInput?: string | number | null,
  shaInput?: string | null,
): RepoSpec | null {
  if (!input) return null;
  let s = input.trim();
  s = s.replace(/^https?:\/\//i, "").replace(/^(www\.)?github\.com\//i, "");
  s = s.replace(/\.git$/i, "").replace(/\/+$/, "");

  // Accept owner/name/tree/<ref> and owner/name/pull/<n> pasted from GitHub.
  let ref: string | null = refInput?.trim() || null;
  let prRaw = prInput == null || prInput === "" ? null : String(prInput).trim();
  const pull = s.match(/^([^/]+)\/([^/]+)\/pull\/(\d+)(?:\/.*)?$/);
  if (pull) {
    s = `${pull[1]}/${pull[2]}`;
    prRaw = prRaw ?? pull[3];
  }
  const tree = s.match(/^([^/]+)\/([^/]+)\/tree\/(.+)$/);
  if (tree) {
    s = `${tree[1]}/${tree[2]}`;
    ref = ref ?? tree[3];
  }

  const parts = s.split("/");
  if (parts.length !== 2) return null;
  const [owner, name] = parts;
  if (!OWNER.test(owner) || !NAME.test(name)) return null;
  if (name === "." || name === ".." || name.includes("..")) return null;
  if (ref !== null && (!REF.test(ref) || ref.includes("..") || ref.endsWith(".lock"))) return null;
  let pr: number | null = null;
  if (prRaw !== null) {
    if (!/^[1-9]\d{0,8}$/.test(prRaw)) return null;
    pr = Number(prRaw);
  }
  const sha = shaInput?.trim().toLowerCase() || null;
  if (sha !== null) {
    if (!SHA.test(sha)) return null;
    ref = sha;
  }
  // A PR runs its head commit, or the pinned one: never a branch name.
  if (pr !== null && ref !== null && !SHA.test(ref)) return null;
  return { owner, name, ref, pr };
}

export function repoSlug(r: RepoSpec): string {
  return `${r.owner}/${r.name}`;
}

export function runPath(r: RepoSpec): string {
  const q = new URLSearchParams({ repo: repoSlug(r) });
  if (r.pr) q.set("pr", String(r.pr));
  if (r.ref) q.set(isSha(r.ref) ? "sha" : "ref", r.ref);
  return `/run?${q.toString()}`;
}
