// The battle engine: Pokémon Showdown's simulator as @pkmn/sim packages it (MIT), with no database and no I/O.
// The battle function runs it bundled (npm run build:battle); tests/battleEngine.test.mjs runs this source in Node.
// Every ruling is Showdown's. This file only picks the format, carries choices in and reads the logs out.
import { Battle, Dex, Side, TeamValidator, Teams, extractChannelMessages, toID } from "@pkmn/sim";
import * as champions from "@pkmn/mods/champions";
import * as championsregmb from "@pkmn/mods/championsregmb";
import { requestKey } from "../../../src/services/battleLog.js";
import MANIFEST from "../../../src/data/regulations.json" with { type: "json" };
import RANDOM_SETS from "../../../src/data/random-sets.json" with { type: "json" };
import { BAND, MASTER_PLAN, PLAN, TIERS, balanced, bySet, ratingOf, tierOf } from "../../../src/services/partyBalance.js";
import { FOUR_GIMMICKS_FORMAT_ID, attachFourGimmicksRules, filterGimmickRequest, getGimmickStatus, normalizeFourGimmicksTeam, registerFourGimmicksFormat, syncGimmickUsageFromLog, validateFourGimmicksChoice } from "./fourGimmicks.mjs";
export { requestKey, FOUR_GIMMICKS_FORMAT_ID, getGimmickStatus };

// Pinned in package.json; the deployed function runs the bundle scripts/build-battle-engine.mjs makes of this file. A battle keeps the engine it was played on, so its log can be replayed on it.
export const ENGINE = "@pkmn/sim@0.11.2 (smogon/pokemon-showdown)";

const MOD_DEX = {
  champions: Dex.mod("champions", champions),
  championsregmb: Dex.mod("championsregmb", championsregmb),
};

// Since 0.11.2 (smogon/pokemon-showdown e5d26285) the input log writes "move 2" as "move solarbeam". For a locked move
// (a charging Solar Beam) Showdown takes the number with no target but asks the name for one, so a doubles log stopped
// replaying. A locked move named is read as its number, as it was chosen. Before 0.11.2 the log also wrote the target it was
// locked on ("move solarbeam +1"), which the number refuses, so that is dropped: the lock keeps its own target.
// ponytail: drop once Showdown reads a locked move's name like its number (tests/battleEngine.test.mjs replay test).
const chooseMove = Side.prototype.chooseMove;
Side.prototype.chooseMove = function (moveText, targetLoc, event) {
  const pokemon = this.requestState === "move" && this.active[this.getChoiceIndex()];
  if (pokemon && typeof moveText === "string" && !/^\d+$/.test(moveText) && (pokemon.getLockedMove() || pokemon.getSemiLockedMove())) {
    const slot = pokemon.getMoveRequestData().moves.findIndex(m => m.id === toID(moveText) && !m.target);
    if (slot >= 0) { moveText = String(slot + 1); targetLoc = 0; }
  }
  return chooseMove.call(this, moveText, targetLoc, event);
};

// @pkmn/mods 0.11.2 dropped M-B's singles format from championsregmb; it stays as 0.11.0 defined it, so M-B singles still plays.
if (!MOD_DEX.championsregmb.formats.get("gen9championsbssregmb").exists) {
  MOD_DEX.championsregmb.formats.extend([{ id: "gen9championsbssregmb", name: "[Gen 9 Champions] BSS Reg M-B", mod: "championsregmb", searchShow: false, bestOfDefault: true, ruleset: ["Flat Rules", "VGC Timer"] }]);
}

// If @pkmn/mods/champions lags behind a newly launched Showdown regulation (e.g. M-D before 0.11.1),
// register its legal species/items and formats from regulations.json on top of the champions Dex.
const CHAMPIONS_DEX = MOD_DEX.champions;
const BASE_SINGLES_TEMPLATE = CHAMPIONS_DEX.formats.all().find(f => f.id.startsWith("gen9championsbssregm") && !f.banlist?.length)
  || CHAMPIONS_DEX.formats.get("gen9championsbssregmc");
const BASE_DOUBLES_TEMPLATE = CHAMPIONS_DEX.formats.all().find(f => f.id.startsWith("gen9championsvgc2026regm") && !f.banlist?.length)
  || CHAMPIONS_DEX.formats.get("gen9championsvgc2026regmc");

function speciesIdsForManifestEntry(name) {
  const clean = String(name || "").replace(/\s*\[Battle Bond\]$/i, "-Bond").replace(/\s*\[(.+?)(?:\s+Form)?\]$/i, "-$1");
  const id = toID(clean);
  // Read from base Dex (not CHAMPIONS_DEX) so we don't populate CHAMPIONS_DEX caches before mutating FormatsData.
  const sp = Dex.species.get(id);
  const ids = [sp.exists ? sp.id : id];
  if (sp.exists && sp.otherFormes) {
    for (const f of sp.otherFormes) ids.push(toID(f));
  }
  return ids;
}

const laterBanEntries = new Map();
for (let i = 0; i < MANIFEST.order.length; i += 1) {
  const regId = MANIFEST.order[i];
  const def = MANIFEST.regulations[regId];
  if (!def?.formats || def.mod !== "champions") continue;
  const singlesId = def.formats.singles;
  const doublesId = def.formats.doubles;
  if (!CHAMPIONS_DEX.formats.get(singlesId).exists) {
    const addedSpeciesIds = (def.addedPokemon || []).flatMap(speciesIdsForManifestEntry);
    const addedItemIds = (def.addedItems || []).map(toID);
    const addedMoveIds = (def.addedMoves || []).map(toID);
    for (const id of addedSpeciesIds) {
      if (CHAMPIONS_DEX.data.FormatsData[id]) {
        CHAMPIONS_DEX.data.FormatsData[id] = { ...CHAMPIONS_DEX.data.FormatsData[id], isNonstandard: null };
      }
      if (CHAMPIONS_DEX.data.Species[id]?.isNonstandard) {
        CHAMPIONS_DEX.data.Species[id] = { ...CHAMPIONS_DEX.data.Species[id], isNonstandard: null };
      }
      CHAMPIONS_DEX.species.speciesCache?.delete(id);
    }
    for (const id of addedItemIds) {
      if (CHAMPIONS_DEX.data.Items[id]) {
        CHAMPIONS_DEX.data.Items[id] = { ...CHAMPIONS_DEX.data.Items[id], isNonstandard: null };
      }
      CHAMPIONS_DEX.items.itemCache?.delete(id);
    }
    for (const id of addedMoveIds) {
      if (CHAMPIONS_DEX.data.Moves[id]) {
        CHAMPIONS_DEX.data.Moves[id] = { ...CHAMPIONS_DEX.data.Moves[id], isNonstandard: null };
      }
      CHAMPIONS_DEX.moves.moveCache?.delete(id);
    }
    for (const [spId, moves] of Object.entries(def.learnsetOverlay || {})) {
      const exact = {};
      for (const m of moves) exact[m] = ["9M"];
      CHAMPIONS_DEX.data.Learnsets[spId] = { ...(CHAMPIONS_DEX.data.Learnsets[spId] || {}), learnset: exact };
      CHAMPIONS_DEX.species.learnsetCache?.delete(spId);
    }
    CHAMPIONS_DEX.formats.extend([
      {
        ...BASE_SINGLES_TEMPLATE,
        id: singlesId,
        name: `[Gen 9 Champions] BSS Reg ${def.shortName}`,
        banlist: [],
      },
      {
        ...BASE_DOUBLES_TEMPLATE,
        id: doublesId,
        name: `[Gen 9 Champions] VGC 2026 Reg ${def.shortName}`,
        banlist: [],
      },
    ]);
    // Record these newly added species/items so earlier champions-mod formats keep banning them.
    const banNames = [
      ...(def.addedPokemon || []).map(n => {
        const sp = Dex.species.get(speciesIdsForManifestEntry(n)[0]);
        return sp.exists ? sp.name : n;
      }),
      ...addedItemIds.map(id => {
        const it = Dex.items.get(id);
        return it.exists ? it.name : id;
      }),
    ];
    for (let j = 0; j < i; j += 1) {
      const prevId = MANIFEST.order[j];
      const prevDef = MANIFEST.regulations[prevId];
      if (prevDef?.formats && prevDef.mod === "champions") {
        const list = laterBanEntries.get(prevId) || [];
        list.push(...banNames);
        laterBanEntries.set(prevId, list);
      }
    }
  }
}

for (const [prevId, extraBans] of laterBanEntries.entries()) {
  const prevDef = MANIFEST.regulations[prevId];
  for (const fid of [prevDef.formats.singles, prevDef.formats.doubles]) {
    const existing = CHAMPIONS_DEX.formats.get(fid);
    if (existing.exists && !(existing.banlist || []).length) {
      existing.banlist = [...new Set(extraBans)];
      CHAMPIONS_DEX.formats.rulesetCache?.delete(existing);
    }
  }
}

const DEX = Object.fromEntries(
  MANIFEST.order
    .map(id => MANIFEST.regulations[id])
    .filter(def => def?.formats && def?.mod && MOD_DEX[def.mod])
    .map(def => [def.id, MOD_DEX[def.mod]])
);
// The site's two battle formats per regulation (src/data/regulations.json), as Showdown names them.
const FORMAT_IDS = Object.fromEntries(
  MANIFEST.order
    .map(id => MANIFEST.regulations[id])
    .filter(def => def?.formats?.singles && def?.formats?.doubles)
    .map(def => [def.id, { singles: def.formats.singles, doubles: def.formats.doubles }])
);
/* 거꾸로 배틀 (2026-11-30, a player's request; friendly battles only): every format again with Showdown's Inverse Mod, its id the
   base's with "inverse" after it (gen9championsbssregmcinverse), so a battle's format_id alone says its rule and a replay, a rematch
   and a computer record keep it. @pkmn/sim leaves Showdown's rule out, so it is written here as Showdown has it (data/rulesets.ts):
   a weakness becomes a resistance, a resistance and a type immunity become a weakness; Freeze-Dry still hits Water ×2. It prints no
   rule line, so no word of Showdown's reaches a player. */
const INVERSE = "inverse";
const INVERSE_RULE = {
  effectType: "Rule",
  name: "Inverse Mod",
  onNegateImmunity: false,
  onEffectivenessPriority: 1,
  onEffectiveness(typeMod, target, type, move) {
    if (move && move.id === "freezedry" && type === "Water") return;
    if (move && !this.dex.getImmunity(move, type)) return 1;
    return -typeMod;
  },
};
for (const dex of [Dex, ...Object.values(DEX)]) dex.data.Rulesets.inversemod = INVERSE_RULE;
for (const [reg, ids] of Object.entries(FORMAT_IDS)) {
  const bases = Object.values(ids);
  DEX[reg].formats.extend(DEX[reg].formats.all().filter(f => bases.includes(f.id)).map(f => ({ ...f, name: `${f.name} Inverse`, ruleset: [...f.ruleset, "Inverse Mod"] })));
}
const DEX_OF_FORMAT = Object.fromEntries(Object.entries(FORMAT_IDS).flatMap(([reg, ids]) => Object.values(ids).flatMap(id => [[id, DEX[reg]], [id + INVERSE, DEX[reg]]])));
// 4대 기믹 포맷(gen9ypl4gimmicks)은 기본 Gen 9 NatDex 위에 등록한다.
registerFourGimmicksFormat(Dex);
DEX_OF_FORMAT[FOUR_GIMMICKS_FORMAT_ID] = Dex;
// Deserialization finds a format through the base Dex, so it must know the modded ones too.
for (const dex of Object.values(DEX)) Dex.formats.extend(dex.formats.all().filter(f => DEX_OF_FORMAT[f.id] && !Dex.formats.get(f.id).exists));

// Showdown keeps the winner by name only, so two players with one name would both read as p1.
// The winning side's id is kept on the battle as well; it is a plain field, so it survives toJSON and fromJSON.
const showdownWin = Battle.prototype.win;
Battle.prototype.win = function (side) {
  const winner = typeof side === "string" ? this.getSide(side) : this.sides.includes(side) ? side : null;
  const ok = showdownWin.call(this, side);
  if (ok) this.winnerSide = winner?.id || "tie";
  return ok;
};

export function formatId(regulation, battleFormat, inverse = false) {
  const id = FORMAT_IDS[regulation]?.[battleFormat];
  if (!id) throw new Error(`unknown format: ${regulation} ${battleFormat}`);
  return inverse ? id + INVERSE : id;
}

export function dexFor(formatid) {
  return DEX_OF_FORMAT[formatid] || CHAMPIONS_DEX;
}

// A Mega or another battle-only form is brought as its base form and changes in battle, as in the game.
// A party still being built may leave the ability empty: the species' first ability stands in, as the game always has one.
function teamFor(formatid, sets) {
  const dex = DEX_OF_FORMAT[formatid];
  if (formatid === FOUR_GIMMICKS_FORMAT_ID) return normalizeFourGimmicksTeam(sets, dex);
  return sets.map(set => {
    const species = dex.species.get(set.species);
    const base = typeof species.battleOnly === "string" ? dex.species.get(species.battleOnly) : species;
    /* the base form keeps only an ability of its own: a Mega's (saved by the team builder before 2026-11-06) let it start with it,
       so 메가리자몽Y brought Drought's sun in on turn 0 as if it had already evolved, and the validator let it through */
    const own = Object.values(base.abilities || {});
    const ability = base !== species && set.ability && !own.some(a => dex.toID(a) === dex.toID(set.ability)) ? "" : set.ability;
    return { ...set, name: set.name || "", species: base.name, ability: ability || own[0] || "" };
  });
}

/* null when the team may battle, otherwise the reasons. A party still being built battles as it stands (the committee, 2026-11-05):
   one to six Pokémon, Showdown's own six-Pokémon minimum lifted; what is illegal is still refused by Showdown's validator.
   A Pokémon with no move cannot act at all, so it is refused here, in Korean. */
export function validateTeam(formatid, sets) {
  if (!Array.isArray(sets) || !sets.length || sets.length > 6) return ["파티는 1마리에서 6마리까지입니다."];
  const bare = sets.find(set => !(set?.moves || []).filter(Boolean).length);
  if (bare) return [`기술이 하나도 없는 포켓몬(${bare.species})이 있습니다. 기술을 하나 이상 넣어 주세요.`];
  const validator = new TeamValidator(formatid, DEX_OF_FORMAT[formatid]);
  validator.ruleTable.minTeamSize = 1;
  return validator.validateTeam(teamFor(formatid, sets));
}

/* A random party (the committee, 2026-11-05: random battles for friendlies and as a way Light events are played): six species from
   the sample sets scripts/build-random-sets.mjs builds from the ladder's usage statistics, kept to the regulation. One of each species,
   one set of each drawn by how often it is played, and no item twice (the item clause). A set is whole: it holds its own item, the first
   it lists, and is never handed another (2026-11-18, the user: "도구 중복 불가 때문에 의미 없어지는 샘플이 너무 많아"); when that item is
   taken, another set of the species whose item is free stands in, or the next species. Mega Stones may be many, as in the game; the
   engine lets one Mega Evolve a battle (the same day, "메가진화를 하나만 허용하는 게 이해가 안 돼"). It is checked by the validator like
   any party, and drawn again in the rare case it is refused. meta draws the species by how often the ladder brings them (the computer's party), instead of
   every species alike. */
const KIND_OF = Object.fromEntries(Object.entries(FORMAT_IDS).flatMap(([reg, ids]) => Object.entries(ids).flatMap(([kind, id]) => [[id, [reg, kind]], [id + INVERSE, [reg, kind]]])));
export function shuffled(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
export function weighted(list, random) {
  let roll = random() * list.reduce((sum, entry) => sum + entry.weight, 0);
  return list.find(entry => (roll -= entry.weight) < 0) || list[list.length - 1];
}
// the sample sets of a format's species ({ species, usage, sets }), which the computer opponent also reads as what a Pokémon may carry
export function setPool(formatid) {
  const [reg, kind] = KIND_OF[formatid] || [];
  return RANDOM_SETS[reg]?.[kind] || [];
}
// a weighted order without repeats (Efraimidis and Spirakis): each one's key is random^(1/weight), largest first
const weightedOrder = (list, weight, random) => list.map(entry => [Math.pow(random(), 1 / weight(entry)), entry]).sort((a, b) => b[0] - a[0]).map(([, entry]) => entry);
/* Every random party is balanced (docs/BATTLE_STREAK.md 11장, src/services/partyBalance.js): one species from each of six tiers of
   measured strength, and the six shares summing to within BAND of the plan's mean, so who draws what no longer decides a game.
   meta: within a tier, drawn by ladder usage, as the computer's party is. master: MASTER_PLAN, a tier up (scripts/rate-species.mjs).
   even: every species alike with no balance, as before 2026-11-09 (scripts/rate-species.mjs measures the tiers on these, and the
   computer's benchmark keeps the parties its table was measured on). top: only from the most used this many (even draws only).
   ban: { items, moves } kept out of the party (도전의 탑, streak.js STREAK_BAN): a set with a banned move or a banned item of its own is
   not drawn. (도전의 탑's foes are built by towerBuild.mjs since 2026-11-11, 15장.) */
export function randomTeam(formatid, random = Math.random, { meta = false, top = 0, even = false, master = false, ban = null } = {}) {
  const all = ban ? fairPool(formatid, ban) : setPool(formatid);
  if (!all.length) throw new Error(`no random sets for ${formatid}`);
  if (!even && balanced(formatid)) {
    const team = balancedTeam(formatid, all, random, meta, master ? MASTER_PLAN : PLAN);
    if (team) return team;
  }
  const pool = top ? [...all].sort((a, b) => (b.usage || 0) - (a.usage || 0)).slice(0, top) : all;
  for (let tries = 0; tries < 30; tries++) {
    const team = drawInto(formatid, [meta ? weightedOrder(pool, e => (e.usage || 0) + 0.01, random) : shuffled(pool, random)], random);
    if (team.length === 6 && !validateTeam(formatid, team)) return team;
  }
  throw new Error(`could not draw a random party for ${formatid}`);
}
// a format's pool without what a ban names, built once for each ban (the tiers are kept for each pool, balancedTeam)
const fairPools = new Map();
export function fairPool(formatid, ban) {
  if (!fairPools.has(ban)) fairPools.set(ban, new Map());
  const made = fairPools.get(ban);
  if (!made.has(formatid)) {
    const items = new Set(ban.items), moves = new Set(ban.moves);
    made.set(formatid, setPool(formatid).map(entry => ({
      ...entry,
      sets: entry.sets.filter(set => !set.moves.some(m => moves.has(m)) && !items.has(itemOf(set))),
    })).filter(entry => entry.sets.length));
  }
  return made.get(formatid);
}
// a sample set's own item: the first it lists (the rest were the species' back-ups before 2026-11-18, never handed on now)
export const itemOf = set => set.items[0];
const memberOf = (entry, set) => ({ name: "", species: entry.species, ability: set.ability, item: itemOf(set), moves: [...set.moves], nature: set.nature, evs: { ...set.evs }, ...(set.ivs ? { ivs: { ...set.ivs } } : {}), level: 50 });
/* one Pokémon from each list in turn (the next of the list that fits): one of each species, one whole set of each drawn by how often
   it is played among its sets whose item is still free. A single list fills all six from it */
function drawInto(formatid, lists, random) {
  const dex = DEX_OF_FORMAT[formatid];
  const team = [], bases = new Set(), items = new Set();
  for (const list of lists) {
    const want = lists.length === 1 ? 6 : team.length + 1;
    for (const entry of list) {
      if (team.length >= want) break;
      const base = dex.species.get(entry.species).baseSpecies;
      if (bases.has(base)) continue;
      const sets = entry.sets.filter(set => !items.has(itemOf(set)));
      if (!sets.length) continue;
      const set = weighted(sets, random);
      bases.add(base);
      items.add(itemOf(set));
      team.push(memberOf(entry, set));
    }
  }
  return team;
}
/* Partners in a doubles party (docs/SAMPLE_SETS.md 6장, "Partners in a random party"): what a set brings to its side, and what it needs
   there or a part of it does nothing: a terrain for its Seed or Steel Roller, the weather or terrain its Speed ability runs on, 싸리용
   for Order Up, 어써러셔 for Commander. A Mega's ability changes as it evolves, so its first one needs nothing. A move that is only
   weaker alone (Weather Ball, Expanding Force) needs nothing either */
const BRINGS = {
  drought: "sun", sunnyday: "sun", drizzle: "rain", raindance: "rain", sandstream: "sand", sandspit: "sand", sandstorm: "sand",
  snowwarning: "snow", snowscape: "snow", chillyreception: "snow", grassysurge: "grassy", grassyterrain: "grassy", seedsower: "grassy",
  psychicsurge: "psychic", psychicterrain: "psychic", electricsurge: "electric", electricterrain: "electric", mistysurge: "misty",
  mistyterrain: "misty", commander: "commander", orderup: "orderup",
};
const TERRAINS = ["grassy", "psychic", "electric", "misty"];
const NEEDS = {
  grassyseed: ["grassy"], psychicseed: ["psychic"], electricseed: ["electric"], mistyseed: ["misty"], steelroller: TERRAINS,
  chlorophyll: ["sun"], swiftswim: ["rain"], sandrush: ["sand"], slushrush: ["snow"], surgesurfer: ["electric"],
  orderup: ["commander"], commander: ["orderup"],
};
const partsOf = new WeakMap(); // a sample set or a party's member -> { brings, needs }
export function partnersOf(formatid, set) {
  if (!partsOf.has(set)) {
    const dex = DEX_OF_FORMAT[formatid], item = set.item ?? itemOf(set), stone = dex.items.get(item).megaStone;
    // the Mega's own ability is brought too (리자몽나이트Y's 가뭄)
    const megas = Object.values(stone || {}).map(name => toID(dex.species.get(name).abilities[0]));
    const moves = set.moves.map(toID), ability = toID(set.ability);
    partsOf.set(set, {
      brings: new Set([ability, ...megas, ...moves].map(id => BRINGS[id]).filter(Boolean)),
      needs: [toID(item), ...(stone ? [] : [ability]), ...moves].map(id => NEEDS[id]).filter(Boolean),
    });
  }
  return partsOf.get(set);
}
// the members whose partner is not in the party (a set may bring what it needs itself)
export const alone = (formatid, team) => {
  const there = new Set(team.flatMap(m => [...partnersOf(formatid, m).brings]));
  return team.filter(m => partnersOf(formatid, m).needs.some(any => !any.some(n => there.has(n))));
};
/* A drawn party (one member from each list) with every partner in it: for a member alone, one of the others gives its place to a
   partner from its own list, so the plan's tiers stay. Null when none can: the party is drawn again. Bringing the partner in, not
   dropping the parties without one, keeps these sets about as common as they were. A member whose only partners stand in its own tier
   or are its own species (알로라 라이츄 in M-C: 찌르성게, 메가라이츄X) is left alone, or it would never be drawn */
function pairUp(formatid, team, lists, random, meta) {
  const dex = DEX_OF_FORMAT[formatid], base = species => dex.species.get(species).baseSpecies;
  const swap = (at, m) => team.map((x, i) => (i === at ? m : x)); // not Array.with, which older phones lack
  const answers = (set, m) => partnersOf(formatid, m).needs.some(any => any.some(n => partnersOf(formatid, set).brings.has(n)));
  const missing = party => alone(formatid, party).filter(m => lists.some((list, at) => party[at] !== m && list.some(e => base(e.species) !== base(m.species) && e.sets.some(set => answers(set, m)))));
  for (let turn = 0; turn < 6; turn++) {
    const lonely = missing(team), [one] = lonely, options = [];
    if (!one) return team;
    for (const [at, list] of lists.entries()) {
      if (team[at] === one) continue;
      const rest = team.filter((_, i) => i !== at), bases = new Set(rest.map(m => base(m.species))), items = new Set(rest.map(m => m.item));
      for (const entry of list) {
        if (bases.has(base(entry.species))) continue;
        for (const set of entry.sets) {
          if (items.has(itemOf(set))) continue;
          if (answers(set, one) && missing(swap(at, set)).length < lonely.length) options.push({ at, entry, set, weight: set.weight * (meta ? (entry.usage || 0) + 0.01 : 1) });
        }
      }
    }
    if (!options.length) return null;
    const { at, entry, set } = weighted(options, random);
    team = swap(at, memberOf(entry, set));
  }
  return null;
}
const tierCache = new Map();
/* a pool by tier with each tier's mean share, kept for each pool (a format's own, or its pool under a ban), not for each format. Where
   the sets were measured one by one (19장) a tier holds sample sets, each an entry of its one set, so a species' sets may stand in
   different tiers; else it holds species */
function tiersOf(formatid, all) {
  if (!tierCache.has(all)) {
    const tiers = Array.from({ length: TIERS }, () => []);
    const units = bySet(formatid) ? all.flatMap(entry => entry.sets.map(set => ({ ...entry, sets: [set] }))) : all;
    const share = e => ratingOf(formatid, e.species, e.sets.length === 1 ? e.sets[0] : null);
    for (const entry of units) tiers[tierOf(formatid, entry.species, entry.sets.length === 1 ? entry.sets[0] : null)].push(entry);
    const mean = tiers.map(list => list.reduce((s, e) => s + share(e), 0) / Math.max(1, list.length));
    tierCache.set(all, { tiers, mean });
  }
  return tierCache.get(all);
}
function balancedTeam(formatid, all, random, meta, plan) {
  const { tiers, mean } = tiersOf(formatid, all);
  if (plan.some(t => !tiers[t].length)) return null;
  const target = plan.reduce((s, t) => s + mean[t], 0);
  const doubles = KIND_OF[formatid][1] === "doubles";
  let best = null, bestGap = Infinity;
  for (let tries = 0; tries < 80; tries++) {
    // the tiers in a new order each time, so the items free for a tier are not always what the strongest left
    const lists = shuffled(plan, random).map(t => (meta ? weightedOrder(tiers[t], e => (e.usage || 0) + 0.01, random) : shuffled(tiers[t], random)));
    let team = drawInto(formatid, lists, random);
    if (team.length !== 6) continue;
    if (doubles && !(team = pairUp(formatid, team, lists, random, meta))) continue;
    const gap = Math.abs(team.reduce((s, m) => s + ratingOf(formatid, m.species, m), 0) - target);
    if (gap > BAND && gap >= bestGap) continue;
    if (validateTeam(formatid, team)) continue;
    if (gap <= BAND) return team;
    best = team; bestGap = gap;
  }
  return best;
}

/* the party a draft's picks make (picks: one species from each tier's row, in the rows' order): the reason it cannot be, "pick" (not
   one of the row's), "item" (an item twice), "illegal" (refused by the validator), or the party. Every candidate of a draft holds an
   item no other candidate holds (streakEngine.mjs draftOffer, 2026-11-18), so whatever is picked is whole as shown. A draft offered
   before then kept back-up items (items), and an item taken twice goes to the next of them */
export function draftParty(formatid, offer, picks) {
  if (!Array.isArray(offer) || !Array.isArray(picks) || picks.length !== offer.length) return "pick";
  const chosen = offer.map((row, i) => row.find(c => c.species === picks[i]));
  if (chosen.some(c => !c)) return "pick";
  const used = new Set(), team = [];
  for (const c of chosen) {
    const item = [c.item, ...(c.items || [])].find(name => name && !used.has(name));
    if (!item) return "item";
    used.add(item);
    const { items, mega, ...set } = c;
    team.push({ ...set, name: "", item, level: 50 });
  }
  return validateTeam(formatid, team) ? "illegal" : team;
}

function capture(battle) {
  const errors = { p1: "", p2: "" };
  battle.send = (type, data) => {
    if (type !== "sideupdate") return;
    const [side, line] = String(data).split("\n");
    if (line?.startsWith("|error|")) errors[side] = line.slice("|error|".length);
  };
  return errors;
}

export function startBattle({ formatid, seed, p1, p2, allowedGimmicks = null }) {
  const battle = new Battle({ formatid, seed }, DEX_OF_FORMAT[formatid]);
  capture(battle);
  battle.setPlayer("p1", { name: p1.name, team: teamFor(formatid, p1.team) });
  battle.setPlayer("p2", { name: p2.name, team: teamFor(formatid, p2.team) });
  if (formatid === FOUR_GIMMICKS_FORMAT_ID) attachFourGimmicksRules(battle, { allowedGimmicks });
  return battle;
}

export const loadBattle = state => Battle.fromJSON(state);

// Applies the other side's waiting choice, then this one. committed means the engine ran the turn (or the team preview).
// A choice that waits for the other side is not in the state: the caller keeps it as pending and the state as it was.
// rq, when given, is requestKey of the request the player answered: a choice made on a request that has since moved on
// (a lost response sent again, a screen behind the battle) is refused as stale, never played on the next one.
// Showdown's default and auto are refused: in doubles they log a move with no target, so the input log would not replay.
// Nothing here ever chooses for a player; a player who does not choose loses by forfeit, not by an automatic choice.
export function choose(battle, pending, side, choice, rq) {
  if (rq != null && rq !== requestKey(battle.turn, battle[side]?.activeRequest)) return { ok: false, stale: true, error: "The request has changed" };
  if (/(^|,)\s*(default|auto)\s*(,|$)/i.test(String(choice))) return { ok: false, error: "[Invalid choice] Choose explicitly" };
  const gimmickCheck = validateFourGimmicksChoice(battle, side, choice);
  if (!gimmickCheck.ok) return gimmickCheck;
  const errors = capture(battle);
  const before = battle.inputLog.length;
  for (const [other, waiting] of Object.entries(pending || {})) if (other !== side && waiting) battle.choose(other, waiting);
  if (!battle.choose(side, String(choice))) return { ok: false, error: errors[side] || "Invalid choice" };
  if (battle.yplGimmicks) syncGimmickUsageFromLog(battle);
  return { ok: true, committed: battle.inputLog.length > before };
}

export function forfeit(battle, side) {
  battle.lose(side);
  battle.inputLog.push(`>forcelose ${side}`);
}

// What each reader may see. Channel 0 is the spectators' log, 1 and 2 each player's (their own secrets included), -1 everything.
export function readout(battle) {
  if (battle.yplGimmicks) syncGimmickUsageFromLog(battle);
  const log = battle.log.join("\n");
  const channels = extractChannelMessages(log, [0, 1, 2]);
  const winner = !battle.ended ? null : battle.winnerSide || (battle.winner === battle.p1.name ? "p1" : battle.winner === battle.p2.name ? "p2" : "tie");
  const reqP1 = battle.ended ? null : filterGimmickRequest(battle, "p1", battle.p1.activeRequest);
  const reqP2 = battle.ended ? null : filterGimmickRequest(battle, "p2", battle.p2.activeRequest);
  return {
    turn: battle.turn,
    ended: battle.ended,
    winner,
    spectatorLog: channels[0].join("\n"),
    sideLog: { p1: channels[1].join("\n"), p2: channels[2].join("\n") },
    request: { p1: reqP1, p2: reqP2 },
    gimmicks: getGimmickStatus(battle),
    log,
    inputLog: battle.inputLog.join("\n"),
  };
}

// Plays a stored input log again from its seed. A finished battle replays to the very log it ended with.
export function replay(inputLog) {
  const lines = String(inputLog).split("\n");
  const start = JSON.parse(lines[0].replace(/^>start /, ""));
  const battle = new Battle(start, DEX_OF_FORMAT[start.formatid]);
  let playersSet = 0;
  let fourAttached = false;
  for (const line of lines.slice(1)) {
    const [command, ...rest] = line.slice(1).split(" ");
    const arg = rest.join(" ");
    if (command === "player") {
      battle.setPlayer(rest[0], JSON.parse(rest.slice(1).join(" ")));
      playersSet += 1;
      if (playersSet >= 2 && !fourAttached && start.formatid === FOUR_GIMMICKS_FORMAT_ID) {
        attachFourGimmicksRules(battle);
        fourAttached = true;
      }
    } else if (command === "p1" || command === "p2") {
      if (!battle.choose(command, arg)) throw new Error(`replay refused ${line}`);
    } else if (command === "forcelose") forfeit(battle, arg);
    else if (!command.startsWith("version")) throw new Error(`replay cannot read ${line}`);
  }
  return battle;
}

// the party a side brought, read off a stored input log (the beaten party of a won 연승 도전 game, which a swap takes one from)
export function sideTeam(inputLog, side) {
  const line = String(inputLog ?? "").split("\n").find(l => l.startsWith(`>player ${side} `));
  return line ? Teams.unpack(JSON.parse(line.slice(`>player ${side} `.length)).team) || [] : [];
}

/* A finished battle with the computer, as the player's device sends it (docs/db/cpu_battles.sql): only its input log, and every fact
   kept is read off this engine replaying it. It must replay to an end, both parties must be legal, and p2 must be the computer.
   The player's name is taken out before anything is kept (a name plays no part in a battle), so the record holds no one's name.
   ponytail: nothing proves the computer chose p2's moves (the device could play both sides); a weekly count that reads these
   should weigh a record lightly, and per-device limits come when someone abuses it. */
export const CPU_NAME = "컴퓨터";
const PLAYER_NAME = "선수";
/* a party the random button drew: every Pokémon is one of today's sample sets as it stands. It is told apart here, as the battle is
   kept, because the sets change: a week later an old random party matches nothing and was read as a player's (2026-12-24, 509 of 618) */
const drawn = (formatid, team) => {
  const id = Dex.toID, pool = new Map(setPool(formatid).map(e => [id(e.species), e.sets]));
  const key = (s, item) => [s.ability, item, s.nature, ...[...s.moves].map(id).sort()].map(id).join();
  return team.every(m => pool.get(id(m.species || m.name))?.some(s => key(s, itemOf(s)) === key(m, m.item)));
};
export function readCpuRecord(inputLog) {
  const sent = String(inputLog ?? "");
  if (!sent.startsWith(">start ") || sent.length > 256 * 1024) throw new Error("not a battle record");
  const text = sent.split("\n").map(line => {
    if (!line.startsWith(">player p1 ")) return line;
    const player = JSON.parse(line.slice(">player p1 ".length));
    const { formatid } = JSON.parse(sent.slice(">start ".length, sent.indexOf("\n")));
    return `>player p1 ${JSON.stringify({ ...player, name: PLAYER_NAME, random: drawn(formatid, Teams.unpack(player.team)) })}`;
  }).join("\n");
  const battle = replay(text);
  try {
    if (!battle.ended) throw new Error("the battle has not ended");
    if (battle.p2.name !== CPU_NAME) throw new Error("p2 is not the computer");
    const formatid = battle.format.id;
    for (const line of text.split("\n").filter(l => l.startsWith(">player "))) {
      const { team } = JSON.parse(line.replace(/^>player p[12] /, ""));
      const problems = validateTeam(formatid, Teams.unpack(team));
      if (problems) throw new Error(`illegal party: ${problems[0]}`);
    }
    const out = readout(battle);
    return { inputLog: text, formatid, winner: out.winner, endedBy: /^>forcelose /m.test(text) ? "forfeit" : "battle", turns: battle.turn };
  } finally {
    try { battle?.destroy?.(); } catch {}
  }
}
