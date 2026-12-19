// Guardrail for automated data/asset PRs before auto-merging to main.
// Compares modified JSON datasets against HEAD to catch upstream outages/truncations (>15% drop)
// and syntax-checks any modified .js/.mjs files in the working tree.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const DROP_THRESHOLD = 0.85; // fail if count drops below 85% of HEAD

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function readHeadJson(path) {
  try {
    return JSON.parse(git(["show", `HEAD:${path}`]));
  } catch {
    return null;
  }
}

function countMetrics(path, data) {
  if (!data || typeof data !== "object") return {};
  if (path === "src/data/champions-data.json") {
    return {
      pokedex: Object.keys(data.pokedex || {}).length,
      moves: Object.keys(data.moves || {}).length,
      items: Object.keys(data.items || {}).length,
    };
  }
  if (path === "src/data/random-sets.json") {
    const out = {};
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === "object" && !Array.isArray(v) && k !== "learned" && k !== "months") {
        out[`reg:${k}`] = Object.keys(v).length;
      }
    }
    return out;
  }
  if (path === "src/data/ranker-teams.json") {
    return { teams: Array.isArray(data.teams) ? data.teams.length : 0 };
  }
  if (path === "src/data/tower-tiers.json") {
    return { entries: Object.keys(data).length };
  }
  return {};
}

const changedRaw = git(["status", "--porcelain"]);
const changed = changedRaw
  ? changedRaw.split(/\r?\n/).map(line => line.slice(3).trim().replace(/^"|"$/g, "")).filter(Boolean)
  : [];

let failed = false;

for (const path of [
  "src/data/champions-data.json",
  "src/data/random-sets.json",
  "src/data/ranker-teams.json",
  "src/data/tower-tiers.json",
]) {
  if (!changed.includes(path) || !existsSync(path)) continue;
  const prev = readHeadJson(path);
  if (!prev) continue;
  const curr = JSON.parse(readFileSync(path, "utf8"));
  const prevMetrics = countMetrics(path, prev);
  const currMetrics = countMetrics(path, curr);
  for (const [metric, before] of Object.entries(prevMetrics)) {
    const after = currMetrics[metric] ?? 0;
    if (before > 0 && after < Math.floor(before * DROP_THRESHOLD)) {
      console.error(`GUARD FAIL: ${path} (${metric}) dropped from ${before} to ${after} (<85%)`);
      failed = true;
    } else {
      console.log(`GUARD OK: ${path} (${metric}) ${before} -> ${after}`);
    }
  }
}

for (const path of changed) {
  if (!/\.(mjs|js)$/.test(path) || !existsSync(path)) continue;
  try {
    execFileSync(process.execPath, ["--check", path], { stdio: "pipe" });
    console.log(`SYNTAX OK: ${path}`);
  } catch (err) {
    console.error(`SYNTAX FAIL: ${path}\n${err.stderr?.toString() || err.message}`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("Auto-merge guardrails passed.");
