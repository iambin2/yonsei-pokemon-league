// Autonomous-operations static guardrails:
// 1. uptime.yml dynamically re-enables all scheduled workflows (including regulation-watch.yml)
// 2. Weekly data/media workflows include check-auto-merge-guard.mjs and workflow_call deploy jobs
// 3. Edge Function shared CORS helper does not use wildcard Access-Control-Allow-Origin: *
// 4. Key autonomous-ops JS/MJS files pass node --check syntax verification
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const read = p => readFileSync(join(ROOT, p), "utf8");

test("uptime.yml dynamically re-enables all scheduled workflows", () => {
  const yml = read(".github/workflows/uptime.yml");
  assert.match(yml, /for f in \.github\/workflows\/\*\.yml/);
  assert.match(yml, /grep -qE.*schedule:/);
  assert.match(yml, /system_health/);
});

test("weekly data/media workflows run auto-merge guardrails and deploy on merge", () => {
  for (const wf of [
    ".github/workflows/refresh-champions-data.yml",
    ".github/workflows/refresh-battle-samples.yml",
    ".github/workflows/learn-cpu-sets.yml",
    ".github/workflows/refresh-media-assets.yml",
  ]) {
    const src = read(wf);
    assert.match(src, /check-auto-merge-guard\.mjs/, `${wf} must run check-auto-merge-guard.mjs`);
    assert.match(src, /gh pr merge/, `${wf} must auto-merge passing PRs`);
    assert.match(src, /uses:\s*\.\/\.github\/workflows\/deploy\.yml/, `${wf} must trigger deploy.yml`);
  }
  const learn = read(".github/workflows/learn-cpu-sets.yml");
  assert.match(learn, /cpu-benchmark\.mjs/, "learn-cpu-sets.yml must run CPU benchmark gate");
});

test("Edge Function shared CORS helper restricts origins instead of wildcard", () => {
  const http = read("supabase/functions/_shared/http.ts");
  assert.equal(http.includes('"Access-Control-Allow-Origin": "*"'), false);
  assert.match(http, /https:\/\/league\.pokeyonsei\.com/);
});

test("autonomous-ops scripts pass node --check", () => {
  for (const file of [
    "scripts/check-auto-merge-guard.mjs",
    "scripts/backup-data.mjs",
    "src/services/siteDataService.js",
    "infra/uptime-worker/worker.js",
  ]) {
    execFileSync(process.execPath, ["--check", join(ROOT, file)], { stdio: "pipe" });
  }
});
