import { test } from "node:test";
import assert from "node:assert/strict";
import { runnerScript, startCommand } from "../lib/runner.ts";

const repo = { owner: "a", name: "b", ref: null };

test("boat start execs the launcher, instabox starts it in the background", () => {
  assert.match(startCommand(repo, { hostSuffix: ".on.boat.dev" }), /&& exec bash \$HOME\/\.run-on-boat\/run\.sh$/);
  assert.match(startCommand(repo, { background: true }), /setsid nohup bash \$HOME\/\.run-on-boat\/run\.sh > \/dev\/null 2>&1 < \/dev\/null & \}$/);
});

test("the Vite allowed host is set only to a valid domain suffix", () => {
  assert.match(runnerScript(repo, { hostSuffix: ".on.boat.dev" }), /__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS='\.on\.boat\.dev'/);
  assert.match(runnerScript(repo, { hostSuffix: ".abc.instabox.app" }), /ALLOWED_HOSTS='\.abc\.instabox\.app'/);
  assert.doesNotMatch(runnerScript(repo, { hostSuffix: ".x'; rm -rf ~; '" }), /ALLOWED_HOSTS/);
  assert.doesNotMatch(runnerScript(repo, {}), /ALLOWED_HOSTS/);
});

test("the launcher installs missing tools before it needs them", () => {
  const s = runnerScript(repo);
  assert.ok(s.indexOf("need jq ||") < s.indexOf("status() {"));
  assert.match(s, /need docker \|\| fail/);
});
