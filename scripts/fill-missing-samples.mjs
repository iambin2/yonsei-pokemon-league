// Role-aware competitive sample generator for newly added Pokémon in a regulation.
// Ensures every legal species in the active regulation has legal, common-sense-checked,
// Champions-learnset-verified sample sets in src/data/random-sets.json (singles & doubles),
// even before Smogon monthly usage stats are published.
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

const SINGLES_STATUS = ["swordsdance", "nastyplot", "dragondance", "calmmind", "irondefense", "curse", "recover", "roost", "slackoff", "taunt", "willowisp", "thunderwave", "stealthrock", "uturn", "voltswitch", "flipturn", "partingshot", "encore", "substitute", "toxic"];
const DOUBLES_SUPPORT = ["protect", "tailwind", "wideguard", "fakeout", "icywind", "electroweb", "helpinghand", "coaching", "trickroom", "partingshot", "encore", "taunt", "followme", "ragepowder"];
const DOUBLES_SPREAD = new Set(["heatwave", "rockslide", "muddywater", "icywind", "electroweb", "dazzlinggleam", "blizzard", "earthquake", "snarl", "makeitrain", "dragonenergy", "hypervoice", "surf", "sludgewave"]);
const SKIP_MOVES = new Set(["focuspunch", "lastresort", "dreameater", "belch", "selfdestruct", "explosion", "mistyexplosion", "finalgambit", "healingwish", "lunarblessing", "memento", "synchronoise", "storedpower", "weatherball", "solarbeam", "solarblade", "sleeptalk", "acrobatics", "hyperbeam", "gigaimpact", "blastburn", "frenzyplant", "hydrocannon"]);

function isLegalSet(formatid, speciesName, set, kind) {
  return !validateTeam(formatid, [{
    name: "",
    species: speciesName,
    ability: set.ability,
    item: set.items[0],
    moves: set.moves,
    nature: set.nature,
    evs: set.evs,
    level: 50,
  }]) && faults(speciesName, set, kind).length === 0;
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

function scoreAttack(dex, m, statOwner, kind) {
  const stab = statOwner.types.includes(m.type) ? 1.5 : 1;
  const spread = kind === "doubles" && DOUBLES_SPREAD.has(m.id) ? 1.2 : 1;
  const priority = m.priority > 0 ? 1.15 : 1;
  return m.basePower * stab * spread * priority;
}

function pickAttacks(dex, moveIds, statOwner, primaryCategory, kind) {
  const attacks = moveIds
    .map(id => dex.moves.get(id))
    .filter(m => m.exists && m.category === primaryCategory && m.basePower >= 50 && (m.accuracy === true || m.accuracy >= 80) && !m.flags?.charge && !m.flags?.recharge && !m.selfdestruct && !SKIP_MOVES.has(m.id))
    .sort((a, b) => scoreAttack(dex, b, statOwner, kind) - scoreAttack(dex, a, statOwner, kind));

  const fallback = moveIds
    .map(id => dex.moves.get(id))
    .filter(m => m.exists && m.category !== "Status" && m.basePower > 0 && !m.flags?.charge && !m.flags?.recharge && !SKIP_MOVES.has(m.id))
    .sort((a, b) => b.basePower - a.basePower);

  return { attacks, fallback };
}

function buildRoleSet(dex, species, statOwner, learnset, formatid, kind, { forcedItem = null, mega = false, preferAllAttacks = false } = {}) {
  const moveIds = Object.keys(learnset);
  if (!moveIds.length) return null;

  const bs = statOwner.baseStats;
  const preferPhysical = bs.atk >= bs.spa;
  const primaryCategory = preferPhysical ? "Physical" : "Special";
  const atkStat = preferPhysical ? "atk" : "spa";
  const fast = bs.spe >= 85;
  const bulky = (bs.hp + bs.def >= 195 || bs.hp + bs.spd >= 195) && bs.spe < 90;

  let nature;
  let evs;
  if (bulky && !preferAllAttacks) {
    const defHeavy = bs.def >= bs.spd;
    nature = defHeavy ? (preferPhysical ? "Impish" : "Bold") : (preferPhysical ? "Careful" : "Calm");
    evs = defHeavy ? { hp: 32, def: 32, spd: 2 } : { hp: 32, spd: 32, def: 2 };
  } else {
    nature = preferPhysical ? (fast ? "Jolly" : "Adamant") : (fast ? "Timid" : "Modest");
    evs = fast ? { hp: 2, [atkStat]: 32, spe: 32 } : { hp: 32, [atkStat]: 32, def: 2 };
  }

  const abilities = Object.values(species.abilities).filter(Boolean);
  const { attacks, fallback } = pickAttacks(dex, moveIds, statOwner, primaryCategory, kind);
  const chosen = [];

  // Ability-driven signature move picks
  const hasAb = name => abilities.some(a => toID(a) === toID(name));
  if (hasAb("Poison Heal") && !forcedItem && learnset.protect) {
    for (const m of attacks.slice(0, 1)) chosen.push(m.name);
    for (const id of ["protect", "toxic", "substitute"]) if (learnset[id] && chosen.length < 4) chosen.push(dex.moves.get(id).name);
  } else if ((hasAb("Guts") || hasAb("Toxic Boost")) && !forcedItem && learnset.facade) {
    chosen.push("Facade");
  }

  // Pick diverse STAB + coverage attacks
  const targetAttacks = preferAllAttacks ? 4 : (kind === "doubles" ? 2 : bulky ? 2 : 3);
  for (const m of attacks) {
    if (chosen.length >= targetAttacks) break;
    if (!chosen.includes(m.name) && !chosen.some(x => dex.moves.get(x).type === m.type)) {
      chosen.push(m.name);
    }
  }

  // Fill utility / setup / protect moves unless building a 4-attack Choice/AV set
  if (!preferAllAttacks) {
    if (kind === "doubles" && learnset.protect && chosen.length < 4 && !chosen.includes("Protect")) {
      chosen.push("Protect");
    }
    const statusPool = kind === "doubles" ? DOUBLES_SUPPORT : SINGLES_STATUS;
    for (const id of statusPool) {
      if (chosen.length >= 4) break;
      if (learnset[id]) {
        const name = dex.moves.get(id).name;
        if (!chosen.includes(name)) chosen.push(name);
      }
    }
  }

  for (const m of [...attacks, ...fallback]) {
    if (chosen.length >= 4) break;
    if (!chosen.includes(m.name)) chosen.push(m.name);
  }
  if (!chosen.length) return null;

  const finalMoves = chosen.slice(0, 4);
  const finalEvs = ensureBellyDrumEvenHp(species.name, finalMoves, evs);

  let itemsToTry;
  if (forcedItem) {
    itemsToTry = [forcedItem];
  } else if (hasAb("Poison Heal") || hasAb("Toxic Boost")) {
    itemsToTry = ["Toxic Orb", "Leftovers", "Sitrus Berry", "Focus Sash"];
  } else if (hasAb("Guts") || hasAb("Flare Boost")) {
    itemsToTry = ["Flame Orb", "Assault Vest", "Life Orb", "Leftovers"];
  } else if (preferAllAttacks) {
    itemsToTry = preferPhysical
      ? ["Choice Band", "Assault Vest", "Choice Scarf", "Life Orb", "Focus Sash"]
      : ["Choice Specs", "Assault Vest", "Choice Scarf", "Life Orb", "Focus Sash"];
  } else if (bulky) {
    itemsToTry = ["Leftovers", "Sitrus Berry", "Rocky Helmet", "Lum Berry", "Focus Sash"];
  } else {
    itemsToTry = ["Life Orb", "Focus Sash", "Sitrus Berry", "Leftovers", "Lum Berry", "Expert Belt"];
  }

  // Order abilities so synergy abilities come first
  const orderedAbilities = [...abilities].sort((a, b) => {
    const score = ab => {
      const id = toID(ab);
      if (kind === "doubles" && id === "commander") return 10;
      if (["poisonheal", "guts", "toxicboost", "prankster", "unaware", "regenerator", "adaptability", "transistor", "dragonsmaw", "protean", "libero", "multiscale", "levitate", "flashfire", "intimidate"].includes(id)) return 5;
      return 0;
    };
    return score(b) - score(a);
  });

  for (const ability of orderedAbilities) {
    for (const item of itemsToTry) {
      const candidate = { weight: mega ? 1.3 : 1, ...(mega ? { mega: true } : {}), ability, items: [item], moves: finalMoves, nature, evs: finalEvs };
      if (isLegalSet(formatid, species.name, candidate, kind)) return candidate;
    }
  }
  return null;
}

export function generateMegaSet(species, megaStoneName, formatid, kind = "singles") {
  const dex = dexFor(formatid);
  const baseOf = dex.species.get(species.baseSpecies);
  const learnset = dex.species.getLearnsetData(species.id)?.learnset || dex.species.getLearnsetData(baseOf.id)?.learnset || {};
  const it = dex.items.get(megaStoneName);
  const megaTargetName = it.megaStone ? Object.values(it.megaStone)[0] : null;
  const megaSpecies = megaTargetName ? dex.species.get(megaTargetName) : species;
  return buildRoleSet(dex, species, megaSpecies.exists ? megaSpecies : species, learnset, formatid, kind, { forcedItem: it.name, mega: true });
}

export function generateFallbackSet(species, formatid, kind = "singles") {
  const dex = dexFor(formatid);
  const baseOf = dex.species.get(species.baseSpecies);
  const learnset = dex.species.getLearnsetData(species.id)?.learnset || dex.species.getLearnsetData(baseOf.id)?.learnset || {};
  const megaStones = dex.items.all()
    .filter(it => it.exists && !it.isNonstandard && it.megaStone && Object.keys(it.megaStone).some(k => toID(k) === species.id || toID(k) === baseOf.id))
    .map(it => it.name);
  if (megaStones.length) {
    const megaSet = generateMegaSet(species, megaStones[0], formatid, kind);
    if (megaSet) return megaSet;
  }
  return buildRoleSet(dex, species, species, learnset, formatid, kind);
}

export function generateIdealSets(species, formatid, kind = "singles") {
  const dex = dexFor(formatid);
  const baseOf = dex.species.get(species.baseSpecies);
  const learnset = dex.species.getLearnsetData(species.id)?.learnset || dex.species.getLearnsetData(baseOf.id)?.learnset || {};
  const out = [];
  const usedItems = new Set();

  const pushUnique = set => {
    if (!set) return;
    const itemId = toID(set.items[0]);
    if (usedItems.has(itemId)) return;
    usedItems.add(itemId);
    out.push(set);
  };

  // 1. Legal Mega Stone set first
  const megaStones = dex.items.all()
    .filter(it => it.exists && !it.isNonstandard && it.megaStone && Object.keys(it.megaStone).some(k => toID(k) === species.id || toID(k) === baseOf.id))
    .map(it => it.name);
  for (const stone of megaStones) {
    pushUnique(generateMegaSet(species, stone, formatid, kind));
  }

  // 2. Role-aware standard set
  pushUnique(buildRoleSet(dex, species, species, learnset, formatid, kind));

  // 3. For high-offense species, also consider a Choice/AV 4-attack set if distinct
  const bs = species.baseStats;
  if (out.length < 2 && Math.max(bs.atk, bs.spa) >= 105) {
    pushUnique(buildRoleSet(dex, species, species, learnset, formatid, kind, { preferAllAttacks: true }));
  }

  return out;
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

      const generated = generateIdealSets(species, formatid, kind);
      if (!generated.length) continue;
      list.push({ species: species.name, usage: 0.005, sets: generated });
      existing.add(species.id);
      added.push(`${reg}/${kind}: ${species.name} (${generated.map(s => s.items[0]).join(", ")})`);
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
    console.log(`${dryRun ? "[dry-run] " : ""}Added ${added.length} sample entries:`);
    for (const line of added) console.log(`  - ${line}`);
    if (!dryRun) writeFileSync(RANDOM_SETS_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");
  } else {
    console.log(`${reg}: all legal species already have sample sets.`);
  }
}
