// Gen 9 National Dex 전체 합법 최종진화 포켓몬 드래프트 풀, 종족별 카탈로그(특성/기술폭/메가스톤), 기본 합법 세트 생성기.
import { Dex, toID } from "@pkmn/sim";
import { validateTeam } from "./engine.mjs";
import { FOUR_GIMMICKS_FORMAT_ID, registerFourGimmicksFormat } from "./fourGimmicks.mjs";

let cachedPool = null;
let cachedMegaMap = null;

function getMegaMap(dex = Dex) {
  if (cachedMegaMap && dex === Dex) return cachedMegaMap;
  const map = new Map();
  for (const item of dex.items.all()) {
    if (!item.exists || !item.megaStone) continue;
    const users = typeof item.megaStone === "object"
      ? Object.keys(item.megaStone).map(toID)
      : [toID(item.megaEvolves || item.itemUser?.[0] || "")].filter(Boolean);
    for (const u of users) {
      if (!map.has(u)) map.set(u, []);
      map.get(u).push(item.name);
    }
  }
  if (dex === Dex) cachedMegaMap = map;
  return map;
}

function collectRawLearnset(species, dex = Dex) {
  const moves = new Set();
  const visited = new Set();
  let cur = species;
  while (cur && cur.exists && !visited.has(cur.id)) {
    visited.add(cur.id);
    const ls = dex.species.getLearnsetData(cur.id)?.learnset || {};
    for (const [moveId, sources] of Object.entries(ls)) {
      if (!Array.isArray(sources) || !sources.length) continue;
      moves.add(moveId);
    }
    if (!cur.prevo) break;
    cur = dex.species.get(cur.prevo);
  }
  return [...moves];
}

function pickBestDefaultMoves(species, learnsetMoves, dex = Dex) {
  const stabTypes = new Set(species.types || []);
  const atk = species.baseStats?.atk || 80;
  const spa = species.baseStats?.spa || 80;
  const preferCat = atk >= spa ? "Physical" : "Special";

  const scored = [];
  for (const m of learnsetMoves) {
    if (m.category === "Status") {
      let s = 20;
      if (["stealthrock", "spikes", "swordsdance", "nastyplot", "dragondance", "calmmind", "quiverdance", "recover", "roost", "slackoff", "willowisp", "toxic", "thunderwave", "defog"].includes(m.id)) s = 78;
      scored.push({ id: m.id, name: m.name, score: s });
      continue;
    }
    const stab = stabTypes.has(m.type) ? 1.4 : 1.0;
    const catMatch = m.category === preferCat ? 1.25 : 0.7;
    const acc = m.accuracy === true ? 1 : (m.accuracy || 100) / 100;
    const pow = (m.basePower || 60) * stab * catMatch * acc;
    scored.push({ id: m.id, name: m.name, score: pow });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map(x => x.name);
}

function defaultSpreadFor(species, megaStone) {
  const { hp = 80, atk = 80, def = 80, spa = 80, spd = 80, spe = 80 } = species.baseStats || {};
  if (spe >= 80) {
    if (atk >= spa) return { nature: "Jolly", evs: { atk: 252, spe: 252, hp: 4 } };
    return { nature: "Timid", evs: { spa: 252, spe: 252, hp: 4 } };
  }
  if (atk >= spa && atk >= 95) return { nature: "Adamant", evs: { hp: 252, atk: 252, spd: 4 } };
  if (spa >= 95) return { nature: "Modest", evs: { hp: 252, spa: 252, spd: 4 } };
  if (def >= spd) return { nature: "Impish", evs: { hp: 252, def: 252, spd: 4 } };
  return { nature: "Calm", evs: { hp: 252, spd: 252, def: 4 } };
}

export function getSpeciesCatalog(speciesName, dex = Dex) {
  registerFourGimmicksFormat(dex);
  const sp = dex.species.get(speciesName);
  if (!sp.exists) return null;

  const megaMap = getMegaMap(dex);
  const megaStones = megaMap.get(sp.id) || [];
  const abilities = Object.values(sp.abilities || {}).filter(Boolean);
  const rawLearnset = collectRawLearnset(sp, dex);

  const BANNED_MOVES = new Set(["batonpass", "lastrespects", "shedtail", "assist"]);
  const learnset = [];
  for (const id of rawLearnset) {
    if (BANNED_MOVES.has(id)) continue;
    const m = dex.moves.get(id);
    if (!m.exists || m.isZ || m.isMax || m.isNonstandard === "CAP" || m.isNonstandard === "Custom") continue;
    if (m.id === "hiddenpower" || m.id === "return" || m.id === "frustration") {
      // NatDex legal
    }
    learnset.push({
      id: m.id,
      name: m.name,
      type: m.type,
      category: m.category,
      basePower: m.basePower || 0,
      accuracy: m.accuracy === true ? 100 : (m.accuracy || 100),
      pp: m.pp || 0,
    });
  }
  learnset.sort((a, b) => (b.basePower - a.basePower) || a.name.localeCompare(b.name));

  const spread = defaultSpreadFor(sp, megaStones[0]);
  const defaultMoves = pickBestDefaultMoves(sp, learnset, dex);
  const defaultItem = megaStones[0] || (sp.baseStats?.spe >= 85 ? "Life Orb" : "Leftovers");

  const defaultSet = {
    species: sp.name,
    ability: abilities[0] || "",
    item: defaultItem,
    moves: defaultMoves,
    nature: spread.nature,
    evs: spread.evs,
    level: 50,
    dynamaxLevel: 0,
    teraType: sp.types?.[0] || "Normal",
  };

  return {
    num: sp.num,
    species: sp.name,
    types: [...(sp.types || [])],
    baseStats: { ...(sp.baseStats || {}) },
    abilities,
    megaStones,
    learnset,
    defaultSet,
  };
}

export function getNatDexDraftPool(dex = Dex) {
  if (cachedPool && dex === Dex) return cachedPool;
  registerFourGimmicksFormat(dex);
  const megaMap = getMegaMap(dex);
  const pool = [];

  for (const sp of dex.species.all()) {
    if (!sp.exists || sp.num <= 0) continue;
    if (sp.evos && sp.evos.length > 0) continue; // 최종 진화형만 포함
    if (sp.battleOnly || sp.requiredItem || sp.requiredAbility) continue;
    if (sp.isNonstandard === "CAP" || sp.isNonstandard === "Custom" || sp.isNonstandard === "Future") continue;
    if (sp.tags?.includes("Restricted Legendary") || sp.tags?.includes("Mythical")) continue;
    if (sp.tier === "AG" || sp.natDexTier === "AG") continue;
    // 코스메틱 폼 중복 제외 (예: Vivillon 패턴 등)
    if (sp.forme && sp.baseSpecies && dex.species.get(sp.baseSpecies).cosmeticFormes?.includes(sp.name)) continue;

    const cat = getSpeciesCatalog(sp.name, dex);
    if (!cat || cat.learnset.length < 4 || cat.defaultSet.moves.length < 1) continue;
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, [cat.defaultSet]);
    if (problems) continue;

    const megaStones = megaMap.get(sp.id) || [];
    pool.push({
      id: sp.id,
      baseId: toID(sp.baseSpecies || sp.name),
      species: sp.name,
      types: [...(sp.types || [])],
      baseStats: { ...(sp.baseStats || {}) },
      canMega: megaStones.length > 0,
      megaStone: megaStones[0] || "",
    });
  }

  if (dex === Dex) cachedPool = pool;
  return pool;
}

function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildNatDexDraft(rng = Math.random, dex = Dex) {
  const pool = getNatDexDraftPool(dex);
  const used = new Set();
  const take = (candidates, count) => {
    const out = [];
    for (const c of shuffle(candidates, rng)) {
      const key = c.baseId || c.id;
      if (used.has(key)) continue;
      used.add(key);
      out.push({ ...c, types: [...c.types], baseStats: { ...c.baseStats } });
      if (out.length >= count) break;
    }
    return out;
  };

  const megaCandidates = pool.filter(p => p.canMega);
  const slot0 = take(megaCandidates, 3);
  const slots = [slot0];
  for (let i = 1; i < 6; i += 1) {
    slots.push(take(pool, 3));
  }
  return slots;
}

export function buildDefaultTeamFromPicks(speciesList = [], dex = Dex) {
  return (speciesList || []).map(sp => {
    const cat = getSpeciesCatalog(sp, dex);
    return cat ? { ...cat.defaultSet, moves: [...cat.defaultSet.moves], evs: { ...cat.defaultSet.evs } } : null;
  }).filter(Boolean);
}
