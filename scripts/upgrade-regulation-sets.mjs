// Upgrades existing inherited sample sets in src/data/random-sets.json when a new
// regulation unlocks stronger signature items (Toxic Orb, Flame Orb, Assault Vest,
// Choice Band, Choice Specs, new Mega Stones) that fit a species better than its old set.
//
// Every upgraded/added set is validated by engine.mjs validateTeam() and scripts/check-sets.mjs faults().
// Usage:
//   node scripts/upgrade-regulation-sets.mjs [--reg m-d] [--dry-run]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { toID } from "@pkmn/sim";
import { DEFAULT_REGULATION_ID } from "../src/data/teamBuilderRegulations.js";
import { dexFor, formatId, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { faults } from "./check-sets.mjs";

const RANDOM_SETS_PATH = new URL("../src/data/random-sets.json", import.meta.url);
const MANIFEST_PATH = new URL("../src/data/regulations.json", import.meta.url);

// Species-specific signature upgrades when specific items become legal in a regulation.
// Each entry only activates if `requiresItem` is newly legal in the target regulation.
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

// Generic rule-based upgrades for existing 4-attack sets when Assault Vest / Choice Band / Choice Specs unlock.
const AV_CANDIDATES = new Set(["Rillaboom", "Archaludon", "Goodra-Hisui", "Kingambit", "Primarina", "Incineroar", "Tyranitar", "Metagross"]);
const BAND_CANDIDATES = new Set(["Palafin", "Baxcalibur", "Garchomp", "Cinderace", "Meowscarada"]);
const SPECS_CANDIDATES = new Set(["Dragapult", "Hydreigon", "Inteleon", "Gengar", "Chandelure"]);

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

export function upgradeRegulationSets(data, reg = DEFAULT_REGULATION_ID) {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const addedItems = new Set((manifest.regulations[reg]?.addedItems || []).map(toID));
  const changes = [];
  if (!data[reg]) return changes;

  for (const kind of ["singles", "doubles"]) {
    const formatid = formatId(reg, kind);
    const dex = dexFor(formatid);
    const list = data[reg][kind] || [];

    for (const entry of list) {
      // 1. Signature upgrades (e.g. Toxic Orb Gliscor, Flame Orb Conkeldurr, Choice Specs Gholdengo)
      const sig = SIGNATURE_UPGRADES[entry.species];
      if (sig && sig[kind] && addedItems.has(toID(sig.requiresItem))) {
        const validNew = sig[kind].filter(s => isLegal(formatid, entry.species, s, kind));
        if (validNew.length) {
          if (sig.replace) {
            entry.sets = validNew;
            changes.push(`${reg}/${kind} ${entry.species}: replaced with ${validNew.map(s => s.items[0]).join(", ")}`);
          } else {
            const existingItems = new Set(entry.sets.map(s => toID(s.items[0])));
            for (const s of validNew) {
              if (!existingItems.has(toID(s.items[0]))) {
                entry.sets.unshift(s);
                changes.push(`${reg}/${kind} ${entry.species}: added ${s.items[0]}`);
              }
            }
          }
        }
      }

      // 2. Generic 4-attack item upgrades (Assault Vest / Choice Band / Choice Specs)
      const nonYpl = entry.sets.filter(s => !s.ypl);
      if (addedItems.has("assaultvest") && AV_CANDIDATES.has(entry.species)) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && !["Choice Scarf", "Choice Band", "Choice Specs", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Assault Vest"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Assault Vest"];
            changes.push(`${reg}/${kind} ${entry.species}: upgraded 4-attack set -> Assault Vest`);
          }
        }
      }
      if (addedItems.has("choiceband") && BAND_CANDIDATES.has(entry.species)) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && s.moves.every(m => dex.moves.get(m).category === "Physical") && !["Choice Scarf", "Choice Band", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Choice Band"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Choice Band"];
            changes.push(`${reg}/${kind} ${entry.species}: upgraded physical 4-attack set -> Choice Band`);
          }
        }
      }
      if (addedItems.has("choicespecs") && SPECS_CANDIDATES.has(entry.species)) {
        const target = nonYpl.find(s => !s.mega && isAllAttacks(dex, s) && s.moves.filter(m => dex.moves.get(m).category === "Special").length >= 3 && !["Choice Scarf", "Choice Specs", "Assault Vest"].includes(s.items[0]));
        if (target) {
          const upgraded = { ...target, items: ["Choice Specs"] };
          if (isLegal(formatid, entry.species, upgraded, kind)) {
            target.items = ["Choice Specs"];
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
