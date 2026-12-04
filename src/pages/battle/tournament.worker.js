// 월드 토너먼트 전용 배틀 워커 (6v6 4대 기믹 + Bo3 피어리스 규칙 + 전술 AI).
// 배틀 종료 및 워커 교체 시 battle.destroy()와 타이머 정리를 보장한다.
import { FOUR_GIMMICKS_FORMAT_ID, choose, forfeit, readout, startBattle, validateTeam } from "../../../supabase/functions/battle/engine.mjs";
import { chooseWorldTournamentAction } from "../../services/worldTournamentAi.js";

const CPU = "p2";
let battle = null;
let meta = null;
let aiTimer = null;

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
  return {
    inputLog: out.inputLog,
    gimmicks: out.gimmicks,
    row: {
      id: "wt",
      kind: "tournament",
      regulation: "4gimmicks",
      format_id: battle.format.id,
      status,
      p1_name: battle.p1.name,
      p2_name: battle.p2.name,
      turn: out.turn,
      winner: out.winner,
      ended_by: meta?.endedBy || (out.ended ? "battle" : null),
      spectator_log: out.spectatorLog,
      created_at: meta?.createdAt,
      gimmicks: out.gimmicks,
    },
    view: {
      side: "p1",
      status,
      turn: out.turn,
      winner: out.winner,
      request: out.ended ? null : request,
      chosen: !out.ended && request && !request.wait && battle.p1.isChoiceDone() ? "chosen" : null,
      log: out.sideLog.p1,
      gimmicks: out.gimmicks,
    },
  };
}

function fallbackChoice(b, sideId) {
  const req = b[sideId]?.activeRequest;
  if (!req) return "pass";
  if (req.teamPreview) return "team 123456";
  if (req.forceSwitch?.[0]) {
    const idx = b[sideId].pokemon.findIndex(p => !p.active && !p.fainted);
    return idx >= 0 ? `switch ${idx + 1}` : "pass";
  }
  const idx = (req.active?.[0]?.moves || []).findIndex(m => !m.disabled);
  return idx >= 0 ? `move ${idx + 1}` : "move 1";
}

function think() {
  let moved = false;
  for (let i = 0; i < 6 && battle && !battle.ended; i += 1) {
    const req = battle[CPU].activeRequest;
    if (!req || req.wait || battle[CPU].isChoiceDone()) break;
    const before = battle.inputLog.length;
    let picked = null;
    try { picked = chooseWorldTournamentAction(battle, CPU); } catch (e) { console.error("wt-ai", e); }
    if (!picked || !choose(battle, null, CPU, picked).ok) {
      choose(battle, null, CPU, fallbackChoice(battle, CPU));
    }
    if (battle.inputLog.length === before) break;
    moved = true;
  }
  return moved;
}

const handlers = {
  start({ p1Name, p2Name, p1Team, p2Team, allowedGimmicks }) {
    cleanupBattle();
    const problems = validateTeam(FOUR_GIMMICKS_FORMAT_ID, p1Team);
    if (problems) throw Object.assign(new Error("파티가 4대 기믹 규정에 맞지 않습니다."), { problems }); // i18n-keep: 워커는 번역 카탈로그를 갖지 않는다
    const seed = Array.from({ length: 4 }, () => Math.floor(Math.random() * 0x10000));
    battle = startBattle({
      formatid: FOUR_GIMMICKS_FORMAT_ID,
      seed,
      p1: { name: p1Name || "P1", team: p1Team },
      p2: { name: p2Name || "P2", team: p2Team },
      allowedGimmicks,
    });
    meta = { createdAt: new Date().toISOString(), endedBy: null };
    return snapshot();
  },
  choose({ choice }) {
    if (!battle) throw new Error("진행 중인 배틀이 없습니다."); // i18n-keep: 워커는 번역 카탈로그를 갖지 않는다
    const done = choose(battle, null, "p1", String(choice));
    if (!done.ok) throw new Error(done.error?.replace(/^\[[^\]]+\]\s*/, "") || "고를 수 없는 선택입니다."); // i18n-keep: 워커는 번역 카탈로그를 갖지 않는다
    return snapshot();
  },
  forfeit() {
    if (!battle) throw new Error("진행 중인 배틀이 없습니다."); // i18n-keep: 워커는 번역 카탈로그를 갖지 않는다
    forfeit(battle, "p1");
    meta.endedBy = "forfeit";
    return snapshot();
  },
  destroy() {
    cleanupBattle();
    return { destroyed: true };
  },
};

self.onmessage = ({ data }) => {
  const { id, type, ...args } = data;
  try {
    const res = handlers[type](args);
    self.postMessage({ id, ok: true, ...res });
  } catch (e) {
    self.postMessage({ id, ok: false, error: e.message || String(e), problems: e.problems });
    return;
  }
  if (type !== "destroy" && battle && !battle.ended) {
    aiTimer = setTimeout(() => {
      aiTimer = null;
      if (battle && !battle.ended && think()) {
        self.postMessage({ push: true, ok: true, ...snapshot() });
      }
    }, 0);
  }
};
