// Builds Regulation M-D sample sets in src/data/random-sets.json directly from
// バトルデータベース チャンピオンズ (champs.pokedb.tokyo) Season M-9 official ranked battle statistics
// (Markdown endpoints: /pokemon/list.md and /pokemon/show/{key}.md), combined with archetype coherence rules
// and optional ranker overrides (scripts/ranker-overrides-md.mjs).
//
// Usage:
//   node scripts/build-pokedb-sets.mjs --fetch [--dry-run]
//   node scripts/build-pokedb-sets.mjs [--dry-run]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { Dex, toID } from "@pkmn/sim";
import * as champions from "@pkmn/mods/champions";
import { formatId, setPool, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { faults, hpAt50, misspent } from "./check-sets.mjs";
import { ALLY_ONLY, idleMoves } from "./setFit.mjs";

const ROOT = new URL("../", import.meta.url);
const RANDOM_SETS_PATH = new URL("src/data/random-sets.json", ROOT);
const NAMES_JA_PATH = new URL("src/data/names-ja.json", ROOT);
const OVERRIDES_PATH = new URL("scripts/ranker-overrides-md.mjs", ROOT);

const DEFAULT_CACHE = "C:/Users/jaebi/.gemini/antigravity/brain/fa298593-4fa5-460d-a71a-273bbdc2d483/scratch/pokedb-s9-cache";
const SEASON = 9;
const REG_ID = "m-d";
const MAJOR_RANK = 80;

const dex = Dex.mod("champions", champions);
const namesJa = JSON.parse(readFileSync(NAMES_JA_PATH, "utf8"));

// Reverse maps: Japanese -> English canonical name
const jaToEn = {
  moves: new Map(),
  items: new Map(),
  abilities: new Map(),
  natures: new Map(),
};
for (const [k, v] of Object.entries(namesJa.moves || {})) jaToEn.moves.set(v, dex.moves.get(k).name || k);
for (const [k, v] of Object.entries(namesJa.items || {})) jaToEn.items.set(v, dex.items.get(k).name || k);
for (const [k, v] of Object.entries(namesJa.abilities || {})) jaToEn.abilities.set(v, dex.abilities.get(k).name || k);
for (const [k, v] of Object.entries(namesJa.natures || {})) jaToEn.natures.set(v, dex.natures.get(k).name || k);

// Extra Japanese names missing or differing in names-ja.json (e.g., new Champions Mega Stones)
const EXTRA_ITEMS = {
  "ヒードラナイト": "Heatranite",
  "ラティアスナイト": "Latiasite",
  "ラティオスナイト": "Latiosite",
  "シャリタツナイト": "Tatsugirinite",
  "ガブリアスナイトＺ": "Garchompite Z",
  "ガブリアスナイトZ": "Garchompite Z",
  "ルカリオナイトＺ": "Lucarionite Z",
  "ルカリオナイトZ": "Lucarionite Z",
  "アブソルナイトＺ": "Absolite Z",
  "アブソルナイトZ": "Absolite Z",
  "ライチュウナイトＸ": "Raichunite X",
  "ライチュウナイトX": "Raichunite X",
  "ライチュウナイトＹ": "Raichunite Y",
  "ライチュウナイトY": "Raichunite Y",
  "リザードナイトＸ": "Charizardite X",
  "リザードナイトX": "Charizardite X",
  "リザードナイトＹ": "Charizardite Y",
  "リザードナイトY": "Charizardite Y",
  "カイリュナイト": "Dragoninite",
  "メガニウムナイト": "Meganiumite",
  "オーダイルナイト": "Feraligite",
  "エンブオーナイト": "Emboarite",
  "ゲッコウガナイト": "Greninjite",
  "マフォクシナイト": "Delphoxite",
  "ブリガロナイト": "Chesnaughtite",
  "フラエッテナイト": "Floettite",
  "ピクシナイト": "Clefablite",
  "ウツボットナイト": "Victreebelite",
  "スターミナイト": "Starminite",
  "エアームドナイト": "Skarmorite",
  "ユキメノコナイト": "Froslassite",
  "ドラミドナイト": "Dragalgite",
  "ジジーロナイト": "Drampanite",
  "セグレイブナイト": "Baxcalibrite",
  "キラフロルナイト": "Glimmoranite",
  "スコヴィラナイト": "Scovillainite",
  "グソクムシャナイト": "Golisopite",
  "ムクホークナイト": "Staraptite",
  "カエンジシナイト": "Pyroarite",
  "チリーンナイト": "Chimechite",
  "タイレーツナイト": "Falinksite",
  "カラマネロナイト": "Malamarite",
  "ルチャブルナイト": "Hawluchanite",
  "ガメノデスナイト": "Barbaracite",
  "ペンドラーナイト": "Scolipite",
  "ズルズキンナイト": "Scraftinite",
  "シビルドンナイト": "Eelektrossite",
  "シャンデラナイト": "Chandelurite",
  "ゴルーグナイト": "Golurkite",
  "マギアナナイト": "Magearnite",
  "バサギリナイト": "Kleavor",
  "ようせいのハネ": "Fairy Feather",
  "ものまねハーブ": "Mirror Herb",
  "クリアチャーム": "Clear Amulet",
  "おんみつマント": "Covert Cloak",
  "いかさまダイス": "Loaded Dice",
  "パンチグローブ": "Punching Glove",
  "ブーストエナジー": "Booster Energy",
  "からぶりほけん": "Blunder Policy",
  "のどスプレー": "Throat Spray",
  "ルームサービス": "Room Service",
  "あつぞこブーツ": "Heavy-Duty Boots",
};
for (const [ja, en] of Object.entries(EXTRA_ITEMS)) {
  if (!jaToEn.items.has(ja) && dex.items.get(en).exists) jaToEn.items.set(ja, dex.items.get(en).name);
}
// ながねぎ is two items in the engine: the older games' Stick, which this format refuses, and Leek
jaToEn.items.set("ながねぎ", "Leek");

// Build pokedex number -> species list for key resolution (e.g. "0485-00" -> "Heatran")
const BY_NUM = new Map();
for (const s of dex.species.all()) {
  if (s.num <= 0 || s.isMega) continue;
  const arr = BY_NUM.get(s.num) || [];
  arr.push(s);
  BY_NUM.set(s.num, arr);
}

const FORM_HINT_TO_SUFFIX = [
  [/アローラ/, "Alola"],
  [/ヒスイ/, "Hisui"],
  [/ガラル/, "Galar"],
  [/ブレイズ/, "Paldea-Blaze"],
  [/ウォーター/, "Paldea-Aqua"],
  [/コンバット/, "Paldea-Combat"],
  [/きずなへんげ/, "Bond"],
  [/えいえんのはな/, "Eternal"],
  [/ヒートロトム/, "Heat"],
  [/ウォッシュロトム/, "Wash"],
  [/フロストロトム/, "Frost"],
  [/スピンロトム/, "Fan"],
  [/カットロトム/, "Mow"],
  [/メス/, "F"],
  [/ローなすがた|\(ロー\)/, "Low-Key"],
  [/れいじゅう/, "Therian"],
  [/けしん/, "Incarnate"],
  [/オリジン/, "Origin"],
  [/あかつき/, "Bloodmoon"],
  [/がいとう/, "Unbound"],
  [/たそがれ/, "Dusk"],
  [/まよなか/, "Midnight"],
  [/こだま/, "Small"],
  [/おおだま/, "Large"],
  [/ギガだま/, "Super"],
  [/グリーン/, ""],
  [/ブルー/, "Blue"],
  [/イエロー/, "Yellow"],
  [/ホワイト/, "White"],
  [/たれた/, "Droopy"],
  [/のびた/, "Stretchy"],
  [/れんげき/, "Rapid-Strike"],
  [/いちげき/, "Single-Strike"],
];

function resolveSpecies(key, jaName) {
  const [numStr, formIdxStr] = key.split("-");
  const num = Number(numStr);
  const candidates = BY_NUM.get(num) || [];
  if (!candidates.length) return null;
  if (candidates.length === 1) return candidates[0].name;

  // Check explicit form hints in Japanese name
  for (const [re, suffix] of FORM_HINT_TO_SUFFIX) {
    if (re.test(jaName)) {
      if (!suffix) break;
      const hit = candidates.find(c => toID(c.forme) === toID(suffix) || c.name.endsWith(`-${suffix}`));
      if (hit) return hit.name;
    }
  }
  // Rotom direct names
  if (num === 479) {
    if (jaName.includes("ヒート")) return "Rotom-Heat";
    if (jaName.includes("ウォッシュ")) return "Rotom-Wash";
    if (jaName.includes("フロスト")) return "Rotom-Frost";
    if (jaName.includes("スピン")) return "Rotom-Fan";
    if (jaName.includes("カット")) return "Rotom-Mow";
  }
  // Base form for "-00"
  const formIdx = Number(formIdxStr || 0);
  if (formIdx === 0) {
    const base = candidates.find(c => !c.forme);
    if (base) return base.name;
  }
  // Fallback by non-cosmetic formes order or base
  const base = candidates.find(c => !c.forme) || candidates[0];
  if (num === 658 && formIdx === 1) return "Greninja-Bond";
  if (num === 876 && formIdx === 1) return "Indeedee-F";
  if (num === 902 && formIdx === 1) return "Basculegion-F";
  if (num === 670 && formIdx >= 1) {
    const et = candidates.find(c => c.forme === "Eternal");
    if (et) return et.name;
  }
  if (num === 849 && formIdx === 1) return "Toxtricity-Low-Key";
  return base.name;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchCached(url, cacheFile, allowFetch) {
  if (existsSync(cacheFile)) return readFileSync(cacheFile, "utf8");
  if (!allowFetch) throw new Error(`Missing cache file ${cacheFile} (run with --fetch)`);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "YPL-SampleBuilder/1.0 (+https://league.pokeyonsei.com)" } });
    if (res.ok) {
      const text = await res.text();
      writeFileSync(cacheFile, text, "utf8");
      return text;
    }
    if (res.status === 429 || res.status >= 500) {
      await sleep(1000 * (attempt + 1));
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  throw new Error(`Failed after retries: ${url}`);
}

function parseListMd(md) {
  const rows = [];
  for (const line of md.split("\n")) {
    if (!line.startsWith("|")) continue;
    const m = /^\|\s*(\d+)\s*\|\s*\[([^\]]+)\]\([^)]+\)\s*\|\s*(\d{4}-\d{2})\s*\|/.exec(line);
    if (m) rows.push({ rank: Number(m[1]), jaName: m[2].trim(), key: m[3] });
  }
  return rows;
}

function parseSectionTable(md, heading) {
  const idx = md.indexOf(`\n## ${heading}`);
  if (idx === -1) return [];
  const rest = md.slice(idx + 1);
  const next = rest.indexOf("\n## ");
  const block = next === -1 ? rest : rest.slice(0, next);
  const rows = [];
  for (const line of block.split("\n")) {
    if (!line.startsWith("|") || line.startsWith("| ---") || line.startsWith("| 順位")) continue;
    const cols = line.split("|").slice(1, -1).map(c => c.trim());
    if (cols.length >= 3 && /^\d+$/.test(cols[0])) rows.push(cols);
  }
  return rows;
}

const STAT_LETTER = { H: "hp", A: "atk", B: "def", C: "spa", D: "spd", S: "spe" };
function parseEvString(str) {
  const evs = {};
  for (const part of str.trim().split(/\s+/)) {
    const m = /^([HABCDS])(\d+)$/.exec(part);
    if (m) evs[STAT_LETTER[m[1]]] = Number(m[2]);
  }
  const sum = Object.values(evs).reduce((a, b) => a + b, 0);
  if (!sum || sum > 66 || Object.values(evs).some(v => v < 0 || v > 32)) return null;
  return evs;
}

function parsePokemonMd(md) {
  const moves = parseSectionTable(md, "採用技").map(c => ({ ja: c[1], pct: parseFloat(c[2]) || 0 }));
  const abilities = parseSectionTable(md, "特性").map(c => ({ ja: c[1], pct: parseFloat(c[2]) || 0 }));
  const natures = parseSectionTable(md, "能力補正（性格）").map(c => ({ ja: c[1].replace(/（.*$/, "").trim(), pct: parseFloat(c[2]) || 0 }));
  const items = parseSectionTable(md, "持ち物").map(c => ({ ja: c[1], pct: parseFloat(c[2]) || 0 }));
  const spreads = parseSectionTable(md, "能力ポイント配分").map(c => ({ evs: parseEvString(c[1]), raw: c[1], pct: parseFloat(c[2]) || 0 })).filter(s => s.evs);
  return { moves, abilities, natures, items, spreads };
}

const unmapped = { species: new Set(), moves: new Set(), items: new Set(), abilities: new Set(), natures: new Set() };
const mapMove = ja => { const en = jaToEn.moves.get(ja); if (!en) unmapped.moves.add(ja); return en; };
const mapItem = ja => {
  if (!ja || ja === "持ち物なし" || ja === "なし") return null;
  const en = jaToEn.items.get(ja);
  if (!en) unmapped.items.add(ja);
  return en;
};
const mapAbility = ja => { const en = jaToEn.abilities.get(ja); if (!en) unmapped.abilities.add(ja); return en; };
const mapNature = ja => { const en = jaToEn.natures.get(ja); if (!en) unmapped.natures.add(ja); return en; };

const NO_STATUS = new Set(["choicescarf", "choiceband", "choicespecs", "assaultvest"]);
const CHOICE_OK = new Set(["trick", "switcheroo", "healingwish", "memento", "transform"]);
const SCREENS = new Set(["reflect", "lightscreen", "auroraveil"]);
const RECOVERY = new Set(["recover", "roost", "slackoff", "softboiled", "moonlight", "morningsun", "synthesis", "shoreup", "milkdrink", "strengthsap", "wish", "rest", "healorder"]);
const CHARGE_MOVES = new Set(["solarbeam", "solarblade", "meteorbeam", "electroshot", "skyattack", "skullbash", "geomancy"]);
const WEATHER_ROCK_MOVES = { heatrock: ["sunnyday"], damprock: ["raindance"], smoothrock: ["sandstorm"], icyrock: ["snowscape", "chillyreception"] };
const WEATHER_ROCK_ABS = { heatrock: ["drought"], damprock: ["drizzle"], smoothrock: ["sandstream"], icyrock: ["snowwarning"] };

function isLegal(formatid, species, set, kind) {
  const errs = validateTeam(formatid, [{
    name: "", species, ability: set.ability, item: set.items[0],
    moves: set.moves, nature: set.nature, evs: set.evs, level: 50,
  }]);
  if (errs) return false;
  if (faults(species, set, kind).length > 0) return false;
  if (misspent(set).length > 0) return false;
  const it = dex.items.get(set.items[0]);
  const mega = it.megaStone?.[species];
  const fitAb = mega ? dex.species.get(mega).abilities[0] : set.ability;
  if (!set.from && idleMoves({ kind, ability: fitAb, item: set.items[0], moves: set.moves }).length > 0) return false;
  return true;
}

function adjustBellyDrumHp(species, evs) {
  const hp = hpAt50(species, evs);
  if (hp == null || hp % 2 === 0) return evs;
  const copy = { ...evs };
  if ((copy.hp || 0) >= 1) {
    copy.hp -= 1;
    if ((copy.def || 0) < 32) copy.def = (copy.def || 0) + 1;
    else if ((copy.spd || 0) < 32) copy.spd = (copy.spd || 0) + 1;
  } else {
    copy.hp = (copy.hp || 0) + 1;
    const drain = ["spd", "def", "spe", "atk", "spa"].find(s => (copy[s] || 0) > 0);
    if (drain) copy[drain] -= 1;
  }
  return copy;
}

function pickAbilityFor(species, item, parsedAbilities) {
  const sp = dex.species.get(species);
  const legalAbs = Object.values(sp.abilities);
  const iid = toID(item);
  if (iid === "toxicorb" && legalAbs.includes("Poison Heal")) return "Poison Heal";
  if (iid === "flameorb" && legalAbs.includes("Guts")) return "Guts";
  for (const a of parsedAbilities) {
    const en = mapAbility(a.ja);
    if (en && legalAbs.includes(en)) return en;
  }
  return sp.abilities[0];
}

function determineLeaning(species, item, parsedMoves) {
  const sp = dex.species.get(species);
  const it = dex.items.get(item);
  const iid = it.id;
  if (iid === "choiceband") return "Physical";
  if (iid === "choicespecs") return "Special";
  if (it.megaStone?.[species]) {
    const mega = dex.species.get(it.megaStone[species]);
    if (toID(mega.abilities[0]) === "toughclaws") return "Physical";
    if (mega.baseStats.spa >= mega.baseStats.atk + 8) return "Special";
    if (mega.baseStats.atk >= mega.baseStats.spa + 8) return "Physical";
  }
  let phys = 0, spec = 0;
  for (const m of parsedMoves) {
    const en = mapMove(m.ja);
    if (!en) continue;
    const mv = dex.moves.get(en);
    if (mv.category === "Physical") phys += m.pct;
    else if (mv.category === "Special") spec += m.pct;
  }
  if (phys > spec * 1.15) return "Physical";
  if (spec > phys * 1.15) return "Special";
  return sp.baseStats.atk >= sp.baseStats.spa ? "Physical" : "Special";
}

function buildMovesForItem(formatid, species, ability, item, leaning, parsedMoves, kind) {
  const iid = toID(item);
  const it = dex.items.get(iid);
  const mega = it.megaStone?.[species];
  const battleAb = mega ? dex.species.get(mega).abilities[0] : ability;
  const noStatus = NO_STATUS.has(iid);

  // Score candidate moves for this specific archetype
  const pool = [];
  for (const m of parsedMoves) {
    const en = mapMove(m.ja);
    if (!en) continue;
    const mv = dex.moves.get(en);
    if (!mv.exists) continue;
    if (kind === "singles" && ALLY_ONLY.has(mv.id)) continue;
    if (noStatus && mv.category === "Status" && !(iid.startsWith("choice") && CHOICE_OK.has(mv.id))) continue;
    if (iid === "focussash" && RECOVERY.has(mv.id)) continue;
    if (validateTeam(formatid, [{ name: "", species, ability, item, moves: [en], nature: "Serious", evs: { hp: 2 }, level: 50 }])) continue;

    let score = m.pct;
    if (mv.category === "Physical" && leaning === "Special") score *= 0.15;
    if (mv.category === "Special" && leaning === "Physical") score *= 0.15;
    // Archetype differentiation by item
    if (["lifeorb", "choiceband", "choicespecs", "assaultvest"].includes(iid) && (SCREENS.has(mv.id) || mv.id === "stealthrock")) continue;
    if ((iid === "leftovers" || iid === "rockyhelmet") && (RECOVERY.has(mv.id) || mv.category === "Status")) score *= 1.35;
    if ((it.megaStone || iid === "focussash" || iid === "lumberry") && mv.target === "self" && mv.boosts && (mv.boosts.atk > 0 || mv.boosts.spa > 0)) score *= 1.25;
    // Slight preference for Protect in doubles when usage is decent
    if (kind === "doubles" && mv.id === "protect") score *= 1.1;
    // In singles, only keep Protect if it actually synergizes
    pool.push({ en, mv, score, rawPct: m.pct });
  }
  pool.sort((a, b) => b.score - a.score);

  const chosen = [];
  const tryAdd = en => {
    if (chosen.includes(en) || chosen.length >= 4) return false;
    const cand = [...chosen, en];
    // Avoid overlapping same-type plain attacks or double recovery/setup/protect
    const f = faults(species, { ability, items: [item], moves: cand, nature: "Serious", evs: { hp: 32, atk: 17, spd: 17 } }, kind);
    const badOverlap = f.some(msg => msg.includes("겹침") || msg.includes("방어 기술이 둘") || msg.includes("물리 기술이 없음") && false);
    if (badOverlap) return false;
    chosen.push(en);
    return true;
  };

  // Mandatory item synergy first
  if (iid === "lightclay") {
    const scr = pool.find(p => SCREENS.has(p.mv.id));
    if (scr) tryAdd(scr.en);
  }
  if (iid === "powerherb") {
    const ch = pool.find(p => CHARGE_MOVES.has(p.mv.id));
    if (ch) tryAdd(ch.en);
  }
  if (iid === "loadeddice") {
    const mh = pool.find(p => p.mv.multihit);
    if (mh) tryAdd(mh.en);
  }
  if (iid === "throatspray") {
    const snd = pool.find(p => p.mv.flags?.sound && p.mv.category !== "Status");
    if (snd) tryAdd(snd.en);
  }
  if (WEATHER_ROCK_MOVES[iid] && !WEATHER_ROCK_ABS[iid].includes(toID(battleAb))) {
    const wm = pool.find(p => WEATHER_ROCK_MOVES[iid].includes(p.mv.id));
    if (wm) tryAdd(wm.en);
  }

  for (const p of pool) {
    if (chosen.length >= 4) break;
    if (kind === "singles" && idleMoves({ kind, ability: battleAb, item, moves: [...chosen, p.en] }).includes(p.en)) continue;
    tryAdd(p.en);
  }

  // Re-check idleMoves in singles (in case Protect was added before Wish/Toxic)
  if (kind === "singles") {
    const idle = new Set(idleMoves({ kind, ability: battleAb, item, moves: chosen }));
    if (idle.size) {
      const filtered = chosen.filter(m => !idle.has(m));
      for (const p of pool) {
        if (filtered.length >= 4) break;
        if (!filtered.includes(p.en) && !idleMoves({ kind, ability: battleAb, item, moves: [...filtered, p.en] }).includes(p.en)) {
          filtered.push(p.en);
        }
      }
      return filtered;
    }
  }
  return chosen;
}

function pickNatureAndSpread(species, item, moves, leaning, parsedNatures, parsedSpreads) {
  const mvs = moves.map(m => dex.moves.get(m));
  const physCount = mvs.filter(m => m.category === "Physical" && !["bodypress", "foulplay"].includes(m.id)).length;
  const specCount = mvs.filter(m => m.category === "Special").length;
  const hasTrickRoom = mvs.some(m => m.id === "trickroom" || m.id === "gyroball");
  const iid = toID(item);

  const natureOk = natName => {
    const n = dex.natures.get(natName);
    if (!n.exists) return false;
    if (n.plus === "atk" && !physCount) return false;
    if (n.plus === "spa" && !specCount && physCount) return false;
    if (n.minus === "atk" && physCount >= 2 && !specCount) return false;
    if (n.minus === "spa" && specCount >= 2 && !physCount) return false;
    if (leaning === "Special" && (n.plus === "atk" || n.minus === "spa")) return false;
    if (leaning === "Physical" && (n.plus === "spa" || n.minus === "atk")) return false;
    if (hasTrickRoom && n.plus === "spe") return false;
    return true;
  };

  let nature = null;
  for (const n of parsedNatures) {
    const en = mapNature(n.ja);
    if (en && natureOk(en)) { nature = en; break; }
  }
  if (!nature) {
    if (hasTrickRoom) nature = physCount >= specCount ? "Brave" : "Quiet";
    else if (leaning === "Physical") nature = "Adamant";
    else nature = "Modest";
  }

  const spreadOk = evs => {
    if (iid === "choicescarf" && (evs.spe || 0) < 10 && toID(species) !== "ditto") return false;
    if (["lifeorb", "choiceband", "choicespecs", "expertbelt"].includes(iid) && (evs.atk || 0) < 10 && (evs.spa || 0) < 10) return false;
    if ((evs.atk || 0) >= 20 && !physCount && specCount) return false;
    if ((evs.spa || 0) >= 20 && !specCount && physCount) return false;
    if (leaning === "Special" && (evs.atk || 0) >= 12) return false;
    if (leaning === "Physical" && (evs.spa || 0) >= 12) return false;
    const statusLen = mvs.filter(m => m.category === "Status").length;
    const nat = dex.natures.get(nature);
    if (!statusLen && physCount >= 3 && (evs.atk || 0) < 10 && nat.plus !== "atk" && !["Huge Power", "Pure Power"].includes(dex.species.get(species).abilities[0])) return false;
    if (!statusLen && specCount >= 3 && (evs.spa || 0) < 10 && nat.plus !== "spa") return false;
    return true;
  };

  let evs = null;
  for (const s of parsedSpreads) {
    if (spreadOk(s.evs)) { evs = { ...s.evs }; break; }
  }
  if (!evs) {
    if (iid === "choicescarf") {
      evs = leaning === "Physical" ? { hp: 2, atk: 32, spe: 32 } : { hp: 2, spa: 32, spe: 32 };
    } else if (hasTrickRoom) {
      evs = leaning === "Physical" ? { hp: 32, atk: 32, spd: 2 } : { hp: 32, spa: 32, spd: 2 };
    } else if (physCount && !specCount) {
      evs = dex.species.get(species).baseStats.spe >= 80 ? { hp: 2, atk: 32, spe: 32 } : { hp: 32, atk: 32, spd: 2 };
    } else if (specCount && !physCount) {
      evs = dex.species.get(species).baseStats.spe >= 80 ? { hp: 2, spa: 32, spe: 32 } : { hp: 32, spa: 32, spd: 2 };
    } else {
      evs = { hp: 32, def: 17, spd: 17 };
    }
  }
  if (mvs.some(m => m.id === "bellydrum")) evs = adjustBellyDrumHp(species, evs);
  return { nature, evs };
}

function buildSetsForSpecies(formatid, species, rank, parsed, kind, existingEntry) {
  const isMajor = rank <= MAJOR_RANK;
  const probeMove = parsed.moves.map(m => mapMove(m.ja)).find(en => en && dex.moves.get(en).exists && !validateTeam(formatid, [{ name: "", species, ability: dex.species.get(species).abilities[0], moves: [en], nature: "Serious", evs: { hp: 2 }, level: 50 }])) || "Protect";
  const candidateItems = [];
  for (const it of parsed.items) {
    const en = mapItem(it.ja);
    if (!en) continue;
    if (validateTeam(formatid, [{ name: "", species, ability: dex.species.get(species).abilities[0], item: en, moves: [probeMove], nature: "Serious", evs: { hp: 2 }, level: 50 }])) continue;
    candidateItems.push({ en, pct: it.pct, isMega: Boolean(dex.items.get(en).megaStone?.[species]) });
  }

  // Pick archetypes: major species keep distinct roles/items >= 8% (or Mega >= 3%), up to 4; minor keeps #1
  const selected = [];
  const megaItems = candidateItems.filter(c => c.isMega && c.pct >= 3.0);
  if (megaItems.length >= 2) {
    for (const m of megaItems) selected.push(m);
  }
  for (const c of candidateItems) {
    if (selected.some(s => s.en === c.en)) continue;
    if (!selected.length) { selected.push(c); continue; }
    if (!isMajor) break;
    if (selected.length >= 4) break;
    if (c.pct >= (c.isMega ? 3.0 : 8.0)) selected.push(c);
  }

  const built = [];
  for (const sel of selected) {
    const ability = pickAbilityFor(species, sel.en, parsed.abilities);
    const leaning = determineLeaning(species, sel.en, parsed.moves);
    const moves = buildMovesForItem(formatid, species, ability, sel.en, leaning, parsed.moves, kind);
    if (!moves.length) continue;
    const { nature, evs } = pickNatureAndSpread(species, sel.en, moves, leaning, parsed.natures, parsed.spreads);
    const set = {
      weight: sel.pct,
      ability,
      items: [sel.en],
      moves,
      nature,
      evs,
      ...(sel.isMega ? { mega: true } : {}),
    };
    if (isLegal(formatid, species, set, kind)) {
      built.push(set);
    }
  }

  // Fallback to existing legal sets if pokedb yielded nothing legal
  if (!built.length && existingEntry?.sets?.length) {
    const fallback = existingEntry.sets.filter(s => !s.ypl && isLegal(formatid, species, s, kind));
    if (fallback.length) return fallback;
  }

  // Normalize weights with 0.10 floor for multi-set species
  if (built.length > 1) {
    const total = built.reduce((s, b) => s + b.weight, 0) || 1;
    built.forEach(b => { b.weight /= total; });
    const low = built.filter(b => b.weight < 0.1);
    if (low.length) {
      const rest = built.filter(b => b.weight >= 0.1);
      const restSum = rest.reduce((s, b) => s + b.weight, 0) || 1;
      low.forEach(b => { b.weight = 0.1; });
      rest.forEach(b => { b.weight *= (1 - 0.1 * low.length) / restSum; });
    }
    built.forEach(b => { b.weight = Math.round(b.weight * 100) / 100; });
    built.sort((a, b) => b.weight - a.weight);
  } else if (built.length === 1) {
    built[0].weight = 1;
  }
  return built;
}

async function run() {
  const argv = process.argv.slice(2);
  const allowFetch = argv.includes("--fetch");
  const dryRun = argv.includes("--dry-run");
  const cacheIdx = argv.indexOf("--cache");
  const cacheDir = cacheIdx !== -1 && argv[cacheIdx + 1] ? argv[cacheIdx + 1] : DEFAULT_CACHE;
  mkdirSync(cacheDir, { recursive: true });

  let overrides = null;
  if (existsSync(OVERRIDES_PATH)) {
    const mod = await import(pathToFileURL(OVERRIDES_PATH.pathname.replace(/^\/([A-Za-z]:)/, "$1")).href);
    overrides = mod.RANKER_OVERRIDES_MD || null;
  }

  const data = JSON.parse(readFileSync(RANDOM_SETS_PATH, "utf8"));
  const existingMd = data[REG_ID] || { singles: [], doubles: [] };

  for (const [kind, rule] of [["singles", 0], ["doubles", 1]]) {
    const formatid = formatId(REG_ID, kind);
    const listUrl = `https://champs.pokedb.tokyo/pokemon/list.md?season=${SEASON}&rule=${rule}`;
    const listCache = `${cacheDir}/s${SEASON}_r${rule}_list.md`;
    const listMd = await fetchCached(listUrl, listCache, allowFetch);
    const rows = parseListMd(listMd);
    console.log(`[${kind}] list rows: ${rows.length}`);

    // Fetch details with bounded concurrency (4) + polite delay
    const parsedBySpecies = new Map();
    const queue = [...rows];
    let fetched = 0;
    async function worker() {
      while (queue.length) {
        const row = queue.shift();
        const showUrl = `https://champs.pokedb.tokyo/pokemon/show/${row.key}.md?season=${SEASON}&rule=${rule}`;
        const showCache = `${cacheDir}/s${SEASON}_r${rule}_${row.key}.md`;
        const wasCached = existsSync(showCache);
        const md = await fetchCached(showUrl, showCache, allowFetch);
        if (!wasCached) { fetched++; await sleep(110); }
        const sp = resolveSpecies(row.key, row.jaName);
        if (!sp) { unmapped.species.add(`${row.key} ${row.jaName}`); continue; }
        if (!parsedBySpecies.has(sp)) parsedBySpecies.set(sp, { rank: row.rank, ...parsePokemonMd(md) });
      }
    }
    await Promise.all(Array.from({ length: 4 }, () => worker()));
    console.log(`[${kind}] parsed ${parsedBySpecies.size} species (newly fetched: ${fetched})`);

    const existingMap = new Map((existingMd[kind] || []).map(e => [e.species, e]));
    const pool = setPool(formatid);
    const allSpecies = new Set([...pool.map(e => e.species), ...existingMap.keys()]);

    const newEntries = [];
    for (const species of allSpecies) {
      const ex = existingMap.get(species);
      const ov = overrides?.[kind]?.[species];
      let sets = null;
      let rank = parsedBySpecies.get(species)?.rank ?? 999;

      if (ov?.length) {
        const validOv = ov.filter(s => isLegal(formatid, species, s, kind));
        if (validOv.length) sets = validOv;
      }
      if (!sets && parsedBySpecies.has(species)) {
        sets = buildSetsForSpecies(formatid, species, rank, parsedBySpecies.get(species), kind, ex);
      }
      if (!sets?.length && ex?.sets?.length) {
        sets = ex.sets.filter(s => !s.ypl);
      }
      if (!sets?.length) continue;

      const usage = Math.max(0.0001, Number((1 / (rank + 5)).toFixed(6)));
      newEntries.push({
        species,
        usage: parsedBySpecies.has(species) ? usage : (ex?.usage ?? 0.0001),
        sets,
      });
    }

    // Sort by usage descending (matches pokedb Season M-9 rank)
    newEntries.sort((a, b) => b.usage - a.usage || a.species.localeCompare(b.species));
    data[REG_ID][kind] = newEntries;
    const totalSets = newEntries.reduce((s, e) => s + e.sets.length, 0);
    console.log(`[${kind}] output: ${newEntries.length} species, ${totalSets} sets`);
  }

  console.log("Unmapped summary:", {
    species: [...unmapped.species],
    moves: [...unmapped.moves].slice(0, 15),
    items: [...unmapped.items],
    abilities: [...unmapped.abilities],
    natures: [...unmapped.natures],
  });

  if (!dryRun) {
    data.source = "バトルデータベース チャンピオンズ (champs.pokedb.tokyo) Season M-9 + Smogon Champions ladder";
    data.built = new Date().toISOString().slice(0, 10);
    writeFileSync(RANDOM_SETS_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");
    console.log("Updated src/data/random-sets.json");
  }
}

run().catch(e => { console.error(e); process.exit(1); });
