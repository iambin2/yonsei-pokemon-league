// 월드 토너먼트 전용 6v6 랭커급 전술 AI (실제 @pkmn/sim 엔진 2인 페이오프 행렬 시뮬레이션 + 6v6 전략 국면 평가).
// 6v3/6v4(단기 화력전)와 다른 6v6 싱글의 핵심 원리를 반영한다:
// 1. 엔트리 해저드 경제(스텔스록/압정 설치 및 고속스핀/안개제거/코트체인지 제거 가치를 생존 파티 전체 상성으로 정밀 계산)
// 2. 실제 Showdown 엔진 복제(toJSON → loadBattle)로 (AI 후보 × 상대 후보) 전 쌍을 1턴 시뮬레이션해 특성·도구·피벗·킹실드·기믹 상호작용을 정확히 평가
// 3. 미니맥스(최악 방어) 65% + 기대값 35% 혼합 전략으로 무리한 도박을 배제하고 6v6 사이클·회복·교체 템포를 확보
// 4. 6v6 기믹 보존 가치(Z기술/다이맥스/테라스탈을 초반에 낭비하지 않고 결정적 스윙에만 발동, 테라스탈은 위협 반감/무효 조건 검증)
import { PRNG } from "@pkmn/sim";
import { loadBattle } from "../../supabase/functions/battle/engine.mjs";
import { attachFourGimmicksRules, calcMaxMovePower, calcZMovePower, canMonUseGimmick, validateFourGimmicksChoice } from "../../supabase/functions/battle/fourGimmicks.mjs";
import { revives, toID } from "./battleLog.js";

const RECOVERY_MOVES = new Set(["recover", "roost", "softboiled", "slackoff", "synthesis", "morningsun", "moonlight", "shoreup", "milkdrink", "painsplit", "wish", "rest"]);
const SETUP_MOVES = new Set(["swordsdance", "nastyplot", "dragondance", "calmmind", "quiverdance", "shellsmash", "bellydrum", "curse", "agility", "bulkup", "irondefense"]);
const HAZARD_MOVES = new Set(["stealthrock", "spikes", "toxicspikes"]);
const REMOVAL_MOVES = new Set(["rapidspin", "defog", "courtchange", "tidyup", "mortalspin"]);
const PROTECT_MOVES = new Set(["protect", "detect", "kingsshield", "spikyshield", "banefulbunker", "silktrap", "obstruct"]);
const PIVOT_MOVES = new Set(["uturn", "voltswitch", "flipturn", "partingshot", "teleport"]);

function boostMult(stage = 0) {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage);
}

export function typeEffectiveness(dex, moveType, defenderTypes = []) {
  if (!moveType || !defenderTypes.length) return 1;
  let mult = 1;
  for (const t of defenderTypes) {
    if (!dex.getImmunity(moveType, t)) return 0;
    const mod = dex.getEffectiveness(moveType, t);
    if (mod > 0) mult *= Math.pow(2, mod);
    else if (mod < 0) mult /= Math.pow(2, -mod);
  }
  return mult;
}

function abilityImmunity(abilityId, moveType) {
  if (abilityId === "levitate" || abilityId === "eartheater") return moveType === "Ground";
  if (abilityId === "flashfire" || abilityId === "wellbakedbody") return moveType === "Fire";
  if (abilityId === "waterabsorb" || abilityId === "stormdrain" || abilityId === "dryskin") return moveType === "Water";
  if (abilityId === "voltabsorb" || abilityId === "lightningrod" || abilityId === "motordrive") return moveType === "Electric";
  if (abilityId === "sapsipper") return moveType === "Grass";
  return false;
}

// 빠른 후보 필터링 및 테라스탈/교체 사전 평가용 피해 비율 추정
export function estimateMoveDamageRatio(battle, attacker, defender, moveId, { powerOverride = 0, defenderTypesOverride = null } = {}) {
  const dex = battle.dex;
  const move = dex.moves.get(moveId);
  if (!move.exists || move.category === "Status") return 0;

  const defTypes = defenderTypesOverride || defender.getTypes?.() || defender.species?.types || [];
  const defAbility = toID(defender.ability || defender.baseAbility || "");
  if (abilityImmunity(defAbility, move.type)) return 0;
  if (toID(defender.item) === "airballoon" && move.type === "Ground") return 0;

  const eff = typeEffectiveness(dex, move.type, defTypes);
  if (eff === 0) return 0;

  let bp = powerOverride || move.basePower || 0;
  if (bp <= 0) {
    if (move.id === "foulplay") bp = 95;
    else if (move.id === "bodypress") bp = 80;
    else if (move.id === "gyroball" || move.id === "heavyslam") bp = 90;
    else bp = 60;
  }

  const atkAbility = toID(attacker.ability || attacker.baseAbility || "");
  const atkItem = toID(attacker.item || "");
  const defItem = toID(defender.item || "");
  const isPhys = move.category === "Physical";

  if (atkAbility === "technician" && bp <= 60) bp *= 1.5;
  if (atkAbility === "sheerforce" && move.secondary) bp *= 1.3;
  if (atkAbility === "ironfist" && move.flags?.punch) bp *= 1.2;
  if (atkAbility === "sharpness" && move.flags?.slicing) bp *= 1.5;
  if (atkAbility === "reckless" && move.recoil) bp *= 1.2;

  const atkStatKey = move.id === "bodypress" ? "def" : isPhys ? "atk" : "spa";
  const defStatKey = move.id === "psyshock" ? "def" : isPhys ? "def" : "spd";
  let atkStat = (attacker.storedStats?.[atkStatKey] || 120) * boostMult(attacker.boosts?.[atkStatKey] || 0);
  let defStat = (defender.storedStats?.[defStatKey] || 110) * boostMult(defender.boosts?.[defStatKey] || 0);

  if (isPhys && (atkAbility === "hugepower" || atkAbility === "purepower")) atkStat *= 2;
  if (atkItem === "lightball" && toID(attacker.species?.baseSpecies) === "pikachu") atkStat *= 2;
  if (isPhys && atkItem === "choiceband") atkStat *= 1.5;
  if (!isPhys && atkItem === "choicespecs") atkStat *= 1.5;
  if (isPhys && attacker.status === "brn" && atkAbility !== "guts" && move.id !== "facade") atkStat *= 0.5;
  if (atkAbility === "guts" && attacker.status && isPhys) atkStat *= 1.5;
  if (!isPhys && defItem === "assaultvest") defStat *= 1.5;
  if (defItem === "eviolite") defStat *= 1.5;
  if (isPhys && defAbility === "marvelscale" && defender.status) defStat *= 1.5;

  const atkTypes = attacker.getTypes?.() || attacker.species?.types || [];
  let stab = atkTypes.includes(move.type) ? (atkAbility === "adaptability" ? 2.0 : 1.5) : 1.0;
  if (attacker.terastallized && attacker.teraType === move.type) {
    stab = atkTypes.includes(move.type) ? 2.0 : 1.5;
  }

  let mod = stab * eff;
  if (atkItem === "lifeorb") mod *= 1.3;
  if (defAbility === "multiscale" && defender.hp >= defender.maxhp) mod *= 0.5;
  if (defAbility === "solidrock" && eff >= 2) mod *= 0.75;
  if (defAbility === "thickfat" && (move.type === "Fire" || move.type === "Ice")) mod *= 0.5;

  const weather = toID(battle.field?.weather || "");
  if (weather === "sunnyday" || weather === "desolateland") {
    if (move.type === "Fire") mod *= 1.5;
    if (move.type === "Water") mod *= 0.5;
  } else if (weather === "raindance" || weather === "primordialsea") {
    if (move.type === "Water") mod *= 1.5;
    if (move.type === "Fire") mod *= 0.5;
  }

  const level = attacker.level || 50;
  const raw = (((2 * level) / 5 + 2) * bp * (atkStat / Math.max(1, defStat))) / 50 + 2;
  const damage = raw * mod * 0.925;
  const acc = move.accuracy === true || move.accuracy == null ? 1 : Math.min(1, move.accuracy / 100);
  return Math.min(2.0, (damage / Math.max(1, defender.maxhp || 150)) * acc);
}

export function estimateHazardDamage(battle, side, mon) {
  let loss = 0;
  const item = toID(mon.item || "");
  const ability = toID(mon.ability || mon.baseAbility || "");
  if (item === "heavydutyboots" || ability === "magicguard") return 0;

  const cond = side.sideConditions || {};
  const types = mon.getTypes?.() || mon.species?.types || [];
  if (cond.stealthrock) {
    loss += 0.125 * typeEffectiveness(battle.dex, "Rock", types);
  }
  const grounded = !types.includes("Flying") && ability !== "levitate" && item !== "airballoon";
  if (grounded && cond.spikes) {
    const layers = cond.spikes.layers || 1;
    loss += layers === 1 ? 0.125 : layers === 2 ? 0.166 : 0.25;
  }
  return loss;
}

function bestThreatFromFoe(battle, foe, me, myTypesOverride = null) {
  if (!foe || foe.fainted) return { ratio: 0, moveId: "", type: "", eff: 1 };
  const dex = battle.dex;
  const moves = (foe.moveSlots || []).map(s => s.id);
  let best = { ratio: 0, moveId: "", type: "", eff: 1 };
  for (const id of moves) {
    const m = dex.moves.get(id);
    if (!m.exists || m.category === "Status") continue;
    const ratio = estimateMoveDamageRatio(battle, foe, me, id, { defenderTypesOverride: myTypesOverride });
    if (ratio > best.ratio) {
      const types = myTypesOverride || me.getTypes?.() || me.species?.types || [];
      best = { ratio, moveId: id, type: m.type, eff: typeEffectiveness(dex, m.type, types) };
    }
  }
  return best;
}

// 테라스탈 발동 조건:
// 1) 방어적: 바뀔 타입이 현재 위협을 실제로 반감 이하(<= 0.5배) 또는 무효화할 때
// 2) 공격적: 테라 자속 보정으로 상대에게 치명타(>= 0.9)를 먹이거나, 트레이너 시그니처/에이스 클러치 상황
export function shouldAiTerastallize(battle, mon, foe, teraType, { trainer = null, aliveCount = 6 } = {}) {
  if (!teraType || !foe || foe.fainted) return false;
  const currentThreat = bestThreatFromFoe(battle, foe, mon);
  const afterEff = typeEffectiveness(battle.dex, currentThreat.type, [teraType]);
  if ((currentThreat.ratio >= 0.42 || currentThreat.eff >= 2) && afterEff <= 0.5) return true;

  const isSig = trainer?.signatureGimmick === "terastallize" || toID(mon.species?.baseSpecies) === toID(trainer?.ace);
  const myTypes = mon.getTypes?.() || mon.species?.types || [];
  for (const s of mon.moveSlots || []) {
    const mv = battle.dex.moves.get(s.id);
    if (!mv.exists || mv.category === "Status" || mv.type !== teraType) continue;
    const baseDmg = estimateMoveDamageRatio(battle, mon, foe, s.id);
    const boostedDmg = myTypes.includes(teraType) ? baseDmg * (4 / 3) : baseDmg * 1.5;
    if (boostedDmg >= 0.9 && baseDmg < 0.85 && afterEff <= 1) return true;
    if (isSig && boostedDmg >= 0.55 && afterEff <= 1) return true;
  }
  return Boolean(isSig && aliveCount <= 2 && afterEff <= 1);
}

function estimateSpeed(mon, battle) {
  let spe = (mon.storedStats?.spe || 100) * boostMult(mon.boosts?.spe || 0);
  if (toID(mon.item) === "choicescarf") spe *= 1.5;
  if (mon.status === "par") spe *= 0.5;
  const weather = toID(battle.field?.weather || "");
  const ab = toID(mon.ability || mon.baseAbility || "");
  if (ab === "sandrush" && weather === "sandstorm") spe *= 2;
  if (ab === "chlorophyll" && weather === "sunnyday") spe *= 2;
  if (ab === "swiftswim" && weather === "raindance") spe *= 2;
  return spe;
}

// =========================================================================
// 6v6 전략 국면 평가함수 (엔진 시뮬레이션 결과 채점용)
// =========================================================================
function evaluateSide6v6(sim, side, foeSide) {
  let score = 0;
  let aliveCount = 0;

  for (const mon of side.pokemon) {
    if (mon.fainted) continue;
    aliveCount += 1;
    const hpRatio = mon.hp / Math.max(1, mon.maxhp);
    // 6v6에서는 생존 마릿수 + 건강한 체력(>50%)의 사이클 내구 가치가 크다
    score += 1.1 + hpRatio * 1.05 + (hpRatio > 0.55 ? 0.14 : 0);

    // 상태이상 페널티 (역할별 차등)
    if (mon.status) {
      const isPhys = (mon.storedStats?.atk || 0) >= (mon.storedStats?.spa || 0);
      if (mon.status === "slp") score -= 0.48;
      else if (mon.status === "frz") score -= 0.55;
      else if (mon.status === "brn") score -= isPhys && toID(mon.ability) !== "guts" ? 0.42 : 0.14;
      else if (mon.status === "tox") score -= 0.34;
      else if (mon.status === "par") score -= (mon.storedStats?.spe || 0) >= 95 ? 0.32 : 0.15;
      else if (mon.status === "psn") score -= 0.18;
    }

    // 6v6 핵심 도구(통굽부츠/먹밥/스카프)가 탁쳐서떨구기로 날아가면 페널티
    if (mon.item) score += 0.05;
  }

  // 6v6 엔트리 해저드 경제: 상대 진영에 깔린 해저드의 가치를 상대 생존 파티 전체 상성으로 합산
  const foeCond = foeSide.sideConditions || {};
  const foeAlive = foeSide.pokemon.filter(p => !p.fainted);
  if (foeAlive.length >= 2) {
    if (foeCond.stealthrock) {
      let srTotal = 0;
      for (const fm of foeAlive) srTotal += estimateHazardDamage(sim, foeSide, fm);
      score += Math.min(1.45, srTotal * 0.95);
    }
    if (foeCond.spikes) {
      const layers = foeCond.spikes.layers || 1;
      const groundedFoes = foeAlive.filter(fm => {
        const ab = toID(fm.ability || "");
        const types = fm.getTypes?.() || fm.species?.types || [];
        return !types.includes("Flying") && ab !== "levitate" && toID(fm.item) !== "heavydutyboots";
      }).length;
      score += Math.min(1.1, groundedFoes * layers * 0.11);
    }
    if (foeCond.toxicspikes) score += 0.28;
  }

  // 벽/순풍 가치
  const myCond = side.sideConditions || {};
  if (myCond.reflect) score += 0.32;
  if (myCond.lightscreen) score += 0.32;
  if (myCond.auroraveil) score += 0.55;
  if (myCond.tailwind) score += 0.28;

  // 현재 필드 액티브 포켓몬의 랭크업·매치업 우위
  const active = side.active?.[0];
  const foeActive = foeSide.active?.[0];
  if (active && !active.fainted) {
    const offBoost = Math.max(0, active.boosts?.atk || 0, active.boosts?.spa || 0);
    const speBoost = Math.max(0, active.boosts?.spe || 0);
    const defBoost = Math.max(0, (active.boosts?.def || 0) + (active.boosts?.spd || 0));
    score += offBoost * 0.28 + speBoost * 0.32 + defBoost * 0.12;
    if (active.volatiles?.dynamax) {
      const remTurns = Math.max(1, active.volatiles.dynamax.turns || 1);
      score += remTurns * 0.32;
    }
    if (foeActive && !foeActive.fainted) {
      const threat = bestThreatFromFoe(sim, foeActive, active);
      score -= Math.min(0.45, threat.ratio * 0.32);
    }
  }

  // 6v6 기믹 보존 가치: 극초반 낭비는 막되 실전 타이밍에 기믹이 자연스럽게 발동되도록 완화
  const gs = sim.yplGimmicks;
  if (gs && aliveCount >= 3) {
    const allowed = gs.allowed?.[side.id];
    const used = gs.usedBySide?.[side.id];
    if (allowed && used) {
      if (allowed.has("dynamax") && !used.has("dynamax")) score += 0.14;
      if (allowed.has("terastallize") && !used.has("terastallize")) score += 0.16;
      if (allowed.has("zmove") && !used.has("zmove")) score += 0.14;
      if (allowed.has("mega") && !used.has("mega")) score += 0.05;
    }
  }

  return score;
}

export function evaluate6v6Board(sim, aiSideId = "p2") {
  const foeSideId = aiSideId === "p1" ? "p2" : "p1";
  if (sim.ended) {
    if (sim.winnerSide === aiSideId || sim.winner === sim[aiSideId].name) return 100;
    if (sim.winnerSide === "tie" || !sim.winner) return 0;
    return -100;
  }
  return evaluateSide6v6(sim, sim[aiSideId], sim[foeSideId]) - evaluateSide6v6(sim, sim[foeSideId], sim[aiSideId]);
}

// =========================================================================
// 실제 @pkmn/sim 복제 및 1턴 시뮬레이션
// =========================================================================
function cloneBattleForSim(battle) {
  const json = battle.toJSON();
  json.log = [];
  json.inputLog = [];
  json.messageLog = [];
  json.sentLogPos = 0;
  json.lastMoveLine = -1;
  const serialized = JSON.stringify(json);
  const allowed = battle.yplGimmicks
    ? { p1: [...battle.yplGimmicks.allowed.p1], p2: [...battle.yplGimmicks.allowed.p2] }
    : null;
  const used = battle.yplGimmicks
    ? {
        p1: [...battle.yplGimmicks.usedBySide.p1],
        p2: [...battle.yplGimmicks.usedBySide.p2],
        m1: [...battle.yplGimmicks.usedByMon.p1.entries()],
        m2: [...battle.yplGimmicks.usedByMon.p2.entries()],
      }
    : null;
  return { serialized, allowed, used };
}

function reviveSim(snap, seed) {
  const sim = loadBattle(JSON.parse(snap.serialized));
  sim.send = () => {};
  sim.prng = new PRNG(seed);
  sim.p1?.clearChoice?.();
  sim.p2?.clearChoice?.();
  if (snap.allowed) {
    attachFourGimmicksRules(sim, { allowedGimmicks: snap.allowed });
    for (const g of snap.used.p1) sim.yplGimmicks.usedBySide.p1.add(g);
    for (const g of snap.used.p2) sim.yplGimmicks.usedBySide.p2.add(g);
    for (const [k, v] of snap.used.m1) sim.yplGimmicks.usedByMon.p1.set(k, v);
    for (const [k, v] of snap.used.m2) sim.yplGimmicks.usedByMon.p2.set(k, v);
    sim.p1.dynamaxUsed = snap.used.p1.includes("dynamax") || !snap.allowed.p1.includes("dynamax");
    sim.p2.dynamaxUsed = snap.used.p2.includes("dynamax") || !snap.allowed.p2.includes("dynamax");
  }
  return sim;
}

function collectCandidates(battle, sideId, { maxMoves = 5, maxSwitches = 2, trainer = null } = {}) {
  const side = battle[sideId];
  const foeSide = battle[sideId === "p1" ? "p2" : "p1"];
  const req = side?.activeRequest;
  const me = side?.active?.[0];
  const foe = foeSide?.active?.[0];
  if (!req || !me) return [];

  if (req.forceSwitch?.[0]) {
    const needRevive = revives(req, 0);
    const opts = [];
    side.pokemon.forEach((p, i) => {
      if (p.active || (needRevive ? !p.fainted : p.fainted)) return;
      const hazardLoss = estimateHazardDamage(battle, side, p);
      const hpAfter = p.hp / Math.max(1, p.maxhp) - hazardLoss;
      const threat = bestThreatFromFoe(battle, foe, p);
      let bestOff = 0;
      for (const s of p.moveSlots || []) bestOff = Math.max(bestOff, foe ? estimateMoveDamageRatio(battle, p, foe, s.id) : 0.3);
      opts.push({ choice: `switch ${i + 1}`, score: hpAfter * 35 + bestOff * 60 - threat.ratio * 70 });
    });
    opts.sort((a, b) => b.score - a.score);
    return opts.slice(0, 3).map(o => o.choice);
  }

  const slotReq = req.active?.[0];
  if (!slotReq) return [];
  const moveOpts = [];
  const aliveCount = side.pokemon.filter(p => !p.fainted).length;
  const isLocked = Boolean(me.volatiles?.lockedmove || me.volatiles?.mustrecharge || me.volatiles?.twoturnmove);
  const isSig = g => Boolean(trainer && (trainer.signatureGimmick === g || (toID(me.species?.baseSpecies) === toID(trainer.ace) && (g === "mega" || g === trainer.signatureGimmick))));

  const canMega = !isLocked && Boolean(slotReq.canMegaEvo && canMonUseGimmick(battle, sideId, me, "mega"));
  const canTera = !isLocked && Boolean(slotReq.canTerastallize && canMonUseGimmick(battle, sideId, me, "terastallize"));
  const canDmax = !isLocked && Boolean(slotReq.canDynamax && canMonUseGimmick(battle, sideId, me, "dynamax"));
  const teraType = typeof slotReq.canTerastallize === "string" ? slotReq.canTerastallize : me.teraType;
  const wantTera = canTera && shouldAiTerastallize(battle, me, foe, teraType, { trainer, aliveCount });

  const myHp = me.hp / Math.max(1, me.maxhp);
  const foeThreat = bestThreatFromFoe(battle, foe, me);

  (slotReq.moves || []).forEach((m, idx) => {
    if (m.disabled) return;
    const id = m.id;
    const data = battle.dex.moves.get(id);
    let prio = 0;
    if (data.category === "Status") {
      if (HAZARD_MOVES.has(id) && !foeSide.sideConditions?.[id]) prio = 85;
      else if (REMOVAL_MOVES.has(id) && Object.keys(side.sideConditions || {}).length > 0) prio = 88;
      else if (RECOVERY_MOVES.has(id) && myHp < 0.65) prio = 86;
      else if (SETUP_MOVES.has(id) && foeThreat.ratio < myHp * 0.7) prio = 80;
      else if (PROTECT_MOVES.has(id)) prio = toID(me.species?.name) === "aegislashblade" ? 95 : 55;
      else if (["willowisp", "toxic", "sleeppowder", "spore", "yawn", "thunderwave"].includes(id) && foe && !foe.status) prio = 72;
      else if (["reflect", "lightscreen"].includes(id) && !side.sideConditions?.[id]) prio = 78;
      else prio = 15;
    } else {
      const dmg = foe ? estimateMoveDamageRatio(battle, me, foe, id) : 0.3;
      prio = dmg * 100 + (PIVOT_MOVES.has(id) ? 22 : 0) + (REMOVAL_MOVES.has(id) && Object.keys(side.sideConditions || {}).length > 0 ? 35 : 0);
      if (id === "fakeout" && me.activeMoveActions > 0) prio = -20;
    }

    const baseChoice = `move ${idx + 1}`;
    moveOpts.push({ choice: baseChoice, score: prio, gimmick: "" });

    if (canMega) moveOpts.push({ choice: `${baseChoice} mega`, score: prio + (isSig("mega") ? 30 : 25), gimmick: "mega" });
    if (wantTera && data.category !== "Status") moveOpts.push({ choice: `${baseChoice} terastallize`, score: prio + (isSig("terastallize") ? 26 : 18), gimmick: "terastallize" });
    if (!isLocked && slotReq.canZMove?.[idx] && canMonUseGimmick(battle, sideId, me, "zmove") && data.category !== "Status") {
      const zBp = calcZMovePower(battle.dex, id);
      const zDmg = foe ? estimateMoveDamageRatio(battle, me, foe, id, { powerOverride: zBp }) : 0.4;
      moveOpts.push({ choice: `${baseChoice} zmove`, score: zDmg * 100 + (isSig("zmove") ? 24 : 14), gimmick: "zmove" });
    }
    if (canDmax && myHp > 0.25 && data.category !== "Status") {
      const maxInfo = slotReq.maxMoves?.maxMoves?.[idx];
      const maxBp = maxInfo ? calcMaxMovePower(battle.dex, id, maxInfo.move) : 110;
      const maxDmg = foe ? estimateMoveDamageRatio(battle, me, foe, id, { powerOverride: maxBp }) : 0.4;
      const dmaxBonus = (isSig("dynamax") ? 26 : 14) + (id === "bounce" || id === "fly" || data.type === "Flying" ? 10 : 0);
      moveOpts.push({ choice: `${baseChoice} dynamax`, score: maxDmg * 100 + dmaxBonus, gimmick: "dynamax" });
    }
  });

  moveOpts.sort((a, b) => b.score - a.score);
  const picked = moveOpts.slice(0, maxMoves);
  // 기믹별 최상위 1개씩은 슬라이싱에 잘리지 않도록 시뮬레이션 후보에 포함
  for (const g of ["mega", "zmove", "dynamax", "terastallize"]) {
    if (!picked.some(o => o.gimmick === g)) {
      const bestG = moveOpts.find(o => o.gimmick === g);
      if (bestG) picked.push(bestG);
    }
  }
  const pickedMoves = picked.map(o => o.choice);

  const switches = [];
  if (!slotReq.trapped) {
    side.pokemon.forEach((bench, i) => {
      if (bench.active || bench.fainted) return;
      const hazardLoss = estimateHazardDamage(battle, side, bench);
      const hpAfter = bench.hp / Math.max(1, bench.maxhp) - hazardLoss;
      if (hpAfter <= 0.12) return;
      const incoming = bestThreatFromFoe(battle, foe, bench);
      let bestOff = 0;
      for (const s of bench.moveSlots || []) bestOff = Math.max(bestOff, foe ? estimateMoveDamageRatio(battle, bench, foe, s.id) : 0.3);
      switches.push({ choice: `switch ${i + 1}`, score: (foeThreat.ratio - incoming.ratio) * 90 + bestOff * 45 - hazardLoss * 60 });
    });
    switches.sort((a, b) => b.score - a.score);
  }

  return [...pickedMoves, ...switches.slice(0, maxSwitches).map(s => s.choice)];
}

// =========================================================================
// 팀 프리뷰 가변 선봉 선택 & 세트 간 기믹 선택
// =========================================================================
export function chooseAiLeadOrder(battle, sideId = "p2") {
  const side = battle[sideId];
  const foeSide = battle[sideId === "p1" ? "p2" : "p1"];
  const myTeam = side?.pokemon || [];
  const foeTeam = foeSide?.pokemon || [];
  if (!myTeam.length) return "team 123456";

  const scores = myTeam.map((mon, idx) => {
    let score = 0;
    const moves = (mon.moveSlots || []).map(s => s.id);
    if (moves.some(m => HAZARD_MOVES.has(m))) score += 22;
    if (moves.some(m => PIVOT_MOVES.has(m))) score += 14;
    if (toID(mon.item) === "focussash") score += 14;
    if (["sandstream", "drought", "electricsurge", "intimidate"].includes(toID(mon.ability))) score += 15;

    for (const foe of foeTeam) {
      let bestOff = 0;
      for (const m of moves) {
        const mv = battle.dex.moves.get(m);
        if (mv.exists && mv.category !== "Status") {
          bestOff = Math.max(bestOff, typeEffectiveness(battle.dex, mv.type, foe.species?.types || []));
        }
      }
      score += bestOff * 3;
      let worstDef = 1;
      for (const ft of foe.species?.types || []) {
        worstDef = Math.max(worstDef, typeEffectiveness(battle.dex, ft, mon.species?.types || []));
      }
      score -= worstDef * 2.5;
    }
    return { idx: idx + 1, score };
  });

  scores.sort((a, b) => b.score - a.score);
  return `team ${scores.map(s => s.idx).join("")}`;
}

export function chooseAiGimmick(trainer, remainingGimmicks = ["mega", "zmove", "dynamax", "terastallize"]) {
  if (!remainingGimmicks.length) return "terastallize";
  const hasMega = Object.values(trainer.gimmickItems || {}).some(g => g.mega);
  const hasZ = Object.values(trainer.gimmickItems || {}).some(g => g.zmove);
  const order = ["mega", "terastallize", "dynamax", "zmove"];
  for (const g of order) {
    if (!remainingGimmicks.includes(g)) continue;
    if (g === "mega" && !hasMega) continue;
    if (g === "zmove" && !hasZ && remainingGimmicks.length > 1) continue;
    return g;
  }
  return remainingGimmicks[0];
}

// =========================================================================
// 메인 6v6 랭커 AI 의사결정 (실제 엔진 2인 페이오프 행렬 + 미니맥스/기대값 혼합)
// =========================================================================
export function chooseWorldTournamentAction(battle, sideId = "p2", { roundIndex = 3, trainer = null } = {}) {
  const side = battle[sideId];
  const foeSideId = sideId === "p1" ? "p2" : "p1";
  const req = side?.activeRequest;
  if (!req || req.wait) return null;

  if (req.teamPreview) return chooseAiLeadOrder(battle, sideId);

  const championship = roundIndex >= 4; // 4강 / 결승 (Tier 3 챔피언 풀 탐색)
  const aiCandidates = collectCandidates(battle, sideId, {
    maxMoves: championship ? 6 : 5,
    maxSwitches: championship ? 3 : 2,
    trainer,
  });
  if (!aiCandidates.length) return "move 1";
  if (aiCandidates.length === 1) return aiCandidates[0];

  // 강제 교체 시: 교체 후 다음 턴 상대 최선 공격까지 1턴 시뮬레이션해 가장 안전한 요원 투입
  if (req.forceSwitch?.[0]) {
    const snap = cloneBattleForSim(battle);
    let bestChoice = aiCandidates[0];
    let bestVal = -Infinity;
    for (const c of aiCandidates) {
      try {
        const sim = reviveSim(snap, [11, 22, 33, 44]);
        if (!sim.choose(sideId, c)) continue;
        const val = evaluate6v6Board(sim, sideId);
        sim.destroy();
        if (val > bestVal) { bestVal = val; bestChoice = c; }
      } catch { /* ignore */ }
    }
    return bestChoice;
  }

  // 상대(플레이어)가 고를 법한 후보 생성 (시뮬레이션용)
  const foeCandidates = collectCandidates(battle, foeSideId, {
    maxMoves: championship ? 4 : 3,
    maxSwitches: championship ? 2 : 1,
  });
  const effectiveFoe = foeCandidates.length ? foeCandidates : ["move 1"];
  const snap = cloneBattleForSim(battle);
  const worstWeight = championship ? 0.75 : 0.65;
  const meanWeight = 1 - worstWeight;

  const scored = [];
  let bestScore = -Infinity;

  for (const aiC of aiCandidates) {
    const vals = [];
    for (let j = 0; j < effectiveFoe.length; j += 1) {
      const foeC = effectiveFoe[j];
      try {
        const sim = reviveSim(snap, [17 + j * 13, 29, 43, 61]);
        const ok1 = sim.choose(sideId, aiC);
        const ok2 = sim.choose(foeSideId, foeC);
        if (ok1 && ok2) {
          vals.push(evaluate6v6Board(sim, sideId));
        }
        sim.destroy();
      } catch { /* ignore invalid simulation branch */ }
    }
    if (!vals.length) continue;
    const worst = Math.min(...vals);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const score = worst * worstWeight + mean * meanWeight;
    scored.push({ choice: aiC, score });
    if (score > bestScore) bestScore = score;
  }

  if (!scored.length) return aiCandidates[0];
  scored.sort((a, b) => b.score - a.score);
  const validScored = scored.filter(s => validateFourGimmicksChoice(battle, sideId, s.choice).ok);
  const pool = validScored.length ? validScored : scored;
  const topScore = pool[0].score;
  // 64강/32강(Tier 1)은 상위 0.6점, 16강/8강(Tier 2)은 상위 0.25점 밴드, 4강/결승(Tier 3)은 무조건 최선 수 선택
  const band = roundIndex <= 1 ? 0.6 : roundIndex <= 3 ? 0.25 : 0;
  if (band > 0) {
    const topBand = pool.filter(s => s.score >= topScore - band);
    if (topBand.length > 1) return topBand[Math.floor(Math.random() * topBand.length)].choice;
  }
  return pool[0].choice;
}
