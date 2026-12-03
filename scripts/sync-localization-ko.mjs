// Automatically fills missing Korean names in src/data/teamBuilderLocalization.js
// for newly added Champions items (including Mega Stones), moves, and abilities.
//
// Sources:
// 1. PokeAPI official Korean CSV tables (item_names.csv, move_names.csv, ability_names.csv)
// 2. For brand-new Champions Mega Stones not yet in PokeAPI, derives `<한글 종족명>나이트[X|Y|Z]`
//    from champions-data.json's megaStone metadata + speciesNames.koreanByEnglish.
//
// Usage:
//   node scripts/sync-localization-ko.mjs [--dry-run]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { KO } from "../src/data/teamBuilderLocalization.js";

const ROOT = new URL("../", import.meta.url);
const LOC_PATH = new URL("src/data/teamBuilderLocalization.js", ROOT);
const CHAMP_PATH = new URL("src/data/champions-data.json", ROOT);

const POKEAPI_CSV = {
  items: "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/item_names.csv",
  moves: "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/move_names.csv",
  abilities: "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/ability_names.csv",
};

const toID = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function deriveMegaStoneKorean(item, koreanByEnglish) {
  if (!item?.megaStone) return null;
  const baseName = Object.keys(item.megaStone)[0];
  const targetName = Object.values(item.megaStone)[0] || "";
  if (!baseName) return null;
  const koBase = koreanByEnglish?.[baseName.toLowerCase()];
  if (!koBase) return null;
  const suffixMatch = /-Mega-([XYZ])$/i.exec(targetName) || /\s([XYZ])$/i.exec(item.name || "");
  const suffix = suffixMatch ? suffixMatch[1].toUpperCase() : "";
  return `${koBase}나이트${suffix}`;
}

function parsePokeApiKoreanMap(csvText) {
  // Group by numeric ID: language 9 = English, language 3 = Korean
  const enById = new Map();
  const koById = new Map();
  for (const line of String(csvText || "").split(/\r?\n/).slice(1)) {
    const m = /^(\d+),(\d+),"?([^"]*)"?/.exec(line);
    if (!m) continue;
    const [, id, lang, name] = m;
    if (lang === "9") enById.set(id, name);
    else if (lang === "3") koById.set(id, name);
  }
  const out = new Map();
  for (const [id, en] of enById.entries()) {
    const ko = koById.get(id);
    if (ko) out.set(toID(en), ko);
  }
  return out;
}

export async function syncLocalizationKo({ dryRun = false } = {}) {
  const champ = JSON.parse(readFileSync(CHAMP_PATH, "utf8"));
  const koreanByEnglish = champ.speciesNames?.koreanByEnglish || {};

  const missing = {
    items: Object.values(champ.items || {}).filter(it => it.name && (it.isNonstandard == null) && !KO.items[it.id]),
    moves: Object.values(champ.moves || {}).filter(mv => mv.name && !KO.moves[mv.id]),
    abilities: [],
  };

  const additions = { items: {}, moves: {}, abilities: {} };

  // 1. Fetch PokeAPI CSVs only for categories that actually have missing keys
  for (const cat of ["items", "moves"]) {
    if (!missing[cat].length) continue;
    try {
      const res = await fetch(POKEAPI_CSV[cat]);
      if (res.ok) {
        const map = parsePokeApiKoreanMap(await res.text());
        for (const entry of missing[cat]) {
          const ko = map.get(entry.id) || map.get(toID(entry.name));
          if (ko) additions[cat][entry.id] = ko;
        }
      }
    } catch {
      // Offline or PokeAPI unreachable; Mega Stone derivation below still runs.
    }
  }

  // 2. Derive Korean names for brand-new Champions Mega Stones not yet in PokeAPI
  for (const it of missing.items) {
    if (additions.items[it.id]) continue;
    const derived = deriveMegaStoneKorean(it, koreanByEnglish);
    if (derived) additions.items[it.id] = derived;
  }

  const totalAdded = Object.keys(additions.items).length + Object.keys(additions.moves).length;
  if (totalAdded && !dryRun) {
    const updated = {
      moves: { ...KO.moves, ...additions.moves },
      items: { ...KO.items, ...additions.items },
      abilities: { ...KO.abilities, ...additions.abilities },
      natures: KO.natures,
    };
    const out = `// Auto-synced Korean localization table for moves, items, abilities, and natures.\nexport const KO = {\n  moves: ${JSON.stringify(updated.moves)},\n  items: ${JSON.stringify(updated.items)},\n  abilities: ${JSON.stringify(updated.abilities)},\n  natures: ${JSON.stringify(updated.natures)},\n};\n`;
    writeFileSync(LOC_PATH, out, "utf8");
  }
  return additions;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dryRun = process.argv.includes("--dry-run");
  const additions = await syncLocalizationKo({ dryRun });
  console.log(`${dryRun ? "[dry-run] " : ""}Added Korean localizations:`, additions);
}
