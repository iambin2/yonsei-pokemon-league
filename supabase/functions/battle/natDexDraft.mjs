// Gen 9 National Dex 전체 합법 최종진화 포켓몬 드래프트 풀, 종족별 카탈로그(특성/기술폭/메가스톤), 기본 합법 세트 생성기.
import { Dex, toID } from "@pkmn/sim";
import { validateTeam } from "./engine.mjs";
import { FOUR_GIMMICKS_FORMAT_ID, registerFourGimmicksFormat } from "./fourGimmicks.mjs";
import { DRAFT_POOL } from "../../../src/services/worldTournamentDraft.js";
import { shuffle } from "../../../src/services/textId.js";

const CURATED_BY_ID = new Map(DRAFT_POOL.map(m => [toID(m.species), m]));

const TYPE_TO_Z_CRYSTAL = {
  Normal: "Normalium Z",
  Fire: "Firium Z",
  Water: "Waterium Z",
  Electric: "Electrium Z",
  Grass: "Grassium Z",
  Ice: "Icium Z",
  Fighting: "Fightinium Z",
  Poison: "Poisonium Z",
  Ground: "Groundium Z",
  Flying: "Flyinium Z",
  Psychic: "Psychium Z",
  Bug: "Buginium Z",
  Rock: "Rockium Z",
  Ghost: "Ghostium Z",
  Dragon: "Dragonium Z",
  Dark: "Darkinium Z",
  Steel: "Steelium Z",
  Fairy: "Fairium Z",
};

const TRAP_MOVES = new Set([
  // 반동 휴식기
  "hyperbeam", "gigaimpact", "frenzyplant", "blastburn", "hydrocannon", "rockwrecker", "roaroftime", "eternabeam",
  // 2턴 차지기
  "solarbeam", "solarblade", "skullbash", "skyattack", "dig", "fly", "dive", "bounce", "phantomforce",
  "shadowforce", "razorwind", "freezeshock", "iceburn", "meteorbeam", "electroshot",
  // 자폭 / 희생기
  "explosion", "selfdestruct", "mistyexplosion", "finalgambit", "memento", "healingwish", "lunardance",
  // 조건부 함정 / 일격기
  "lastresort", "focuspunch", "dreameater", "belch", "steelroller", "snore", "sleeptalk", "spitup",
  "bide", "endeavor", "flail", "reversal", "fissure", "sheercold", "horndrill", "guillotine",
  "counter", "mirrorcoat", "synchronoise", "burnup", "doubleshock",
]);

const GOOD_STATUS_MOVES = new Set([
  "stealthrock", "spikes", "swordsdance", "nastyplot", "dragondance", "calmmind", "quiverdance",
  "shellsmash", "bulkup", "recover", "roost", "slackoff", "softboiled", "synthesis",
  "morningsun", "moonlight", "shoreup", "willowisp", "toxic", "thunderwave", "defog", "taunt",
]);

const GOOD_UTILITY_ATTACKS = new Set(["uturn", "voltswitch", "flipturn", "knockoff", "rapidspin", "fakeout", "extremespeed", "bulletpunch", "iceshard", "suckerpunch", "aquajet"]);

const EXCLUDED_SPECIES = new Set([
  "unown", "ditto", "wobbuffet", "shedinja", "smeargle", "pyukumuku",
  "delibird", "spinda", "luvdisc", "castform", "kricketune", "ledian", "delcatty",
]);

const STRONG_LOW_BST_ABILITIES = new Set([
  "hugepower", "purepower", "disguise", "prankster", "regenerator", "magicguard", "speedboost", "waterbubble",
]);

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
    if (TRAP_MOVES.has(m.id)) continue;
    if (m.category === "Status") {
      if (!GOOD_STATUS_MOVES.has(m.id)) continue;
      const s = ["stealthrock", "swordsdance", "nastyplot", "dragondance", "quiverdance", "shellsmash", "recover", "roost", "slackoff", "softboiled"].includes(m.id) ? 92 : 78;
      scored.push({ id: m.id, name: m.name, type: m.type, category: m.category, isStab: false, score: s });
      continue;
    }
    const stab = stabTypes.has(m.type) ? 1.45 : 1.0;
    const catMatch = m.category === preferCat ? 1.3 : 0.55;
    const acc = m.accuracy === true ? 1 : (m.accuracy || 100) / 100;
    const accPen = acc < 0.85 ? 0.72 : acc;
    const util = GOOD_UTILITY_ATTACKS.has(m.id) ? 16 : 0;
    const bp = m.basePower || (m.id === "foulplay" || m.id === "bodypress" || m.id === "gyroball" || m.id === "heavyslam" ? 85 : 60);
    const pow = bp * stab * catMatch * accPen + util;
    scored.push({ id: m.id, name: m.name, type: m.type, category: m.category, isStab: stabTypes.has(m.type), score: pow });
  }
  scored.sort((a, b) => b.score - a.score);

  const picked = [];
  const usedAttackTypes = new Set();
  let statusCount = 0;

  // 1) 타입당 최고 위력 자속기 최대 2개 우선 확보
  for (const cand of scored) {
    if (picked.length >= 2) break;
    if (cand.category === "Status" || !cand.isStab || usedAttackTypes.has(cand.type)) continue;
    picked.push(cand);
    usedAttackTypes.add(cand.type);
  }

  // 2) 나머지 슬롯은 타입 중복 없는 견제기 + 우수 변화기 최대 1개로 채우기
  for (const cand of scored) {
    if (picked.length >= 4) break;
    if (picked.some(p => p.id === cand.id)) continue;
    if (cand.category === "Status") {
      if (statusCount >= 1) continue;
      statusCount += 1;
      picked.push(cand);
      continue;
    }
    if (usedAttackTypes.has(cand.type)) continue;
    usedAttackTypes.add(cand.type);
    picked.push(cand);
  }

  // 3) 4칸이 안 차면 안전한 공격기 폴백으로 채우기
  if (picked.length < 4) {
    for (const cand of scored) {
      if (picked.length >= 4) break;
      if (picked.some(p => p.id === cand.id)) continue;
      picked.push(cand);
    }
  }
  if (picked.length < 4) {
    for (const m of learnsetMoves) {
      if (picked.length >= 4) break;
      if (picked.some(p => p.id === m.id)) continue;
      picked.push({ id: m.id, name: m.name });
    }
  }
  return picked.slice(0, 4).map(x => x.name);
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
  const BANNED_ABILITIES = new Set(["Moody", "Shadow Tag", "Arena Trap", "Power Construct"]);
  const abilities = Object.values(sp.abilities || {}).filter(a => a && !BANNED_ABILITIES.has(a));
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
    if (EXCLUDED_SPECIES.has(sp.id)) continue;

    const bs = sp.baseStats || {};
    const bst = (bs.hp || 0) + (bs.atk || 0) + (bs.def || 0) + (bs.spa || 0) + (bs.spd || 0) + (bs.spe || 0);
    const abilities = Object.values(sp.abilities || {}).filter(Boolean).map(toID);
    const hasStrongAbility = abilities.some(a => STRONG_LOW_BST_ABILITIES.has(a));
    if (bst < 460 && !hasStrongAbility && !CURATED_BY_ID.has(sp.id)) continue;

    const cat = getSpeciesCatalog(sp.name, dex);
    if (!cat || cat.learnset.length < 4 || cat.defaultSet.moves.length < 1) continue;
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, [cat.defaultSet]);
    if (problems) continue;

    const megaStones = megaMap.get(sp.id) || [];
    const role = (bs.spe || 0) >= 95 && Math.max(bs.atk || 0, bs.spa || 0) >= 95
      ? "sweeper"
      : Math.max(bs.atk || 0, bs.spa || 0) >= 110
        ? "wallbreaker"
        : "pivot";
    pool.push({
      id: sp.id,
      baseId: toID(sp.baseSpecies || sp.name),
      species: sp.name,
      types: [...(sp.types || [])],
      baseStats: { ...bs },
      bst,
      role,
      canMega: megaStones.length > 0,
      megaStone: megaStones[0] || "",
    });
  }

  if (dex === Dex) cachedPool = pool;
  return pool;
}

/* shuffle imported from ../../../src/services/textId.js */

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
  const zCandidates = pool.filter(p => !p.canMega && Math.max(p.baseStats?.atk || 0, p.baseStats?.spa || 0) >= 100);
  const slot1 = take(zCandidates.length >= 3 ? zCandidates : pool, 3);
  const slot2 = take(pool.filter(p => p.role === "pivot"), 3);
  const slot3 = take(pool.filter(p => p.role === "sweeper"), 3);
  const slot4 = take(pool.filter(p => p.role === "wallbreaker"), 3);
  const slot5 = take(pool, 3);
  return [slot0, slot1, slot2, slot3, slot4, slot5].map(s => (s.length >= 3 ? s : take(pool, 3)));
}

function chooseGeneralItem(set, usedItems, dex) {
  const sp = dex.species.get(set.species);
  const bs = sp.baseStats || {};
  const hasHazardOrStatus = (set.moves || []).some(m => ["stealthrock", "spikes", "roost", "recover", "slackoff"].includes(toID(m)));
  const weakToRock = (sp.types || []).some(t => t === "Fire" || t === "Flying" || t === "Ice" || t === "Bug");
  const candidates = [];
  if (weakToRock || (set.moves || []).some(m => ["uturn", "voltswitch", "flipturn"].includes(toID(m)))) candidates.push("Heavy-Duty Boots");
  if ((bs.spe || 0) >= 85 && Math.max(bs.atk || 0, bs.spa || 0) >= 95) candidates.push("Life Orb", "Focus Sash", "Choice Scarf");
  if (hasHazardOrStatus || (bs.hp || 0) >= 90) candidates.push("Leftovers", "Rocky Helmet", "Assault Vest");
  candidates.push("Life Orb", "Heavy-Duty Boots", "Leftovers", "Focus Sash", "Expert Belt");
  for (const item of candidates) {
    if ((usedItems.get(item) || 0) < 2) {
      usedItems.set(item, (usedItems.get(item) || 0) + 1);
      return item;
    }
  }
  return "Expert Belt";
}

function zCrystalForSet(set, dex) {
  for (const mName of set.moves || []) {
    const mv = dex.moves.get(mName);
    if (mv.exists && mv.category !== "Status" && TYPE_TO_Z_CRYSTAL[mv.type]) {
      return TYPE_TO_Z_CRYSTAL[mv.type];
    }
  }
  const primary = dex.species.get(set.species)?.types?.[0];
  return TYPE_TO_Z_CRYSTAL[primary] || "Normalium Z";
}

export function buildDefaultTeamFromPicks(speciesList = [], dex = Dex) {
  const usedItems = new Map();
  return (speciesList || []).map((sp, idx) => {
    const curated = CURATED_BY_ID.get(toID(sp));
    const cat = getSpeciesCatalog(sp, dex);
    const baseSet = curated
      ? {
          ...curated,
          moves: [...curated.moves],
          evs: { ...curated.evs },
          level: 50,
          dynamaxLevel: 0,
        }
      : cat
        ? { ...cat.defaultSet, moves: [...cat.defaultSet.moves], evs: { ...cat.defaultSet.evs } }
        : null;
    if (!baseSet) return null;

    if (idx === 0 && cat?.megaStones?.length) {
      baseSet.item = cat.megaStones[0];
    } else if (idx === 1) {
      baseSet.item = zCrystalForSet(baseSet, dex);
    } else if (idx >= 2) {
      const curItem = dex.items.get(baseSet.item);
      if (!baseSet.item || curItem.megaStone || curItem.zMove) {
        baseSet.item = chooseGeneralItem(baseSet, usedItems, dex);
      } else {
        usedItems.set(baseSet.item, (usedItems.get(baseSet.item) || 0) + 1);
      }
    }
    return baseSet;
  }).filter(Boolean);
}
