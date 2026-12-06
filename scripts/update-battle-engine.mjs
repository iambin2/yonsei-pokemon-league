// Moves the battle engine to the newest @pkmn/sim on npm, and everything pinned to it along with it:
// @pkmn/mods at the same version, ENGINE in supabase/functions/battle/engine.mjs, and the Showdown commit the battle
// text is read from (scripts/build-battle-text.mjs SHOWDOWN_COMMIT, the commit that release imported), then the battle text
// and the function's bundle. A stale engine plays old rulings under new data (2026-12-06: Mega Heatran kept Flash Fire
// after Showdown gave it Water Compaction), so the weekly refresh and the regulation rollover both run this.
//
//   node scripts/update-battle-engine.mjs            # prints what it changed, or that the engine is current
//
// Nothing here decides whether the new engine is good: npm test after it does (replays, formats, the computer).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const at = path => new URL(`../${path}`, import.meta.url);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const headers = { "User-Agent": "ypl-engine-update", ...(process.env.GH_TOKEN || process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GH_TOKEN || process.env.GITHUB_TOKEN}` } : {}) };

async function json(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}
function run(cmd, args) {
  console.log(`> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit", cwd: ROOT, shell: process.platform === "win32" });
}
function replaceOnce(path, pattern, value) {
  const text = readFileSync(at(path), "utf8");
  if (!pattern.test(text)) throw new Error(`${path}: ${pattern} not found`);
  writeFileSync(at(path), text.replace(pattern, value));
}

// The Showdown commit a release of pkmn/ps carries: the last "Import smogon/pokemon-showdown@<sha>" before it was published.
async function showdownCommitOf(version) {
  const published = (await json("https://registry.npmjs.org/@pkmn/sim")).time[version];
  const commits = await json(`https://api.github.com/repos/pkmn/ps/commits?until=${published}&per_page=100`);
  const short = commits.map(c => /Import smogon\/pokemon-showdown@([0-9a-f]{7,40})/.exec(c.commit.message)?.[1]).find(Boolean);
  if (!short) throw new Error(`no Showdown import found before @pkmn/sim ${version} (${published})`);
  return (await json(`https://api.github.com/repos/smogon/pokemon-showdown/commits/${short}`)).sha;
}

export async function updateBattleEngine() {
  const pkg = JSON.parse(readFileSync(at("package.json"), "utf8"));
  const current = String(pkg.devDependencies["@pkmn/sim"]).replace(/^[^\d]*/, "");
  const latest = (await json("https://registry.npmjs.org/@pkmn/sim/latest")).version;
  const mods = (await json(`https://registry.npmjs.org/@pkmn/mods/${latest}`)).version; // throws when mods lags behind sim
  if (latest === current) { console.log(`Battle engine is current: @pkmn/sim ${current}.`); return null; }

  const commit = await showdownCommitOf(latest);
  run(npm, ["install", "--save-exact", `@pkmn/sim@${latest}`, `@pkmn/mods@${mods}`]);
  replaceOnce("supabase/functions/battle/engine.mjs", /@pkmn\/sim@[\d.]+ \(smogon\/pokemon-showdown\)/, `@pkmn/sim@${latest} (smogon/pokemon-showdown)`);
  replaceOnce("scripts/build-battle-text.mjs", /SHOWDOWN_COMMIT = "[0-9a-f]{40}"/, `SHOWDOWN_COMMIT = "${commit}"`);
  run(process.execPath, ["scripts/build-battle-text.mjs"]);
  run(npm, ["run", "build:battle"]);
  console.log(`Battle engine moved: @pkmn/sim ${current} -> ${latest}, Showdown ${commit}.`);
  return { from: current, to: latest, commit };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  updateBattleEngine().catch(err => { console.error(err); process.exit(1); });
}
