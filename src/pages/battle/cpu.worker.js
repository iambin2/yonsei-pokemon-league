/* 컴퓨터와의 배틀 (src/services/battleCpu.js) + 월드 토너먼트 (src/services/worldTournamentAi.js).
   엔진과 컴퓨터가 이 워커에서 돌아 화면은 생각하는 동안에도 멈추지 않는다.
   주고받는 말:
   - 일반 CPU: start { formatid, name, team, level } · resume { inputLog, level } · choose { choice } · forfeit
   - 월드 토너먼트: wtStart { p1Name, p2Name, p1Team, p2Team, allowedGimmicks } · choose · forfeit · destroy */
import { Dex } from "@pkmn/sim";
import { CPU_NAME, FOUR_GIMMICKS_FORMAT_ID, formatId, randomTeam, readout, replay, startBattle, choose, forfeit, validateTeam } from "../../../supabase/functions/battle/engine.mjs";
import { buildDefaultTeamFromPicks, buildNatDexDraft, getSpeciesCatalog } from "../../../supabase/functions/battle/natDexDraft.mjs";
import { createCpu, quickChoice } from "../../services/battleCpu.js";
import { levelOf } from "../../services/cpuLevels.js";
import { chooseWorldTournamentAction } from "../../services/worldTournamentAi.js";
import { revives } from "../../services/battleLog.js";

/* the bundle leaves the national learnsets out (scripts/oldLearnsets.mjs): 포켓몬 챔피언스 brings its own. 월드 토너먼트 drafts from every
   Pokémon there is, so it brings them in when it opens, in a file of their own (the ?full escapes the plugin's empty stand-in) */
let national = null;
const nationalLearnsets = () => (national ??= Promise.all([
  import("../../../node_modules/@pkmn/sim/build/esm/data/learnsets.mjs?full"),
  import("../../../node_modules/@pkmn/sim/build/esm/data/legality.mjs?full"),
]).then(([{ Learnsets }, { Legality }]) => { mergeLearnsets(Learnsets, Legality); Object.assign(Dex.data.Learnsets, Learnsets); }, e => { national = null; throw e; }));
/* how the engine joins the two as it loads (@pkmn/sim dex.mjs merge): each move's ways of learning, the newest generation first */
const ORDER = "MTLREVDSC";
function mergeLearnsets(learnsets, legality) {
  for (const [id, entry] of Object.entries(legality)) {
    const into = learnsets[id] ??= {};
    for (const [key, value] of Object.entries(entry)) {
      if (key !== "learnset") { into[key] = value; continue; }
      into.learnset ??= {};
      for (const [move, ways] of Object.entries(value)) into.learnset[move] = [...(into.learnset[move] || []), ...ways].sort((a, b) => b[0] - a[0] || ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]));
    }
  }
}

const CPU = "p2";
let mode = "cpu";
let battle = null, cpu = null, meta = null, aiTimer = null;

function cleanupBattle() {
  if (aiTimer != null) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (battle) {
    try { battle.destroy(); } catch { /* ignore */ }
    battle = null;
  }
}

function snapshot() {
  const out = readout(battle);
  const status = out.ended ? "ended" : "active";
  const request = out.request.p1;
  const isWt = mode === "tournament";
  return {
    inputLog: out.inputLog,
    ...(isWt ? { gimmicks: out.gimmicks } : {}),
    row: {
      id: isWt ? "wt" : "cpu",
      kind: isWt ? "tournament" : "cpu",
      regulation: isWt ? "4gimmicks" : meta.regulation,
      format_id: battle.format.id,
      status,
      p1_name: battle.p1.name,
      p2_name: battle.p2.name,
      turn: out.turn,
      winner: out.winner,
      ended_by: meta?.endedBy || (out.ended ? "battle" : null),
      spectator_log: out.spectatorLog,
      created_at: meta?.createdAt,
      ...(isWt ? { gimmicks: out.gimmicks } : {}),
    },
    view: {
      side: "p1",
      status,
      turn: out.turn,
      winner: out.winner,
      request: out.ended ? null : request,
      // the player chose and the computer is still to: the screen waits as it waits for a person
      chosen: !out.ended && request && !request.wait && battle.p1.isChoiceDone() ? "chosen" : null,
      log: out.sideLog.p1,
      ...(isWt ? { gimmicks: out.gimmicks } : {}),
    },
  };
}

function wtFallbackChoice(b, sideId) {
  const req = b[sideId]?.activeRequest;
  if (!req) return "pass";
  if (req.teamPreview) return `team ${b[sideId].pokemon.map((_, i) => i + 1).join("")}`;
  if (req.forceSwitch?.[0]) {
    const needRevive = revives(req, 0);
    const idx = b[sideId].pokemon.findIndex(p => !p.active && (needRevive ? !p.fainted : p.fainted));
    return idx >= 0 ? `switch ${idx + 1}` : "pass";
  }
  const idx = (req.active?.[0]?.moves || []).findIndex(m => !m.disabled && m.pp !== 0);
  return idx >= 0 ? `move ${idx + 1}` : "move 1";
}

/* the computer answers whatever the battle asks of it. A choice the engine refuses (never expected) falls back to the quick player.
   true when its choice completed a turn (the engine wrote it to the input log), so the screen has something new */
function think() {
  let moved = false;
  for (let i = 0; i < 6 && battle && !battle.ended; i++) {
    const req = battle[CPU].activeRequest;
    if (!req || req.wait || battle[CPU].isChoiceDone()) break;
    const before = battle.inputLog.length;
    let picked = null;
    if (mode === "tournament") {
      try { picked = chooseWorldTournamentAction(battle, CPU, { roundIndex: meta?.roundIndex ?? 3, trainer: meta?.trainerMeta || null }); } catch (e) { console.error("wt-ai", e); }
      if (!picked || !choose(battle, null, CPU, picked).ok) {
        if (!choose(battle, null, CPU, wtFallbackChoice(battle, CPU)).ok) {
          choose(battle, null, CPU, quickChoice(battle, CPU));
        }
      }
    } else {
      try { picked = cpu.decide(battle, CPU); } catch (e) { console.error("cpu", e); }
      if (!picked || !choose(battle, null, CPU, picked).ok) choose(battle, null, CPU, quickChoice(battle, CPU));
    }
    if (battle.inputLog.length === before) break;
    moved = true;
  }
  return moved;
}

function beginCpu(next, info) {
  mode = "cpu";
  battle = next;
  meta = info;
  cpu = createCpu(battle.format.id, levelOf(info.level).options);
}

const handlers = {
  start({ regulation, battleFormat, inverse = false, name, team, level }) {
    cleanupBattle();
    const formatid = formatId(regulation, battleFormat, inverse);
    const p1 = team === "random" ? randomTeam(formatid) : team;
    const problems = validateTeam(formatid, p1);
    if (problems) throw Object.assign(new Error("파티가 규정에 맞지 않습니다."), { problems }); // i18n-keep: the worker has no catalogs
    const seed = Array.from({ length: 4 }, () => Math.floor(Math.random() * 0x10000));
    const p2 = randomTeam(formatid, Math.random, { meta: true });
    beginCpu(startBattle({ formatid, seed, p1: { name, team: p1 }, p2: { name: CPU_NAME, team: p2 } }), { regulation, createdAt: new Date().toISOString(), level });
    return snapshot();
  },
  resume({ inputLog, regulation, createdAt, endedBy, level }) {
    cleanupBattle();
    beginCpu(replay(inputLog), { regulation, createdAt, endedBy, level });
    return snapshot();
  },
  wtDraft() {
    return { draft: buildNatDexDraft() };
  },
  wtBuildDefaults({ speciesList }) {
    return { team: buildDefaultTeamFromPicks(speciesList) };
  },
  wtCatalog({ species }) {
    return { catalog: getSpeciesCatalog(species) };
  },
  wtValidate({ team }) {
    return { problems: validateTeam(FOUR_GIMMICKS_FORMAT_ID, team) };
  },
  wtStart({ p1Name, p2Name, p1Team, p2Team, allowedGimmicks, roundIndex = 0, trainerMeta = null }) {
    cleanupBattle();
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, p1Team);
    if (problems) throw Object.assign(new Error("파티가 4대 기믹 규정에 맞지 않습니다."), { problems }); // i18n-keep: 워커는 번역 카탈로그를 갖지 않는다
    const seed = Array.from({ length: 4 }, () => Math.floor(Math.random() * 0x10000));
    mode = "tournament";
    cpu = null;
    battle = startBattle({
      formatid: FOUR_GIMMICKS_FORMAT_ID,
      seed,
      p1: { name: p1Name || "P1", team: p1Team },
      p2: { name: p2Name || "P2", team: p2Team },
      allowedGimmicks,
    });
    meta = { createdAt: new Date().toISOString(), endedBy: null, roundIndex, trainerMeta };
    return snapshot();
  },
  choose({ choice }) {
    if (!battle) throw new Error("진행 중인 배틀이 없습니다."); // i18n-keep: the worker has no catalogs
    const done = choose(battle, null, "p1", String(choice));
    if (!done.ok) {
      const stripped = done.error?.replace(/^\[[^\]]+\]\s*/, "") || "";
      throw new Error(/[가-힣]/.test(stripped) ? stripped : "고를 수 없는 선택입니다."); // i18n-keep: the worker has no catalogs
    }
    return snapshot();
  },
  forfeit() {
    if (!battle) throw new Error("진행 중인 배틀이 없습니다."); // i18n-keep: the worker has no catalogs
    forfeit(battle, "p1");
    meta.endedBy = "forfeit";
    return snapshot();
  },
  destroy() {
    cleanupBattle();
    return { destroyed: true };
  },
};

self.onmessage = async ({ data }) => {
  const { id, type, ...args } = data;
  try {
    if (type.startsWith("wt") && !Object.keys(Dex.data.Learnsets).length) await nationalLearnsets();
    self.postMessage({ id, ok: true, ...handlers[type](args) });
  } catch (e) {
    self.postMessage({ id, ok: false, error: e.message || String(e), problems: e.problems });
    return;
  }
  // the reply goes first; then the computer thinks, and a turn its choice completes is sent on its own
  if (type !== "destroy" && battle && !battle.ended) {
    if (aiTimer != null) clearTimeout(aiTimer);
    aiTimer = setTimeout(() => {
      aiTimer = null;
      try {
        if (battle && !battle.ended && think()) self.postMessage({ push: true, ok: true, ...snapshot() });
      } catch (e) {
        self.postMessage({ push: true, ok: false, error: e?.message || "상대 선택을 처리하지 못했습니다." }); // i18n-keep: the worker has no catalogs
      }
    }, 0);
  }
};
