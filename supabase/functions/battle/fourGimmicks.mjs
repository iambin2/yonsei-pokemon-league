// 4대 기믹(메가진화 / Z기술 / 다이맥스 / 테라스탈) 공존 규칙 레이어.
// @pkmn/sim의 Gen 9 National Dex 위에 독립 포맷(gen9ypl4gimmicks)과 엔진 단 강제 규칙을 얹는다.
// 1단계 월드 토너먼트(로컬 워커)와 추후 배틀 열기/방 목록/관전/Edge Function에서 그대로 재사용한다.
import { Dex, Teams, toID } from "@pkmn/sim";

export const FOUR_GIMMICKS_FORMAT_ID = "gen9ypl4gimmicks";
export const ALL_GIMMICKS = ["mega", "zmove", "dynamax", "terastallize"];
const GIMMICK_SET = new Set(ALL_GIMMICKS);
const BLOCKED_DYNAMAX_VOLATILES = ["lockedmove", "mustrecharge", "twoturnmove"];

let registered = false;

export function registerFourGimmicksFormat(targetDex = Dex) {
  if (registered && targetDex === Dex && targetDex.formats.get(FOUR_GIMMICKS_FORMAT_ID).exists) {
    return FOUR_GIMMICKS_FORMAT_ID;
  }
  const base = targetDex.formats.get("gen9nationaldex");
  if (!base.exists) throw new Error("gen9nationaldex format not found in @pkmn/sim");

  const ruleset = (base.ruleset || []).filter(r => toID(r) !== "terastalclause" && toID(r) !== "dynamaxclause");
  if (!ruleset.some(r => toID(r).startsWith("adjustlevel"))) ruleset.push("Adjust Level = 50");

  targetDex.formats.extend([
    {
      ...base,
      id: FOUR_GIMMICKS_FORMAT_ID,
      name: "[Gen 9] YPL 4 Gimmicks",
      mod: "gen9",
      ruleset,
      banlist: ["AG", "Restricted Legendary", "Mythical", "Baton Pass", "Moody", "Shadow Tag", "Arena Trap", "Power Construct"],
    },
  ]);
  if (targetDex === Dex) registered = true;
  return FOUR_GIMMICKS_FORMAT_ID;
}

// Champions 능력 포인트(합계 <= 66, 단일 <= 32)를 Gen 9 EV(0~252, 합계 <= 508)로 변환한다.
export function normalizeEvsForNatDex(evs = {}) {
  const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
  const vals = keys.map(k => Math.max(0, Math.floor(Number(evs?.[k] || 0))));
  const sum = vals.reduce((a, b) => a + b, 0);
  const max = Math.max(...vals, 0);
  if (sum > 0 && sum <= 66 && max <= 32) {
    let rem = 508;
    const out = {};
    for (let i = 0; i < keys.length; i += 1) {
      const p = vals[i];
      const converted = p > 0 ? Math.min(252, p * 8 - 4) : 0;
      const take = Math.min(converted, rem);
      out[keys[i]] = take;
      rem -= take;
    }
    return out;
  }
  const out = {};
  for (let i = 0; i < keys.length; i += 1) out[keys[i]] = Math.min(252, vals[i]);
  return out;
}

// 월드 토너먼트 / 4대 기믹 규정용 팀 정규화: dynamaxLevel: 0 (1.5배 HP) 강제, level: 50, teraType 보강.
export function normalizeFourGimmicksTeam(sets = [], dex = Dex) {
  return (sets || []).map(set => {
    const sp = dex.species.get(set.species);
    const base = typeof sp.battleOnly === "string" ? dex.species.get(sp.battleOnly) : sp;
    const ownAbilities = Object.values(base.abilities || {});
    const ability = base !== sp && set.ability && !ownAbilities.some(a => toID(a) === toID(set.ability))
      ? ownAbilities[0] || ""
      : (set.ability || ownAbilities[0] || "");
    const primaryType = (base.types && base.types[0]) || "Normal";
    const teraType = set.teraType && dex.types.get(set.teraType).exists ? dex.types.get(set.teraType).name : primaryType;
    return {
      ...set,
      name: set.name || "",
      species: base.name || set.species,
      ability,
      item: set.item || "",
      moves: (set.moves || []).filter(Boolean).slice(0, 4),
      nature: set.nature || "Serious",
      evs: normalizeEvsForNatDex(set.evs),
      level: 50,
      dynamaxLevel: 0,
      teraType,
    };
  });
}

// 종족/기술/아이템 기믹 호환성 검증 (사이드보드 UI 및 유효성 검사 공용)
export function checkItemGimmickCompatibility(speciesName, itemName, moves = [], dex = Dex) {
  const item = dex.items.get(itemName);
  if (!item.exists) return { ok: true, kind: "none" };
  const species = dex.species.get(speciesName);

  if (item.megaStone) {
    const allowedUsers = typeof item.megaStone === "object"
      ? Object.keys(item.megaStone).map(toID)
      : [toID(item.megaEvolves || item.itemUser?.[0] || "")].filter(Boolean);
    const ok = Boolean(species.exists && allowedUsers.some(u => toID(species.name) === u || toID(species.baseSpecies) === u));
    return { ok, kind: "mega", reason: ok ? "" : "이 메가스톤은 해당 포켓몬에게 사용할 수 없습니다." };
  }

  if (item.zMove) {
    if (item.itemUser?.length) {
      const userOk = item.itemUser.some(u => toID(u) === toID(species.name) || toID(u) === toID(species.baseSpecies));
      const moveOk = !item.zMoveFrom || moves.some(m => toID(m) === toID(item.zMoveFrom));
      const ok = userOk && moveOk;
      return {
        ok,
        kind: "zmove",
        reason: !userOk ? "이 전용 Z크리스탈은 해당 포켓몬에게 맞지 않습니다." : !moveOk ? `${item.zMoveFrom} 기술이 필요합니다.` : "",
      };
    }
    if (item.zMoveType) {
      const ok = moves.some(m => dex.moves.get(m).type === item.zMoveType);
      return { ok, kind: "zmove", reason: ok ? "" : `${item.zMoveType} 타입 기술이 없어 Z기술을 쓸 수 없습니다.` };
    }
  }

  return { ok: true, kind: "item", reason: "" };
}

function toAllowedSet(list) {
  if (!list) return new Set(ALL_GIMMICKS);
  const out = new Set();
  for (const g of list) if (GIMMICK_SET.has(g)) out.add(g);
  return out;
}

function monKey(pokemon) {
  if (!pokemon) return "";
  return pokemon.set?.species ? `${toID(pokemon.set.species)}:${pokemon.name || ""}` : toID(pokemon.name || pokemon.species?.name || "");
}

function findMonByIdent(battle, ident) {
  const m = /^(p[12])([a-d]?):\s*(.*)$/.exec(String(ident || ""));
  if (!m) return null;
  const side = battle[m[1]];
  if (!side) return null;
  const slot = m[2] ? m[2].charCodeAt(0) - 97 : -1;
  const name = m[3];
  const atSlot = slot >= 0 ? side.active[slot] : null;
  if (atSlot && (atSlot.name === name || atSlot.illusion?.name === name)) return { sideId: m[1], mon: atSlot };
  const found = side.pokemon.find(p => p.name === name);
  return found ? { sideId: m[1], mon: found } : null;
}

// 프로토콜 로그에서 실제 발동이 확정된 기믹만 기록한다(선택 제출 시점 X).
export function syncGimmickUsageFromLog(battle) {
  const gs = battle?.yplGimmicks;
  if (!gs) return;
  const log = battle.log || [];
  let skipNext = false;
  for (let i = gs.scannedLogPos; i < log.length; i += 1) {
    const line = String(log[i] || "");
    if (skipNext) { skipNext = false; continue; }
    if (line.startsWith("|split|")) { skipNext = true; continue; }

    const parts = line.split("|");
    const cmd = parts[1];
    let gimmick = null;
    let ident = parts[2];

    if (cmd === "-mega") gimmick = "mega";
    else if (cmd === "-terastallize") gimmick = "terastallize";
    else if (cmd === "-start" && toID(parts[3]) === "dynamax") gimmick = "dynamax";
    else if (cmd === "-zpower") gimmick = "zmove";
    else if (cmd === "move" && parts.some(p => p === "[zeffect]")) gimmick = "zmove";

    if (gimmick) {
      const hit = findMonByIdent(battle, ident);
      if (hit) {
        gs.usedBySide[hit.sideId].add(gimmick);
        const key = monKey(hit.mon);
        if (key && !gs.usedByMon[hit.sideId].has(key)) {
          gs.usedByMon[hit.sideId].set(key, gimmick);
        }
      }
    }
  }
  gs.scannedLogPos = log.length;
}

export function isDynamaxBlockedByVolatile(pokemon) {
  if (!pokemon?.volatiles) return false;
  return BLOCKED_DYNAMAX_VOLATILES.some(v => Boolean(pokemon.volatiles[v]));
}

export function canMonUseGimmick(battle, sideId, pokemon, gimmick) {
  const gs = battle?.yplGimmicks;
  if (!gs || !pokemon) return true;
  syncGimmickUsageFromLog(battle);
  if (!gs.allowed[sideId]?.has(gimmick)) return false;
  if (gs.usedBySide[sideId]?.has(gimmick)) return false;
  const key = monKey(pokemon);
  if (key && gs.usedByMon[sideId]?.has(key)) return false;
  if (gimmick === "dynamax") {
    if (isDynamaxBlockedByVolatile(pokemon)) return false;
    if (pokemon.species?.isMega || pokemon.species?.isPrimal || pokemon.terastallized || pokemon.volatiles?.dynamax) return false;
  }
  return true;
}

// Showdown 실제 계산값과 동일한 Z기술/다이맥스 기술 위력 계산
export function calcZMovePower(dex, moveId) {
  const move = dex.moves.get(moveId);
  if (!move.exists || move.category === "Status") return 0;
  if (move.zMove?.basePower) return move.zMove.basePower;
  const bp = move.basePower || 0;
  if (bp >= 140) return 200;
  if (bp >= 130) return 195;
  if (bp >= 120) return 190;
  if (bp >= 110) return 185;
  if (bp >= 100) return 180;
  if (bp >= 90) return 175;
  if (bp >= 80) return 160;
  if (bp >= 70) return 140;
  if (bp >= 60) return 120;
  return 100;
}

export function calcMaxMovePower(dex, moveId, maxMoveId = "") {
  const move = dex.moves.get(moveId);
  if (!move.exists || move.category === "Status") return 0;
  if (move.maxMove?.basePower) return move.maxMove.basePower;
  const maxMove = maxMoveId ? dex.moves.get(maxMoveId) : null;
  const isWeakerType = move.type === "Fighting" || move.type === "Poison";
  const bp = move.basePower || 0;
  if (maxMove?.isMax && typeof maxMove.isMax === "string" && maxMove.basePower) return maxMove.basePower;
  if (isWeakerType) {
    if (bp >= 150) return 100;
    if (bp >= 110) return 95;
    if (bp >= 75) return 90;
    if (bp >= 65) return 85;
    if (bp >= 55) return 80;
    if (bp >= 45) return 75;
    return 70;
  }
  if (bp >= 150) return 150;
  if (bp >= 110) return 140;
  if (bp >= 75) return 130;
  if (bp >= 65) return 120;
  if (bp >= 55) return 110;
  if (bp >= 45) return 100;
  return 90;
}

// Battle 인스턴스에 4대 기믹 규칙을 부착한다.
export function attachFourGimmicksRules(battle, { allowedGimmicks = null } = {}) {
  if (!battle) return battle;
  const p1Allowed = toAllowedSet(allowedGimmicks?.p1);
  const p2Allowed = toAllowedSet(allowedGimmicks?.p2);

  // non-enumerable로 부착해 @pkmn/sim의 battle.toJSON() 직렬화가 Set/Map을 건드리지 않도록 보장한다.
  Object.defineProperty(battle, "yplGimmicks", {
    value: {
      allowed: { p1: p1Allowed, p2: p2Allowed },
      usedBySide: { p1: new Set(), p2: new Set() },
      usedByMon: { p1: new Map(), p2: new Map() },
      scannedLogPos: 0,
    },
    enumerable: false,
    writable: true,
    configurable: true,
  });

  // Gen 9에서도 커스텀 포맷에 한해 다이맥스 허용 (Side 생성자가 gen !== 8일 때 dynamaxUsed = true로 초기화하므로 false로 복원)
  for (const side of battle.sides) {
    const sideId = side.id;
    side.dynamaxUsed = !battle.yplGimmicks.allowed[sideId].has("dynamax");
    side.canDynamaxNow = function () {
      if (this.dynamaxUsed) return false;
      return (this.active || []).some(mon => mon && !mon.fainted && canMonUseGimmick(this.battle, sideId, mon, "dynamax"));
    };
  }

  // 기존 포켓몬의 getDynamaxRequest도 예외 상태와 메가스톤/Z크리스탈 비허용 세트 호환을 반영하도록 보강
  const origGetDynamaxRequest = battle.p1?.pokemon?.[0] ? Object.getPrototypeOf(battle.p1.pokemon[0]).getDynamaxRequest : null;
  if (origGetDynamaxRequest) {
    for (const side of battle.sides) {
      for (const mon of side.pokemon) {
        mon.dynamaxLevel = 0;
        mon.getDynamaxRequest = function (skipChecks) {
          if (!skipChecks) {
            if (!this.side.canDynamaxNow()) return undefined;
            if (isDynamaxBlockedByVolatile(this)) return undefined;
            if (this.species.isMega || this.species.isPrimal || this.species.forme === "Ultra" || this.species.cannotDynamax || this.terastallized) return undefined;
          }
          // 원본 getDynamaxRequest의 메가스톤/Z크리스탈 차단 없이 다이맥스 무브 목록 생성
          return origGetDynamaxRequest.call(this, true);
        };
      }
    }
  }

  return battle;
}

// 클라이언트에 전달하는 activeRequest에서 비허용 기믹을 제거하고, Z/다이맥스 기술 실제 위력을 보강한다.
export function filterGimmickRequest(battle, sideId, request) {
  if (!battle?.yplGimmicks || !request?.active) return request;
  syncGimmickUsageFromLog(battle);
  const side = battle[sideId];
  if (!side) return request;

  const active = request.active.map((slotReq, idx) => {
    if (!slotReq) return slotReq;
    const mon = side.active?.[idx];
    if (!mon) return slotReq;
    const next = { ...slotReq };

    if (next.canMegaEvo && !canMonUseGimmick(battle, sideId, mon, "mega")) {
      delete next.canMegaEvo;
    }
    if (next.canZMove) {
      if (!canMonUseGimmick(battle, sideId, mon, "zmove")) {
        delete next.canZMove;
      } else {
        next.canZMove = next.canZMove.map((z, mi) => {
          if (!z) return null;
          const baseMove = next.moves?.[mi];
          return { ...z, basePower: baseMove ? calcZMovePower(battle.dex, baseMove.id) : 0 };
        });
      }
    }
    if (next.canDynamax) {
      if (!canMonUseGimmick(battle, sideId, mon, "dynamax")) {
        delete next.canDynamax;
        if (!mon.volatiles?.dynamax) delete next.maxMoves;
      }
    }
    if (next.maxMoves?.maxMoves) {
      next.maxMoves = {
        ...next.maxMoves,
        maxMoves: next.maxMoves.maxMoves.map((m, mi) => {
          if (!m) return null;
          const baseMove = next.moves?.[mi];
          return { ...m, basePower: baseMove ? calcMaxMovePower(battle.dex, baseMove.id, m.move) : 0 };
        }),
      };
    }
    if (next.canTerastallize && !canMonUseGimmick(battle, sideId, mon, "terastallize")) {
      delete next.canTerastallize;
    }
    return next;
  });

  return { ...request, active };
}

// 엔진 단 커맨드 차단: 허용되지 않은 기믹, 이미 소모된 기믹, 1포켓몬 1기믹 위반, 다이맥스 예외 상태를 직접 거부한다.
export function validateFourGimmicksChoice(battle, sideId, choice) {
  if (!battle?.yplGimmicks) return { ok: true };
  syncGimmickUsageFromLog(battle);
  const side = battle[sideId];
  if (!side) return { ok: true };

  const parts = String(choice || "").split(",").map(s => s.trim());
  for (let i = 0; i < parts.length; i += 1) {
    const tokens = parts[i].toLowerCase().split(/\s+/);
    if (tokens[0] !== "move") continue;
    const mon = side.active?.[i];
    const requestedGimmicks = tokens.filter(t => ["mega", "zmove", "dynamax", "max", "terastallize", "terastal"].includes(t))
      .map(t => (t === "max" ? "dynamax" : t === "terastal" ? "terastallize" : t));

    if (requestedGimmicks.length > 1) {
      return { ok: false, error: "[Invalid choice] 한 턴에 두 개 이상의 기믹을 동시에 사용할 수 없습니다." };
    }
    for (const g of requestedGimmicks) {
      if (!canMonUseGimmick(battle, sideId, mon, g)) {
        const label = { mega: "메가진화", zmove: "Z기술", dynamax: "다이맥스", terastallize: "테라스탈" }[g] || g;
        return { ok: false, error: `[Invalid choice] 현재 ${label} 기믹을 사용할 수 없습니다.` };
      }
    }
  }
  return { ok: true };
}

export function getGimmickStatus(battle) {
  if (!battle?.yplGimmicks) return null;
  syncGimmickUsageFromLog(battle);
  const { allowed, usedBySide, usedByMon } = battle.yplGimmicks;
  return {
    p1: {
      allowed: [...allowed.p1],
      used: [...usedBySide.p1],
      remaining: [...allowed.p1].filter(g => !usedBySide.p1.has(g)),
      byMon: Object.fromEntries(usedByMon.p1),
    },
    p2: {
      allowed: [...allowed.p2],
      used: [...usedBySide.p2],
      remaining: [...allowed.p2].filter(g => !usedBySide.p2.has(g)),
      byMon: Object.fromEntries(usedByMon.p2),
    },
  };
}
