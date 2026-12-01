// Builds src/data/names-ja.json, the Japanese names of every move, item, ability and nature the team builder offers, for a
// player who switches the site to Japanese. The names are the games' own, from PokeAPI's CSV dump (the data is BSD-3; the
// names themselves are the games'): language "ja" first, "ja-Hrkt" where "ja" has none. The Korean table
// (src/data/teamBuilderLocalization.js) is written by hand and stays as it is; English needs no table, Showdown's names are English.
// Keys are Showdown ids (lowercase letters and digits), only those champions-data.json uses; ids PokeAPI does not name yet
// are left out and listed, and the site shows them in English.
//
//   npm run data:names-ja
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseCsv, toId } from "./build-battle-info.mjs";

const BASE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
const OUTPUT = new URL("../src/data/names-ja.json", import.meta.url);
const CHAMPIONS = new URL("../src/data/champions-data.json", import.meta.url);

async function csv(name) {
  const response = await fetch(`${BASE}/${name}.csv`, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`${name}.csv: ${response.status}`);
  return parseCsv(await response.text());
}

// { showdown id: Japanese name } for one kind. Showdown follows the current English name, which can drift from PokeAPI's
// identifier (vice-grip is Vise Grip), so a thing answers to both; "ja" wins over "ja-Hrkt".
export function japaneseNames(things, names, key, lang) {
  const idsOf = new Map(things.map((row) => [row.id, new Set([toId(row.identifier)])]));
  for (const row of names) if (row.local_language_id === lang.en) idsOf.get(row[key])?.add(toId(row.name));
  const out = {};
  for (const want of [lang.ja, lang.hrkt]) {
    for (const row of names) {
      if (row.local_language_id !== want || !row.name) continue;
      for (const id of idsOf.get(row[key]) || []) out[id] ??= row.name;
    }
  }
  return out;
}

export function validateNamesJa(data) {
  const problems = [];
  if (data.moves?.flamethrower !== "かえんほうしゃ") problems.push("moves.flamethrower is not かえんほうしゃ");
  if (data.items?.leftovers !== "たべのこし") problems.push("items.leftovers is not たべのこし");
  if (data.abilities?.intimidate !== "いかく") problems.push("abilities.intimidate is not いかく");
  if (data.natures?.adamant !== "いじっぱり" || Object.keys(data.natures || {}).length !== 25) problems.push("natures are incomplete");
  if (problems.length) throw new Error(`Japanese names failed validation:\n- ${problems.join("\n- ")}`);
  return data;
}

async function main() {
  const languages = await csv("languages");
  const id = (identifier) => languages.find((row) => row.identifier === identifier)?.id;
  const lang = { ja: id("ja"), hrkt: id("ja-hrkt"), en: id("en") };
  if (!lang.ja || !lang.hrkt || !lang.en) throw new Error("no ja, ja-hrkt or en language in languages.csv");

  const data = JSON.parse(readFileSync(CHAMPIONS, "utf8"));
  const kinds = {
    moves: ["move", Object.keys(data.moves)],
    items: ["item", Object.keys(data.items)],
    abilities: ["ability", [...new Set(Object.values(data.pokedex).flatMap((entry) => Object.values(entry.abilities || {})).map(toId))]],
    natures: ["nature", null], // all of them
  };
  const out = {};
  for (const [kind, [one, wanted]] of Object.entries(kinds)) {
    const [things, names] = await Promise.all([csv(kind), csv(`${one}_names`)]);
    const all = japaneseNames(things, names, `${one}_id`, lang);
    const ids = (wanted || Object.keys(all)).filter((key) => key !== "noability");
    const missing = ids.filter((key) => !all[key]).sort();
    out[kind] = Object.fromEntries(ids.filter((key) => all[key]).sort().map((key) => [key, all[key]]));
    console.log(`${kind}: ${Object.keys(out[kind]).length} named, ${missing.length} missing${missing.length ? `: ${missing.join(", ")}` : ""}`);
  }
  const json = `${JSON.stringify(validateNamesJa(out))}\n`;
  writeFileSync(OUTPUT, json);
  console.log(`${fileURLToPath(OUTPUT)}: ${(Buffer.byteLength(json) / 1024).toFixed(0)} KB`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
