// Ensures every legal species in the active regulation has at least one legal, common-sense-checked
// sample set in src/data/random-sets.json (for computer battles and 도전의 탑), even before Smogon
// monthly usage stats are published for newly added Pokémon.
//
// Existing species in random-sets.json are never overwritten. Only missing legal species are filled.
// Usage:
//   npm run data:fill-samples [-- --reg m-d --inherit m-c --dry-run]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { toID } from "@pkmn/sim";
import { DEFAULT_REGULATION_ID } from "../src/data/teamBuilderRegulations.js";
import { dexFor, formatId, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { faults, hpAt50 } from "./check-sets.mjs";

const RANDOM_SETS_PATH = new URL("../src/data/random-sets.json", import.meta.url);

const CANDIDATE_ITEMS = ["Sitrus Berry", "Life Orb", "Focus Sash", "Leftovers", "Assault Vest", "Choice Scarf", "Choice Band", "Choice Specs", "Lum Berry", "Rocky Helmet", "Expert Belt"];
const STATUS_POOL = ["protect", "recover", "roost", "slackoff", "willowisp", "thunderwave", "toxic", "swordsdance", "nastyplot", "calmmind", "dragondance", "uturn", "voltswitch", "flipturn", "partingshot", "taunt", "encore"];
const SKIP_MOVES = new Set(["focuspunch", "lastresort", "dreameater", "belch", "selfdestruct", "explosion", "mistyexplosion", "finalgambit", "healingwish", "lunarblessing", "memento", "synchronoise", "storedpower", "weatherball", "solarbeam", "solarblade", "sleeptalk", "acrobatics"]);

function isLegalSet(formatid, speciesName, set) {
  return !validateTeam(formatid, [{
    name: "",
    species: speciesName,
    ability: set.ability,
    item: set.items[0],
    moves: set.moves,
    nature: set.nature,
    evs: set.evs,
    level: 50,
  }]);
}

export function ensureBellyDrumEvenHp(speciesName, moves, evs) {
  if (!moves?.includes("Belly Drum") || !evs) return evs;
  const copy = { ...evs };
  const hp = hpAt50(speciesName, copy);
  if (hp == null || hp % 2 === 0) return copy;
  if ((copy.hp || 0) < 32) {
    const donor = ["def", "spd", "spe", "atk", "spa"].find(st => (copy[st] || 0) > 0);
    if (donor) { copy.hp = (copy.hp || 0) + 1; copy[donor] -= 1; }
  } else {
    const target = ["def", "spd", "spe"].find(st => (copy[st] || 0) < 32);
    if (target) { copy.hp -= 1; copy[target] = (copy[target] || 0) + 1; }
  }
  return copy;
}

export function generateFallbackSet(species, formatid, kind = "singles") {
  const dex = dexFor(formatid);
  const baseOf = dex.species.get(species.baseSpecies);
  const learnset = dex.species.getLearnsetData(species.id)?.learnset || dex.species.getLearnsetData(baseOf.id)?.learnset || {};
  const moveIds = Object.keys(learnset);
  if (!moveIds.length) return null;

  const preferPhysical = species.baseStats.atk >= species.baseStats.spa;
  const primaryCategory = preferPhysical ? "Physical" : "Special";
  const fast = species.baseStats.spe >= 80;
  const atkStat = preferPhysical ? "atk" : "spa";
  const nature = preferPhysical ? (fast ? "Jolly" : "Adamant") : (fast ? "Timid" : "Modest");
  const evs = fast ? { hp: 2, [atkStat]: 32, spe: 32 } : { hp: 32, [atkStat]: 32, def: 2 };

  const abilities = Object.values(species.abilities).filter(Boolean);
  const scoredAttacks = moveIds
    .map(id => dex.moves.get(id))
    .filter(m => m.exists && m.category === primaryCategory && m.basePower >= 50 && (m.accuracy === true || m.accuracy >= 85) && !m.flags?.charge && !m.flags?.recharge && !m.selfdestruct && !SKIP_MOVES.has(m.id))
    .sort((a, b) => (b.basePower * (species.types.includes(b.type) ? 1.5 : 1)) - (a.basePower * (species.types.includes(a.type) ? 1.5 : 1)));

  const fallbackAttacks = moveIds
    .map(id => dex.moves.get(id))
    .filter(m => m.exists && m.category !== "Status" && m.basePower > 0 && !m.flags?.charge && !m.flags?.recharge && !SKIP_MOVES.has(m.id))
    .sort((a, b) => b.basePower - a.basePower);

  const chosenMoves = [];
  for (const m of scoredAttacks) {
    if (chosenMoves.length < 3 && !chosenMoves.some(x => dex.moves.get(x).type === m.type)) chosenMoves.push(m.name);
  }
  if (kind === "doubles" && learnset.protect && chosenMoves.length < 4) chosenMoves.push("Protect");
  for (const id of STATUS_POOL) {
    if (chosenMoves.length >= 4) break;
    if (learnset[id] && !chosenMoves.includes(dex.moves.get(id).name)) chosenMoves.push(dex.moves.get(id).name);
  }
  for (const m of [...scoredAttacks, ...fallbackAttacks]) {
    if (chosenMoves.length >= 4) break;
    if (!chosenMoves.includes(m.name)) chosenMoves.push(m.name);
  }
  if (!chosenMoves.length) return null;

  const finalMoves = chosenMoves.slice(0, 4);
  const finalEvs = ensureBellyDrumEvenHp(species.name, finalMoves, evs);

  // Prefer the species' own Mega Stone if legal in this regulation.
  const megaStones = dex.items.all()
    .filter(it => it.exists && !it.isNonstandard && it.megaStone && Object.keys(it.megaStone).some(k => toID(k) === species.id || toID(k) === baseOf.id))
    .map(it => it.name);
  const itemsToTry = [...megaStones, ...CANDIDATE_ITEMS];

  for (const ability of abilities) {
    for (const item of itemsToTry) {
      const candidate = { weight: 1, ability, items: [item], moves: finalMoves, nature, evs: finalEvs };
      if (isLegalSet(formatid, species.name, candidate) && faults(species.name, candidate, kind).length === 0) {
        return candidate;
      }
    }
  }
  return null;
}

export function fillMissingSamples(data, reg = DEFAULT_REGULATION_ID, { inheritFrom = null } = {}) {
  const added = [];
  if (!data[reg]) {
    data[reg] = inheritFrom && data[inheritFrom]
      ? structuredClone(data[inheritFrom])
      : { singles: [], doubles: [] };
  }

  for (const kind of ["singles", "doubles"]) {
    const formatid = formatId(reg, kind);
    const dex = dexFor(formatid);
    const list = (data[reg][kind] ||= []);
    const existing = new Set(list.map(entry => toID(entry.species)));

    for (const species of dex.species.all()) {
      if (!species.exists || species.battleOnly || /-Gmax$/.test(species.name)) continue;
      if (existing.has(species.id)) continue;
      const baseOf = dex.species.get(species.baseSpecies);
      if (baseOf.cosmeticFormes?.includes(species.name)) continue;

      const set = generateFallbackSet(species, formatid, kind);
      if (!set) continue;
      list.push({ species: species.name, usage: 0.0005, sets: [set] });
      existing.add(species.id);
      added.push(`${reg}/${kind}: ${species.name}`);
    }
  }
  return added;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  let reg = DEFAULT_REGULATION_ID;
  let inheritFrom = null;
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--reg" && argv[i + 1]) reg = argv[++i].toLowerCase();
    else if (argv[i] === "--inherit" && argv[i + 1]) inheritFrom = argv[++i].toLowerCase();
    else if (argv[i] === "--dry-run") dryRun = true;
  }
  const data = JSON.parse(readFileSync(RANDOM_SETS_PATH, "utf8"));
  const added = fillMissingSamples(data, reg, { inheritFrom });
  if (added.length) {
    console.log(`${dryRun ? "[dry-run] " : ""}Added ${added.length} fallback sample set(s):`);
    for (const line of added) console.log(`  - ${line}`);
    if (!dryRun) writeFileSync(RANDOM_SETS_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");
  } else {
    console.log(`${reg}: all legal species already have sample sets.`);
  }
}
