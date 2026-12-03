// Rule-driven upgrader for existing inherited sample sets in src/data/random-sets.json
// whenever a new regulation unlocks new Mega Stones or signature competitive items
// (Toxic Orb, Flame Orb, Assault Vest, Choice Band, Choice Specs).
//
// Works generically for ANY future regulation without requiring hardcoded species lists.
// Every upgraded/added set is verified by validateTeam() and scripts/check-sets.mjs faults().
//
// Usage:
//   node scripts/upgrade-regulation-sets.mjs [--reg m-d] [--dry-run]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { toID } from "@pkmn/sim";
import { DEFAULT_REGULATION_ID } from "../src/data/teamBuilderRegulations.js";
import { dexFor, formatId, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { faults } from "./check-sets.mjs";
import { generateMegaSet } from "./fill-missing-samples.mjs";

const RANDOM_SETS_PATH = new URL("../src/data/random-sets.json", import.meta.url);
const MANIFEST_PATH = new URL("../src/data/regulations.json", import.meta.url);

// High-impact curated overrides when specific items unlock
const SIGNATURE_UPGRADES = {
  Gliscor: {
    requiresItem: "toxicorb",
    replace: true,
    singles: [
      { weight: 1.5, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["Earthquake", "Protect", "Toxic", "Substitute"], nature: "Impish", evs: { hp: 32, def: 26, spe: 8 } },
    ],
    doubles: [
      { weight: 1.3, ability: "Poison Heal", items: ["Toxic Orb"], moves: ["High Horsepower", "Protect", "Tailwind", "Knock Off"], nature: "Impish", evs: { hp: 32, def: 18, spe: 16 } },
    ],
  },
  Conkeldurr: {
    requiresItem: "flameorb",
    replace: false,
    singles: [
      { weight: 1.4, ability: "Guts", items: ["Flame Orb"], moves: ["Drain Punch", "Facade", "Knock Off", "Mach Punch"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
    doubles: [
      { weight: 1.3, ability: "Guts", items: ["Flame Orb"], moves: ["Drain Punch", "Facade", "Mach Punch", "Protect"], nature: "Adamant", evs: { hp: 32, atk: 32, spd: 2 } },
    ],
  },
  Dragonite: {
    requiresItem: "choiceband",
    replace: false,
    singles: [
      { weight: 1.2, ability: "Multiscale", items: ["Choice Band"], moves: ["Extreme Speed", "Outrage", "Earthquake", "Fire Punch"], nature: "Adamant", evs: { hp: 2, atk: 32, spe: 32 } },
    ],
  },
  Scizor: {
    requiresItem: "choiceband",
    replace: false,
    singles: [
      { weight: 1.2, ability: "Technician", items: ["Choice Band"], moves: ["Bullet Punch", "U-turn", "Close Combat", "Knock Off"], nature: "Adamant", evs: { hp: 32, atk: 32, def: 2 } },
    ],
  },
  Gholdengo: {
    requiresItem: "choicespecs",
    replace: false,
    singles: [
      { weight: 1.3, ability: "Good as Gold", items: ["Choice Specs"], moves: ["Make It Rain", "Shadow Ball", "Focus Blast", "Trick"], nature: "Timid", evs: { hp: 2, spa: 32, spe: 32 } },
    ],
    doubles: [
      { weight: 1.3, ability: "Good as Gold", items: ["Choice Specs"], moves: ["Make It Rain", "Shadow Ball", "Thunderbolt", "Trick"], nature: "Modest", evs: { hp: 14, spa: 32, spe: 20 } },
    ],
  },
  Sylveon: {
    requiresItem: "choicespecs",
    replace: false,
    singles: [
      { weight: 1.2, ability: "Pixilate", items: ["Choice Specs"], moves: ["Hyper Voice", "Shadow Ball", "Psyshock", "Quick Attack"], nature: "Modest", evs: { hp: 32, spa: 32, def: 2 } },
    ],
  },
};

function isLegal(formatid, species, set, kind) {
  const errs = validateTeam(formatid, [{
    name: "", species, ability: set.ability, item: set.items[0],
    moves: set.moves, nature: set.nature, evs: set.evs, level: 50,
  }]);
  return !errs && faults(species, set, kind).length === 0;
}

function isAllAttacks(dex, set) {
  return set.moves.every(m => dex.moves.get(m).category !== "Status");
}

export function upgradeRegulationSets(data, reg = DEFAULT_REGULATION_ID, manifestOverride = null) {
  const manifest = manifestOverride || JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const addedItems = new Set((manifest.regulations[reg]?.addedItems || []).map(toID));
  const changes = [];
  if (!data[reg] || !addedItems.size) return changes;

  for (const kind of ["singles", "doubles"]) {
    const formatid = formatId(reg, kind);
    const dex = dexFor(formatid);
    const list = data[reg][kind] || [];

    // Index newly unlocked Mega Stones by their base species ID
    const newMegaStonesBySpecies = new Map();
    for (const itemId of addedItems) {
      const it = dex.items.get(itemId);
      if (it.exists && it.megaStone) {
        for (const baseName of Object.keys(it.megaStone)) {
          const id = toID(baseName);
          const arr = newMegaStonesBySpecies.get(id) || [];
          arr.push(it.name);
          newMegaStonesBySpecies.set(id, arr);
        }
      }
    }

    for (const entry of list) {
      const sp = dex.species.get(entry.species);
      if (!sp.exists) continue;
      const existingItems = new Set(entry.sets.map(s => toID(s.items[0])));

      // 1. Newly unlocked Mega Stones for existing species (works automatically for any future M-E+ Mega!)
      const stones = newMegaStonesBySpecies.get(sp.id) || [];
      for (const stone of stones) {
        if (existingItems.has(toID(stone))) continue;
        const megaSet = generateMegaSet(sp, stone, formatid, kind);
        if (megaSet && isLegal(formatid, entry.species, megaSet, kind)) {
          entry.sets.unshift(megaSet);
          existingItems.add(toID(stone));
          changes.push(`${reg}/${kind} ${entry.species}: added newly unlocked Mega set (${stone})`);
        }
      }

      // 2. Signature curated overrides
      const sig = SIGNATURE_UPGRADES[entry.species];
      if (sig && sig[kind] && addedItems.has(toID(sig.requiresItem))) {
        const validNew = sig[kind].filter(s => isLegal(formatid, entry.species, s, kind));
        if (validNew.length) {
          if (sig.replace) {
            entry.sets = validNew;
            changes.push(`${reg}/${kind} ${entry.species}: replaced with ${validNew.map(s => s.items[0]).join(", ")}`);
          } else {
            for (const s of validNew) {
              if (!existingItems.has(toID(s.items[0]))) {
                entry.sets.unshift(s);
                existingItems.add(toID(s.items[0]));
                changes.push(`${reg}/${kind} ${entry.species}: added ${s.items[0]}`);
              }
            }
          }
        }
      }

      // 3. Rule-driven stat/role upgrades for newly unlocked Assault Vest / Choice Band / Choice Specs
      const nonYpl = entry.sets.filter(s => !s.ypl);
      const bs = sp.baseStats;
      const bulkSum = bs.hp + bs.def + bs.spd;

      if (addedItems.has("assaultvest") && bulkSum >= 245 && Math.max(bs.atk, bs.spa) >= 95 && !existingItems.has("assaultvest")) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && !["Choice Scarf", "Choice Band", "Choice Specs", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Assault Vest"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Assault Vest"];
            existingItems.add("assaultvest");
            changes.push(`${reg}/${kind} ${entry.species}: upgraded 4-attack set -> Assault Vest`);
          }
        }
      }
      if (addedItems.has("choiceband") && bs.atk >= 110 && !existingItems.has("choiceband")) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && s.moves.every(m => dex.moves.get(m).category === "Physical") && !["Choice Scarf", "Choice Band", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Choice Band"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Choice Band"];
            existingItems.add("choiceband");
            changes.push(`${reg}/${kind} ${entry.species}: upgraded physical 4-attack set -> Choice Band`);
          }
        }
      }
      if (addedItems.has("choicespecs") && bs.spa >= 110 && !existingItems.has("choicespecs")) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && s.moves.filter(m => dex.moves.get(m).category === "Special").length >= 3 && !["Choice Scarf", "Choice Specs", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Choice Specs"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Choice Specs"];
            existingItems.add("choicespecs");
            changes.push(`${reg}/${kind} ${entry.species}: upgraded special 4-attack set -> Choice Specs`);
          }
        }
      }
    }
  }
  return changes;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  let reg = DEFAULT_REGULATION_ID;
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--reg" && argv[i + 1]) reg = argv[++i].toLowerCase();
    else if (argv[i] === "--dry-run") dryRun = true;
  }
  const data = JSON.parse(readFileSync(RANDOM_SETS_PATH, "utf8"));
  const changes = upgradeRegulationSets(data, reg);
  console.log(`${dryRun ? "[dry-run] " : ""}Upgraded ${changes.length} existing set(s) for ${reg}:`);
  for (const c of changes) console.log(`  - ${c}`);
  if (!dryRun && changes.length) {
    writeFileSync(RANDOM_SETS_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");
  }
}
