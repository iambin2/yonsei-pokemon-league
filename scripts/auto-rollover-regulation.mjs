// Automated regulation rollover script run by .github/workflows/regulation-watch.yml.
// Detects a newly launched Showdown Champions regulation, updates @pkmn/sim if available,
// updates src/data/regulations.json, refreshes Champions data, fills missing sample sets,
// updates species-power.json & tower-tiers.json, and verifies with check-sets & build:battle.
//
// Usage:
//   node scripts/auto-rollover-regulation.mjs [--dry-run]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Dex, toID } from "@pkmn/sim";
import * as champions from "@pkmn/mods/champions";
import { detectRegulation } from "./detect-regulation.mjs";

const ROOT = new URL("../", import.meta.url);
const MANIFEST_PATH = new URL("src/data/regulations.json", ROOT);
const PKG_PATH = new URL("package.json", ROOT);
const CHAMPIONS_DATA_PATH = new URL("src/data/champions-data.json", ROOT);
const POWER_PATH = new URL("src/data/species-power.json", ROOT);
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

function run(cmd, args) {
  console.log(`\n> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit", cwd: fileURLToPath(ROOT) });
}

function todayKstDot() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

function computeOverlay(addedPokemon, singlesId) {
  const champ = JSON.parse(readFileSync(CHAMPIONS_DATA_PATH, "utf8"));
  const dex = Dex.mod("champions", champions);
  if (dex.formats.get(singlesId).exists) {
    return { addedMoves: [], learnsetOverlay: {} };
  }
  const nonstandardMoves = new Set();
  const learnsetOverlay = {};
  for (const name of addedPokemon) {
    const clean = String(name).replace(/\s*\[Battle Bond\]$/i, "-Bond").replace(/\s*\[(.+?)(?:\s+Form)?\]$/i, "-$1");
    const sp = Dex.species.get(toID(clean));
    if (!sp.exists) continue;
    const ls = champ.learnsets[sp.id] || champ.learnsets[toID(sp.baseSpecies)] || [];
    for (const m of ls) {
      const mv = dex.moves.get(m);
      if (mv.exists && mv.isNonstandard) nonstandardMoves.add(mv.id);
    }
    // Store exact Champions learnset so engine.mjs replaces (never merges with) stale SV learnsets.
    if (ls.length) learnsetOverlay[sp.id] = ls;
  }
  return { addedMoves: [...nonstandardMoves].sort(), learnsetOverlay };
}

function initialPowerRating(speciesName) {
  const sp = Dex.species.get(speciesName);
  if (!sp.exists) return 0;
  const bst = Object.values(sp.baseStats).reduce((a, b) => a + b, 0);
  // Map BST ~450..600 onto -0.25..+0.55 to give a sensible starting tier before simulation games are run.
  return Number(Math.max(-0.3, Math.min(0.65, (bst - 500) / 200)).toFixed(4));
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const info = await detectRegulation();
  if (info.upToDate) {
    console.log("No new regulation to roll over.");
    return;
  }
  if (!info.ready) {
    console.log(`New regulation ${info.nextShortName} detected but not ready yet (unknown entries: ${info.unknownEntries.join(", ")}). Waiting for next run.`);
    return;
  }

  console.log(`Rolling over from ${info.currentId} to ${info.nextId} (${info.nextShortName})${dryRun ? " [dry-run]" : ""}`);
  if (dryRun) {
    console.log(JSON.stringify(info, null, 2));
    return;
  }

  // 1. Upgrade @pkmn/sim & @pkmn/mods if a newer version is published on npm
  if (info.simUpgradeAvailable) {
    const pkg = JSON.parse(readFileSync(PKG_PATH, "utf8"));
    pkg.devDependencies["@pkmn/sim"] = info.npmSimVersion;
    pkg.devDependencies["@pkmn/mods"] = info.npmSimVersion;
    writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + "\n", "utf8");
    run(npmCmd, ["install"]);
  }

  // 2. Refresh Champions data, Korean battle info, and Korean item/move localization from Showdown/PokeAPI first
  run(npmCmd, ["run", "data:champions"]);
  run(npmCmd, ["run", "data:battle-info"]);
  run(process.execPath, ["scripts/sync-localization-ko.mjs"]);

  // 2b. Ensure any newly learnable Champions moves have staging scripts in move-anims.mjs & move-fx.json
  const { ANIMS } = await import("./move-anims.mjs");
  const champAfter = JSON.parse(readFileSync(CHAMPIONS_DATA_PATH, "utf8"));
  const learnable = [...new Set(Object.values(champAfter.learnsets).flat())].filter(id => champAfter.moves[id]);
  const missingAnims = learnable.filter(id => !ANIMS[id]);
  if (missingAnims.length) {
    const animsPath = new URL("scripts/move-anims.mjs", ROOT);
    let animsSrc = readFileSync(animsPath, "utf8");
    const additions = missingAnims.map(id => {
      const mv = champAfter.moves[id];
      const spec = mv?.category === "Physical" ? "hit body wrap c:2120 rs:2"
        : mv?.category === "Special" ? "orb c:810 rs:0.87"
          : "aura ts:1.63 rs:3 f:0";
      return `${id}: "${spec}"`;
    });
    animsSrc = animsSrc.replace(/\n\};\s*$/, `\n  // ---------- Regulation ${info.nextShortName} auto-additions ----------\n  ${additions.join(", ")},\n};\n`);
    writeFileSync(animsPath, animsSrc, "utf8");
    run(process.execPath, ["scripts/build-move-fx.mjs"]);
  }

  // 3. Update src/data/regulations.json
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const prevId = manifest.defaultId;
  const prevDef = manifest.regulations[prevId];
  const today = todayKstDot();
  if (prevDef) {
    prevDef.status = "past";
    if (String(prevDef.period || "").includes("진행 중")) {
      prevDef.period = prevDef.period.replace("진행 중", today);
    }
  }
  const prevEndSeason = prevDef?.seasons?.[1] || 8;
  const { addedMoves, learnsetOverlay } = computeOverlay(info.addedPokemon, info.singlesId);
  manifest.defaultId = info.nextId;
  if (!manifest.order.includes(info.nextId)) manifest.order.push(info.nextId);
  manifest.regulations[info.nextId] = {
    id: info.nextId,
    name: `레귤레이션 ${info.nextShortName}`,
    shortName: info.nextShortName,
    status: "current",
    period: `${today} – 진행 중`,
    description: `포켓몬 챔피언스 현행 레귤레이션 ${info.nextShortName} 포켓몬 풀`,
    maxTeamSize: 6,
    mod: "champions",
    formats: {
      singles: info.singlesId,
      doubles: info.doublesId,
    },
    seasons: [prevEndSeason + 1, prevEndSeason + 3],
    addedPokemon: info.addedPokemon,
    addedItems: info.addedItems,
    ...(addedMoves.length ? { addedMoves } : {}),
    ...(Object.keys(learnsetOverlay).length ? { learnsetOverlay } : {}),
  };
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  // 4. Inherit previous curated sets, fill missing newly added species, and upgrade existing sets for newly unlocked items
  run(npmCmd, ["run", "data:fill-samples", "--", "--reg", info.nextId, "--inherit", prevId]);
  run(process.execPath, ["scripts/upgrade-regulation-sets.mjs", "--reg", info.nextId]);

  // 5. Measure all sample sets (existing + new) from scratch via self-play simulation and rebuild 6 balanced tower tiers
  const simOut = fileURLToPath(new URL(`species-games-${info.nextId}-singles.jsonl`, ROOT));
  const simGames = String(process.env.ROLLOVER_SIM_GAMES || 3000);
  const simMs = String(process.env.ROLLOVER_SIM_MS || 10);
  run(process.execPath, ["scripts/rate-species.mjs", "--play", "--draw", "sets", "--reg", info.nextId, "--games", simGames, "--ms", simMs, "--out", simOut]);
  run(process.execPath, ["scripts/rate-species.mjs", "--fit", simOut, "--lambda", "2"]);
  try { (await import("node:fs")).unlinkSync(simOut); } catch {}

  run(process.execPath, ["scripts/rate-species.mjs", "--tiers"]);
  run(process.execPath, ["scripts/check-sets.mjs", info.nextId]);
  run(npmCmd, ["run", "build:battle"]);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
