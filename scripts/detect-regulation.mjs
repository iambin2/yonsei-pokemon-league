// Detects when Pokémon Showdown launches a new Champions Regulation (e.g. M-E)
// beyond src/data/regulations.json and checks npm for @pkmn/sim updates.
//
// Usage:
//   node scripts/detect-regulation.mjs [--json]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Dex, toID } from "@pkmn/sim";

const SHOWDOWN_FORMATS_URL = "https://raw.githubusercontent.com/smogon/pokemon-showdown/refs/heads/master/config/formats.ts";
const NPM_SIM_URL = "https://registry.npmjs.org/@pkmn/sim/latest";
const MANIFEST_PATH = new URL("../src/data/regulations.json", import.meta.url);
const PKG_PATH = new URL("../package.json", import.meta.url);

export function parseShowdownChampionsFormats(formatsTs) {
  const text = String(formatsTs || "");
  const found = new Map();
  // Match each format block containing BSS Reg M-X or VGC 2026 Reg M-X (excluding Bo3)
  const blockRe = /\{[^{}]*?name:\s*["']\[Gen 9 Champions\] (BSS|VGC \d{4}) Reg (M-[A-Z])["'][\s\S]*?\n\t\},/g;
  for (const match of text.matchAll(blockRe)) {
    const [block, kindLabel, shortName] = match;
    if (/\(Bo3\)/.test(block)) continue;
    const id = shortName.toLowerCase();
    const kind = kindLabel === "BSS" ? "singles" : "doubles";
    const year = kindLabel === "BSS" ? "" : kindLabel.split(" ")[1];
    const formatId = kind === "singles"
      ? `gen9championsbssreg${id.replace(/-/g, "")}`
      : `gen9championsvgc${year}reg${id.replace(/-/g, "")}`;
    const banMatch = block.match(/banlist:\s*\[([\s\S]*?)\]/);
    const banlist = banMatch ? [...banMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]) : [];
    const entry = found.get(id) || { id, shortName, singlesId: null, doublesId: null, banlist: [] };
    if (kind === "singles") {
      entry.singlesId = formatId;
      if (banlist.length) entry.banlist = banlist;
    } else {
      entry.doublesId = formatId;
      if (!entry.banlist.length && banlist.length) entry.banlist = banlist;
    }
    found.set(id, entry);
  }
  return [...found.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function findNextRegulation(manifest, showdownRegs) {
  const known = new Set(Object.keys(manifest.regulations || {}));
  const candidates = showdownRegs.filter(r => !known.has(r.id) && r.singlesId && r.doublesId);
  if (!candidates.length) return null;
  return candidates[candidates.length - 1];
}

export function toRosterNames(speciesName, dex = Dex) {
  const sp = dex.species.get(speciesName);
  if (!sp.exists) return [speciesName];
  if (sp.id === "greninjabond") return ["Greninja [Battle Bond]"];
  if (sp.id === "tatsugiri") return ["Tatsugiri", "Tatsugiri [Droopy Form]", "Tatsugiri [Stretchy Form]"];
  if (sp.forme === "Alola") return [`${sp.baseSpecies} [Alolan Form]`];
  if (sp.forme === "Galar") return [`${sp.baseSpecies} [Galarian Form]`];
  if (sp.forme === "Hisui") return [`${sp.baseSpecies} [Hisuian Form]`];
  if (sp.forme === "F") return [`${sp.baseSpecies} [Female]`];
  return [sp.name];
}

export function extractDeltaFromBanlist(prevBanlist, dex = Dex) {
  const addedPokemon = [];
  const addedItems = [];
  const unknown = [];
  for (const raw of prevBanlist || []) {
    const it = dex.items.get(raw);
    if (it.exists) {
      addedItems.push(it.id);
      continue;
    }
    const sp = dex.species.get(raw);
    if (sp.exists) {
      for (const n of toRosterNames(sp.name, dex)) {
        if (!addedPokemon.includes(n)) addedPokemon.push(n);
      }
      continue;
    }
    unknown.push(raw);
  }
  return { addedPokemon, addedItems: [...new Set(addedItems)].sort(), unknown };
}

export async function detectRegulation() {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
  const pkg = JSON.parse(readFileSync(PKG_PATH, "utf8"));
  const currentSimVersion = String(pkg.devDependencies?.["@pkmn/sim"] || "").replace(/^[^\d]*/, "");

  const [formatsRes, npmRes] = await Promise.all([
    fetch(SHOWDOWN_FORMATS_URL),
    fetch(NPM_SIM_URL),
  ]);
  if (!formatsRes.ok) throw new Error(`Failed to fetch Showdown formats.ts (${formatsRes.status})`);
  const formatsTs = await formatsRes.text();
  const npmSimVersion = npmRes.ok ? (await npmRes.json()).version : currentSimVersion;

  const showdownRegs = parseShowdownChampionsFormats(formatsTs);
  const next = findNextRegulation(manifest, showdownRegs);
  const prevReg = showdownRegs.find(r => r.id === manifest.defaultId) || null;

  if (!next) {
    return {
      upToDate: true,
      ready: false,
      currentId: manifest.defaultId,
      nextId: null,
      nextShortName: null,
      currentSimVersion,
      npmSimVersion,
      simUpgradeAvailable: npmSimVersion !== currentSimVersion,
    };
  }

  const delta = extractDeltaFromBanlist(prevReg?.banlist || []);
  const ready = Boolean(next.singlesId && next.doublesId && delta.unknown.length === 0);
  return {
    upToDate: false,
    ready,
    currentId: manifest.defaultId,
    nextId: next.id,
    nextShortName: next.shortName,
    singlesId: next.singlesId,
    doublesId: next.doublesId,
    addedPokemon: delta.addedPokemon,
    addedItems: delta.addedItems,
    unknownEntries: delta.unknown,
    currentSimVersion,
    npmSimVersion,
    simUpgradeAvailable: npmSimVersion !== currentSimVersion,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const asJson = process.argv.includes("--json");
  const result = await detectRegulation();
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.upToDate) {
    console.log(`Up to date: current regulation is ${result.currentId} (@pkmn/sim ${result.currentSimVersion}, npm ${result.npmSimVersion}).`);
  } else {
    console.log(`New regulation detected: ${result.nextShortName} (${result.nextId}), ready=${result.ready}, +${result.addedPokemon.length} pokemon, +${result.addedItems.length} items.`);
    if (result.unknownEntries.length) console.log("Unknown banlist entries:", result.unknownEntries);
  }
}
