// 월드 토너먼트 (National Dex 전 포켓몬 드래프트 · 챔피언십 커스텀 세팅 · 64강 Bo1 브래킷 · VS 페이스오프 · 우승 대관식).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Button from "../../components/common/Button.jsx";
import Dropdown from "../../components/common/Dropdown.jsx";
import Fig from "../../components/common/Fig.jsx";
import Loader from "../../components/common/Loader.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import PickerSheet, { PickField } from "../../components/common/PickerSheet.jsx";
import { BackLink, Bang, Bar, Cell, Chips, Counter, Dock, Mon, Row, SectionHead, Toast } from "../../components/common/Board.jsx";
import StandTable from "../../components/common/StandTable.jsx";
import { siteConfirm } from "../../components/common/SiteDialog.jsx";
import { DUR, EASE_IN, EASE_OUT, STAGGER, forgetLine, place, reduced, slideLine } from "../../components/common/motion.js";
import { TYPE_OPTIONS } from "../../data/index.js";
import {
  ALIGNMENTS,
  STAT_KEYS,
  STAT_LABELS,
  TYPE_KO,
  alignmentDisplay,
  bilingualName,
  moveMetadata,
  onSpriteError,
  spriteUrl,
  typeName,
} from "../../services/teamBuilderCore.js";
import { toID } from "../../services/battleLog.js";
import { trainerLabel, trainerLine, trainerTitle } from "../../services/worldTournamentRoster.js";
import { DRAFT_SLOT_META, EV_PRESETS, normalizeCustomMember } from "../../services/worldTournamentDraft.js";
import {
  ALL_GIMMICKS,
  TOURNAMENT_ROUNDS,
  WORLD_TOURNAMENT_TITLE,
  applyReinforcement,
  confirmTournamentDraft,
  confirmTournamentSetup,
  createTournamentRun,
  currentOpponent,
  currentRoundSpec,
  enterVsFaceoff,
  fetchTournamentBoard,
  finishTournamentSet,
  openTournamentSetup,
  pickDraftSlot,
  readTournamentBoard,
  readTournamentRun,
  saveTournamentRun,
  startTournamentSet,
  submitTournamentChampion,
  trainerById,
} from "../../services/worldTournament.js";
import { STAT_LETTERS, TypeBadges } from "../builder/BuilderPanels.jsx";
import { GimmickEmblem, TournamentStage, TournamentTrack } from "./TournamentEmblems.jsx";
import { LobbyStage, nameOf } from "./Stage.jsx";
import { useLang } from "../../i18n/useLang.js";
import { lang } from "../../i18n/lang.js";
import { sep, t } from "../../i18n/t.js";

const MEGA_EMBLEM = "/brand/mega-evolution.png";
const WIDE_QUERY = "(min-width: 860px)";
const WT_NAME_KEY = "ypl-battle:wt:name";
const readSavedWtName = () => { try { return localStorage.getItem(WT_NAME_KEY) || ""; } catch { return ""; } };
const isMegaStoneItem = item => Boolean(
  item && (/^(Red|Blue) Orb$/i.test(item) || (/ite( [XY])?$/i.test(item) && !/^Eviolite$/i.test(item)))
);

function useWide() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const q = window.matchMedia(WIDE_QUERY);
    const onChange = () => setWide(q.matches);
    q.addEventListener("change", onChange);
    return () => q.removeEventListener("change", onChange);
  }, []);
  return wide;
}

const GIMMICK_LABEL = () => ({
  mega: t("메가진화"),
  zmove: t("Z기술"),
  dynamax: t("다이맥스"),
  terastallize: t("테라스탈"),
});

const ROUND_NUM = { r64: "64", r32: "32", r16: "16", qf: "8", sf: "4" };

const TERA_TYPES = [
  "Normal", "Fire", "Water", "Electric", "Grass", "Ice",
  "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug",
  "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy",
];

const Z_CRYSTAL_TYPES = {
  "Normalium Z": "Normal", "Firium Z": "Fire", "Waterium Z": "Water", "Electrium Z": "Electric",
  "Grassium Z": "Grass", "Icium Z": "Ice", "Fightinium Z": "Fighting", "Poisonium Z": "Poison",
  "Groundium Z": "Ground", "Flyinium Z": "Flying", "Psychium Z": "Psychic", "Buginium Z": "Bug",
  "Rockium Z": "Rock", "Ghostium Z": "Ghost", "Dragonium Z": "Dragon", "Darkinium Z": "Dark",
  "Steelium Z": "Steel", "Fairium Z": "Fairy",
};
const Z_CRYSTALS = new Set(Object.keys(Z_CRYSTAL_TYPES));

const GENERAL_ITEMS = [
  "Leftovers", "Life Orb", "Choice Scarf", "Choice Band", "Choice Specs",
  "Focus Sash", "Heavy-Duty Boots", "Assault Vest", "Rocky Helmet",
  "Black Sludge", "Air Balloon", "Weakness Policy", "Sitrus Berry",
  "White Herb", "Light Clay", "Toxic Orb", "Flame Orb", "Expert Belt",
  "Booster Energy", "Loaded Dice", "Covert Cloak", "Clear Amulet",
  "Eviolite", "Safety Goggles", "Mental Herb",
  ...Z_CRYSTALS,
];

const BASE_TOP = 180;
const STAT_WORD = () => ({ hp: "HP", atk: t("공격||Atk"), def: t("방어||Def"), spa: t("특공||SpA"), spd: t("특방||SpD"), spe: t("스피") });

function statsAt50(res, species, evs = {}, nature = "", baseOverride = null) {
  const base = baseOverride || res?.detail?.pokedex?.[toID(species)]?.baseStats;
  if (!base) return null;
  const alignment = ALIGNMENTS.find(a => a.id === toID(nature));
  return Object.fromEntries(STAT_KEYS.map(k => {
    const ev = Math.max(0, Math.min(252, Number(evs?.[k]) || 0));
    if (k === "hp") {
      if (toID(species) === "shedinja") return [k, 1];
      return [k, Math.floor(((2 * base.hp + 31 + Math.floor(ev / 4)) * 50) / 100) + 60];
    }
    const raw = Math.floor(((2 * base[k] + 31 + Math.floor(ev / 4)) * 50) / 100) + 5;
    const mult = alignment?.plus === k ? 1.1 : alignment?.minus === k ? 0.9 : 1;
    return [k, Math.floor(raw * mult)];
  }));
}

function BaseStatBars({ baseStats, bestByKey = null }) {
  if (!baseStats) return null;
  const labels = STAT_WORD();
  const bst = STAT_KEYS.reduce((sum, k) => sum + (baseStats[k] || 0), 0);
  return (
    <div className="streak-stats">
      {STAT_KEYS.map(k => {
        const val = baseStats[k] || 0;
        const isDown = bestByKey && val < bestByKey[k];
        return (
          <div key={k} className={"streak-stat" + (isDown ? " down" : "")}>
            <small>{labels[k]}</small>
            <Bar value={Math.min(1, val / BASE_TOP)} />
            <b>{val}</b>
          </div>
        );
      })}
      <div className="wtp-bst-row">
        <span>{t("종족값 합계")}</span>
        <b>{bst}</b>
      </div>
    </div>
  );
}

const wtWorker = () => new Worker(new URL("./cpu.worker.js", import.meta.url), { type: "module" });

function callWtWorker(type, args = {}) {
  return new Promise((resolve, reject) => {
    const w = wtWorker();
    w.onmessage = ({ data }) => {
      w.terminate();
      if (data.ok) resolve(data);
      else reject(new Error(data.error || "worker error"));
    };
    w.onerror = e => {
      w.terminate();
      reject(e);
    };
    w.postMessage({ id: 1, type, ...args });
  });
}

// 배틀 중 양측 기믹 현황 HUD (Arena 내부에 통합되어 100dvh 무스크롤 프레임 유지)
export function TournamentGimmickHud({ gimmicks, run, roundLabel, speedLabel = "", onCycleSpeed = null }) {
  if (!gimmicks) return null;
  const labels = GIMMICK_LABEL();
  const renderSide = (sideName, side, cls) => (
    <div className={`wt-hud-side ${cls}`} aria-label={sideName}>
      {ALL_GIMMICKS.map(g => {
        const allowed = side.allowed.includes(g);
        const used = side.used.includes(g);
        const stateClass = !allowed ? "lock" : used ? "used" : "ready";
        const stateText = !allowed ? t("제한") : used ? t("사용함") : t("사용 가능");
        return (
          <span
            key={g}
            className={`wt-hud-emb ${stateClass}`}
            title={`${sideName} ${labels[g]} (${stateText})`}
            aria-label={`${sideName} ${labels[g]} ${stateText}`}
          >
            <GimmickEmblem kind={g} size={20} />
          </span>
        );
      })}
    </div>
  );
  const centerLabel = roundLabel || (run ? t(currentRoundSpec(run).labelKey) : t("월드 토너먼트"));
  return (
    <div className="wt-hud" aria-label={t("양측 기믹 현황")}>
      {renderSide(t("내 기믹"), gimmicks.p1, "own")}
      <div className="wt-hud-center t12">
        <i className="lamp sig" aria-hidden="true" />
        <b>{centerLabel}</b>
        {speedLabel && onCycleSpeed && (
          <button
            type="button"
            className="wt-speed-btn"
            onClick={onCycleSpeed}
            title={t("배틀 연출 속도 전환")}
            aria-label={t("연출 속도 {0}", [speedLabel])}
          >
            {speedLabel}
          </button>
        )}
      </div>
      {renderSide(t("상대 기믹"), gimmicks.p2, "foe")}
    </div>
  );
}

// =========================================================================
// 도전 > 월드 토너먼트 로비 탭 (YPL League Almanac + 도전의 탑 통일)
// =========================================================================
export function WorldTournamentOpen({ res, onOpen, tabs, segment }) {
  const lang = useLang();
  const [run, setRun] = useState(() => readTournamentRun());
  const [board, setBoard] = useState(() => readTournamentBoard());
  const [boardMode, setBoardMode] = useState("titles");
  const [playerName, setPlayerName] = useState(readSavedWtName);
  const [starting, setStarting] = useState(false);

  const onNameChange = val => {
    setPlayerName(val);
    try { localStorage.setItem(WT_NAME_KEY, val); } catch { /* ignore */ }
  };

  const startNew = async () => {
    if (run?.status === "active") {
      const ok = await siteConfirm({
        title: t("새 토너먼트를 시작할까요?"),
        body: t("진행 중인 월드 토너먼트 기록은 초기화됩니다."),
        confirmLabel: t("새로 도전"),
        danger: true,
      });
      if (!ok) return;
    }
    const cleanName = playerName.trim().slice(0, 16) || t("나");
    setStarting(true);
    try {
      const { draft } = await callWtWorker("wtDraft");
      const next = createTournamentRun({ playerName: cleanName, draft });
      saveTournamentRun(next);
      setRun(next);
      onOpen("wt");
    } catch {
      const next = createTournamentRun({ playerName: cleanName });
      saveTournamentRun(next);
      setRun(next);
      onOpen("wt");
    } finally {
      setStarting(false);
    }
  };

  const resumeRun = () => {
    if (!run) return;
    onOpen("wt");
  };

  const ranked = useMemo(() => {
    const list = [...board];
    if (boardMode === "turns") list.sort((a, b) => (a.best_turns || 999) - (b.best_turns || 999));
    else list.sort((a, b) => (b.titles - a.titles) || ((a.best_turns || 999) - (b.best_turns || 999)));
    return list.map((r, i) => ({
      rank: i + 1,
      name: r.trainer_name,
      points: boardMode === "turns" ? (r.best_turns || 0) : (r.titles || 0),
      mine: Boolean(r.mine),
    }));
  }, [board, boardMode]);

  const myBest = board.find(r => r.mine);
  const heroTitles = myBest?.titles || 0;
  const spec = run ? currentRoundSpec(run) : null;
  const roundNum = spec ? ROUND_NUM[spec.id] : null;

  useEffect(() => {
    let live = true;
    setBoard(readTournamentBoard());
    fetchTournamentBoard().then(rows => { if (live && Array.isArray(rows)) setBoard(rows); });
    return () => { live = false; };
  }, [run]);

  return (
    <div className="bt-page">
      <h1 className="page-title">{t("배틀")}</h1>
      {tabs}
      {segment}
      <div className="bt-lobby">
        <div className="bt-lobby-main">
          <div className="streak-scene">
            <TournamentStage res={res} run={run} party={run?.playerTeam?.length ? { members: run.playerTeam } : null} lang={lang} />
          </div>

          <div className="wtp-lobby-name">
            <label className="t12 dim" htmlFor="wt-player-name">{t("도전자 이름")}</label>
            <input
              id="wt-player-name"
              className="in"
              maxLength={16}
              value={playerName}
              onChange={e => onNameChange(e.target.value)}
              placeholder={t("나")}
            />
          </div>

          <Dock>
            <div className="bt-end-keys">
              {run?.status === "active" && <Button variant="main" onClick={resumeRun}>{t("이어서 하기")}</Button>}
              <Button variant={run?.status === "active" ? "second" : "main"} loading={starting} onClick={startNew}>
                {run?.status === "active" ? t("새로 도전") : t("드래프트 시작")}
              </Button>
            </div>
          </Dock>
        </div>

        <div className="bt-lobby-set streak-side">
          <div className="streak-run">
            <div className="pn streak-hero">
              <span className="t12 dim streak-named">
                <span className="streak-hero-label">
                  {run?.status === "active" && <i className="lamp sig" aria-hidden="true" />}
                  {run?.status === "active"
                    ? `${t(spec.labelKey)} ${run.phase === "draft" ? t("파티 드래프트") : run.phase === "setup" ? t("엔트리 세팅") : trainerLabel(currentOpponent(run), lang)}`
                    : t("내 토너먼트 우승")}
                </span>
              </span>
              <span className="streak-hero-board">
                {run?.status === "active" ? (
                  roundNum ? (
                    <>
                      <Fig value={roundNum} h={84} label={t(spec.labelKey)} />
                      <span className="t20">{t("강||Round")}</span>
                    </>
                  ) : (
                    <>
                      <b className="t32">{t("결승")}</b>
                      <span className="t15 dim">{t("66 내셔널 덱스")}</span>
                    </>
                  )
                ) : (
                  <>
                    <Fig value={String(heroTitles)} h={120} label={t("{0}회 우승", [heroTitles])} />
                    <span className="t20">{t("우승")}</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <section aria-labelledby="wt-rules-head">
            <SectionHead id="wt-rules-head" title={t("대회 규칙")} />
            <div className="stack">
              <Row title={t("30인의 역대 강자")} line={t("관장, 사천왕, 챔피언이 64강부터 결승까지 등판합니다.")} />
              <Row title={t("4대 기믹 동시 활성화")} line={t("매 경기 메가진화, Z기술, 다이맥스, 테라스탈을 1회씩 씁니다.")} />
              <Row title={t("8강 결선 전력 보강")} line={t("16강 예선 돌파 시 새 포켓몬을 영입할 기회가 열립니다.")} />
            </div>
          </section>

          <section aria-labelledby="wt-board-head">
            <SectionHead
              id="wt-board-head"
              title={t("월드 토너먼트 순위")}
              link={boardMode === "titles" ? t("최단 턴 보기") : t("우승 횟수 보기")}
              onLink={() => setBoardMode(m => (m === "titles" ? "turns" : "titles"))}
            />
            {!ranked.length
              ? <Row title={t("아직 우승 기록이 없습니다.")} />
              : <StandTable rows={ranked} placed unit={boardMode === "turns" ? t("턴") : t("우승")} />}
          </section>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 월드 토너먼트 풀 게임 씬 루프 컨트롤러
// =========================================================================
export function WorldTournamentRoom({ res, say, go, onLeave, ArenaComponent }) {
  const lang = useLang();
  const [run, setRun] = useState(() => {
    const kept = readTournamentRun();
    if (kept?.phase === "battle" || kept?.phase === "vs") {
      const fixed = { ...kept, phase: kept.playerTeam?.length ? "bracket" : "draft", currentSet: null };
      saveTournamentRun(fixed);
      return fixed;
    }
    return kept;
  });
  const [battleState, setBattleState] = useState(null);
  const [setupFrom, setSetupFrom] = useState("draft");
  const [error, setError] = useState("");
  const workerRef = useRef(null);
  const callsRef = useRef(new Map());
  const seqRef = useRef(0);

  const destroyWorker = () => {
    const w = workerRef.current;
    if (w) {
      try { w.postMessage({ id: ++seqRef.current, type: "destroy" }); } catch { /* ignore */ }
      w.terminate();
      workerRef.current = null;
    }
    callsRef.current.clear();
  };

  useEffect(() => () => destroyWorker(), []);
  useLayoutEffect(() => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, [run?.phase, run?.roundIndex]);

  const api = useMemo(() => ({
    choose: (_, choice) => workerRef.current.ask("choose", { choice }),
    forfeit: () => workerRef.current.ask("forfeit"),
  }), []);

  if (!run) {
    return <ErrorNote action={t("배틀 화면으로")} onRetry={onLeave}>{t("진행 중인 월드 토너먼트가 없습니다.")}</ErrorNote>;
  }

  const updateRun = next => {
    saveTournamentRun(next);
    setRun(next);
  };

  const spec = currentRoundSpec(run);
  const foe = currentOpponent(run);
  const foeName = trainerLabel(foe, lang);
  const foeSub = trainerTitle(foe, lang);

  // 세트 시작: 워커 생성 및 배틀 개시
  const beginSet = ({ leadIndex = 0 } = {}) => {
    setError("");
    try {
      const nextRun = startTournamentSet(run, { playerTeam: run.playerTeam, leadIndex });
      updateRun(nextRun);
      destroyWorker();
      const w = wtWorker();
      workerRef.current = w;
      w.onmessage = ({ data }) => {
        if (data.push) {
          setBattleState({ row: data.row, view: data.view, gimmicks: data.gimmicks });
          return;
        }
        const call = callsRef.current.get(data.id);
        callsRef.current.delete(data.id);
        if (!call) return;
        if (data.ok) {
          setBattleState({ row: data.row, view: data.view, gimmicks: data.gimmicks });
          call.resolve(data.view);
        } else {
          call.reject(new Error(data.error));
        }
      };
      w.onerror = e => {
        console.error("wt-worker", e);
        setError(t("배틀 워커를 불러오지 못했습니다."));
        updateRun({ ...run, phase: "bracket", currentSet: null });
      };
      const ask = (type, args = {}) => new Promise((resolve, reject) => {
        const id = ++seqRef.current;
        callsRef.current.set(id, { resolve, reject });
        w.postMessage({ id, type, ...args });
      });
      w.ask = ask;
      ask("wtStart", {
        p1Name: nextRun.playerName,
        p2Name: foeName,
        p1Team: nextRun.currentSet.p1Team,
        p2Team: nextRun.currentSet.p2Team,
        allowedGimmicks: { p1: nextRun.currentSet.p1Allowed, p2: nextRun.currentSet.p2Allowed },
        roundIndex: nextRun.roundIndex || 0,
        trainerMeta: { id: foe.id, signatureGimmick: foe.signatureGimmick, ace: foe.ace },
      }).catch(e => {
        setError(e.message || t("배틀을 시작하지 못했습니다."));
        updateRun({ ...run, phase: "bracket", currentSet: null });
      });
    } catch (e) {
      setError(e.message || t("배틀을 시작하지 못했습니다."));
    }
  };

  const completeCurrentSet = () => {
    const row = battleState?.row;
    const view = battleState?.view;
    destroyWorker();
    const updated = finishTournamentSet(run, {
      winner: row?.winner || "p2",
      turns: row?.turn || 0,
      p1Log: view?.log || "",
    });
    if (updated.status === "won") submitTournamentChampion(updated);
    setBattleState(null);
    updateRun(updated);
  };

  const leaveWithConfirm = async () => {
    if (run.phase === "battle" && battleState?.row?.status === "active") {
      const ok = await siteConfirm({
        title: t("배틀에서 나갈까요?"),
        body: t("현재 진행 중인 경기가 중단됩니다. 토너먼트 진행 상태는 유지됩니다."),
        confirmLabel: t("나가기"),
      });
      if (!ok) return;
      destroyWorker();
      setBattleState(null);
      updateRun({ ...run, phase: "bracket", currentSet: null });
      return;
    }
    destroyWorker();
    onLeave();
  };

  const abortTournament = async () => {
    const ok = await siteConfirm({
      title: t("토너먼트를 중단할까요?"),
      body: t("현재 진행 중인 월드 토너먼트 도전이 종료됩니다."),
      confirmLabel: t("중단"),
      danger: true,
    });
    if (!ok) return;
    destroyWorker();
    saveTournamentRun(null);
    onLeave();
  };

  const restartNew = async () => {
    destroyWorker();
    const cleanName = readSavedWtName().trim().slice(0, 16) || t("나");
    try {
      const { draft } = await callWtWorker("wtDraft");
      updateRun(createTournamentRun({ playerName: cleanName, draft }));
    } catch {
      updateRun(createTournamentRun({ playerName: cleanName }));
    }
  };

  // 1) National Dex 포켓몬 드래프트
  if (run.phase === "draft") {
    return (
      <TournamentDraft
        res={res}
        run={run}
        onPick={(slotIdx, species) => updateRun(pickDraftSlot(run, slotIdx, species))}
        onConfirm={async () => {
          setSetupFrom("draft");
          try {
            const { team } = await callWtWorker("wtBuildDefaults", { speciesList: run.draftPicks });
            updateRun(confirmTournamentDraft(run, team));
          } catch {
            updateRun(confirmTournamentDraft(run));
          }
        }}
        onBack={onLeave}
        onAbort={abortTournament}
      />
    );
  }

  // 2) 챔피언십 엔트리 커스텀 세팅
  if (run.phase === "setup") {
    return (
      <TournamentSetup
        res={res}
        run={run}
        backLabel={setupFrom === "bracket" ? t("대진표") : t("로비")}
        onConfirm={team => updateRun(confirmTournamentSetup(run, team))}
        onBack={setupFrom === "bracket" ? () => updateRun({ ...run, phase: "bracket" }) : onLeave}
        onAbort={abortTournament}
      />
    );
  }

  // 3) VS 페이스오프 컷인
  if (run.phase === "vs") {
    return (
      <VsFaceoff
        res={res}
        run={run}
        spec={spec}
        foe={foe}
        foeName={foeName}
        foeSub={foeSub}
        onDone={() => beginSet()}
      />
    );
  }

  // 4) 배틀 진행 중 (ArenaComponent 직접 반환으로 100dvh 무스크롤 프레임 유지)
  if (run.phase === "battle" && !battleState) {
    return <div className="bt-page"><Loader /></div>;
  }
  if (run.phase === "battle" && battleState) {
    return (
      <ArenaComponent
        key={`wt-set-${run.roundIndex}-${run.setsPlayed}`}
        row={battleState.row}
        view={battleState.view}
        seat={{ side: "p1" }}
        res={res}
        onView={view => setBattleState(s => (s ? { ...s, view, gimmicks: view?.gimmicks || s.gimmicks } : s))}
        go={go}
        say={say}
        api={api}
        onLeave={leaveWithConfirm}
        tournament={{
          onContinue: completeCurrentSet,
          isFinal: spec.id === "final",
          roundId: spec.id,
          roundLabel: t(spec.labelKey),
          gimmicks: battleState.gimmicks,
          opponent: foe,
          opponentName: foeName,
          opponentTitle: foeSub,
        }}
      />
    );
  }

  // 5) 우승 대관식 또는 도전 종료
  if (run.phase === "result") {
    return (
      <ChampionCoronation
        res={res}
        run={run}
        lang={lang}
        onDone={() => { saveTournamentRun(null); onLeave(); }}
        onRestart={restartNew}
      />
    );
  }

  // 6) 예선 돌파 8강 결선 보강
  if (run.phase === "reinforce" && Array.isArray(run.reinforceChoices) && run.reinforceChoices.length) {
    return (
      <TournamentReinforce
        res={res}
        run={run}
        onApply={(chosen, replaceIdx) => updateRun(applyReinforcement(run, chosen, replaceIdx))}
        onSkip={() => updateRun(applyReinforcement(run))}
        onAbort={abortTournament}
      />
    );
  }

  // 6) 64강 토너먼트 브래킷
  return (
    <LiveBracket
      res={res}
      run={run}
      spec={spec}
      foe={foe}
      foeName={foeName}
      foeSub={foeSub}
      lang={lang}
      error={error}
      onEditSetup={() => { setSetupFrom("bracket"); updateRun(openTournamentSetup(run)); }}
      onStartBattle={() => updateRun(enterVsFaceoff(run))}
      onBack={onLeave}
      onAbort={abortTournament}
    />
  );
}

// =========================================================================
// 1. National Dex 포켓몬 드래프트 (도전의 탑 DraftBoard 양식·모션 계승)
// =========================================================================
const RISE = [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }];
const canAnim = el => Boolean(el) && typeof el.animate === "function";

function arriveGroup(groups, start = 0, cap = DUR.leave) {
  if (reduced()) return;
  const gs = groups.map(g => [].concat(g).filter(canAnim)).filter(g => g.length);
  gs.forEach((g, i) => g.forEach(el => el.animate(RISE, { duration: DUR.light, delay: start + Math.min(i * STAGGER.row, cap), easing: EASE_OUT, fill: "backwards" })));
}

function leaveGroup(els) {
  if (reduced()) return Promise.resolve([]);
  const anims = els.filter(canAnim).map(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.leave, easing: EASE_IN, fill: "forwards" }));
  const late = new Promise(resolve => setTimeout(resolve, DUR.leave + DUR.press));
  return Promise.race([Promise.all(anims.map(a => a.finished)), late]).then(() => anims, () => anims);
}

export function TournamentDraft({ res, run, onPick, onConfirm, onBack, onAbort }) {
  const draft = run.draft || [];
  const picks = run.draftPicks || [];
  const firstEmpty = draft.findIndex((_, k) => !picks[k]);
  const [step, setStep] = useState(() => (firstEmpty < 0 ? 0 : firstEmpty));
  const [gone, setGone] = useState(null);
  const [loading, setLoading] = useState(false);

  const stripRef = useRef(null);
  const cardsRef = useRef(null);
  const oldRef = useRef(null);
  const timerRef = useRef(null);
  const firstRef = useRef(true);
  const hadPicksRef = useRef(picks);

  const goStep = k => {
    clearTimeout(timerRef.current);
    if (k === step) return;
    setGone(step);
    setStep(k);
  };

  useLayoutEffect(() => {
    slideLine(stripRef.current);
    const three = [...(cardsRef.current?.children || [])];
    if (firstRef.current) {
      firstRef.current = false;
      arriveGroup(three);
    } else {
      arriveGroup(three, DUR.leave - STAGGER.row);
    }
  }, [step]);

  useLayoutEffect(() => {
    if (gone == null) return undefined;
    let live = true;
    leaveGroup([oldRef.current]).then(() => { if (live) setGone(null); });
    return () => { live = false; };
  }, [gone]);

  useEffect(() => {
    const row = stripRef.current;
    return () => { forgetLine(row); clearTimeout(timerRef.current); };
  }, []);

  useLayoutEffect(() => {
    const prev = hadPicksRef.current;
    hadPicksRef.current = picks;
    picks.forEach((sp, k) => {
      if (sp && sp !== prev[k]) place(stripRef.current?.children[k]?.querySelector("img"));
    });
  }, [picks]);

  const reached = firstEmpty < 0 ? draft.length - 1 : firstEmpty;
  const doneCount = picks.filter(Boolean).length;
  const allPicked = doneCount === draft.length && draft.length === 6;
  const slotMeta = DRAFT_SLOT_META[step] || DRAFT_SLOT_META[0];
  const abilityName = id => res.text.abilities?.[toID(id)]?.name || res.detail.abilities?.[toID(id)]?.name || id;

  const pendingAdvanceRef = useRef(null);

  const choose = (species, immediate = false) => {
    const targetStep = pendingAdvanceRef.current != null && immediate ? pendingAdvanceRef.current : step;
    const list = draft[targetStep] || [];
    const pickedSpecies = immediate && pendingAdvanceRef.current != null ? list[species]?.species : species;
    const finalSpecies = pickedSpecies || species;
    if (!finalSpecies) return;

    const already = picks[targetStep] === finalSpecies;
    onPick(targetStep, finalSpecies);
    clearTimeout(timerRef.current);
    pendingAdvanceRef.current = null;
    if (targetStep !== step) setStep(targetStep);
    if (already) return;
    const nextEmpty = draft.findIndex((_, k) => k !== targetStep && !picks[k]);
    if (nextEmpty >= 0) {
      if (immediate) {
        goStep(nextEmpty);
      } else {
        pendingAdvanceRef.current = nextEmpty;
        timerRef.current = setTimeout(() => {
          pendingAdvanceRef.current = null;
          goStep(nextEmpty);
        }, DUR.light);
      }
    }
  };

  useEffect(() => {
    const onKey = e => {
      if (e.target?.tagName === "INPUT" || e.target?.tagName === "TEXTAREA" || e.target?.tagName === "SELECT") return;
      const idx = e.key === "1" ? 0 : e.key === "2" ? 1 : e.key === "3" ? 2 : -1;
      if (idx < 0) return;
      const activeStep = pendingAdvanceRef.current != null ? pendingAdvanceRef.current : step;
      const cand = draft[activeStep]?.[idx];
      if (cand) choose(cand.species, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, picks, draft]);

  const pickedTypes = useMemo(() => {
    const counts = new Map();
    picks.forEach(sp => {
      if (!sp) return;
      const types = res.detail.pokedex?.[toID(sp)]?.types || [];
      types.forEach(tp => counts.set(tp, (counts.get(tp) || 0) + 1));
    });
    return [...counts.entries()];
  }, [picks, res]);

  const renderCards = (k, live) => {
    const list = draft[k] || [];
    const bestByKey = STAT_KEYS.reduce((acc, stat) => {
      acc[stat] = Math.max(...list.map(c => (c.baseStats || res.detail.pokedex?.[toID(c.species)]?.baseStats)?.[stat] || 0));
      return acc;
    }, {});
    return list.map(cand => {
      const selected = picks[k] === cand.species;
      const dimmed = Boolean(picks[k]) && !selected;
      const dexMon = res.detail.pokedex?.[toID(cand.species)];
      const types = cand.types || dexMon?.types || [];
      const baseStats = cand.baseStats || dexMon?.baseStats;
      const mainAbility = cand.ability || dexMon?.abilities?.[0] || "";
      return (
        <button
          key={cand.species}
          type="button"
          className={"wtp-pick" + (selected ? " on" : "") + (dimmed ? " off" : "")}
          onClick={live ? () => choose(cand.species) : undefined}
          aria-pressed={selected}
        >
          <div className="wtp-pick-head">
            <span className="stand wtp-pick-stand">
              <i className="floor" aria-hidden="true" />
              <Mon src={spriteUrl(cand.species)} onError={onSpriteError()} />
            </span>
            <div className="wtp-pick-id">
              <b className="t15">{nameOf(res, cand.species)}</b>
              <span className="tb-types">
                {types.map(tp => (
                  <span key={tp} className={`tb-type type-${toID(tp)}`} title={res.text.types?.[tp] || tp}>{res.text.types?.[tp] || tp}</span>
                ))}
              </span>
            </div>
            {cand.canMega && <img className="wtp-pick-mega" src={MEGA_EMBLEM} alt={t("메가진화")} draggable="false" />}
          </div>
          {mainAbility && (
            <div className="wtp-pick-ability t12">
              <span>{t("특성")}</span>
              <b>{abilityName(mainAbility)}</b>
            </div>
          )}
          <BaseStatBars baseStats={baseStats} bestByKey={bestByKey} />
        </button>
      );
    });
  };

  return (
    <div className="bt-page wtp-scene">
      <BackLink onClick={onBack}>{t("로비")}</BackLink>

      <div className="wtp-head">
        <div>
          <span className="wtp-head-meta t12">
            {slotMeta.gimmick && <GimmickEmblem kind={slotMeta.gimmick} size={16} />}
            <span>{t(slotMeta.labelKey)}</span>
          </span>
          <h1 className="page-title">{t("파티 드래프트")}</h1>
          {slotMeta.hintKey && <p className="t12 dim" style={{ margin: "var(--s1) 0 0" }}>{t(slotMeta.hintKey)}</p>}
        </div>
        <Counter label={t("선발 진행")} value={`${doneCount} / ${draft.length}`} h={52} />
      </div>

      <div ref={stripRef} className="stack streak-party" role="tablist" aria-label={t("드래프트 슬롯")}>
        {draft.map((_, idx) => {
          const pickedSpecies = picks[idx];
          const shut = !pickedSpecies && idx > reached;
          const pickedCand = draft[idx]?.find(c => c.species === pickedSpecies);
          return (
            <button
              key={idx}
              type="button"
              disabled={shut}
              className={"streak-slot" + (pickedSpecies ? " full" : "") + (idx === step ? " now" : "")}
              aria-current={idx === step ? "step" : undefined}
              data-current={idx === step ? "" : undefined}
              aria-label={t("{0}번째 자리", [idx + 1]) + (pickedSpecies ? `, ${nameOf(res, pickedSpecies)}` : "")}
              onClick={() => goStep(idx)}
            >
              {pickedSpecies
                ? <img src={spriteUrl(pickedSpecies)} alt="" draggable="false" onError={onSpriteError()} />
                : <span>{idx + 1}</span>}
              {pickedCand?.canMega && <img className="streak-mega-mark" src={MEGA_EMBLEM} alt="" draggable="false" />}
            </button>
          );
        })}
      </div>

      {pickedTypes.length > 0 && (
        <div className="wtp-draft-types" aria-label={t("선발된 타입 구성")}>
          <span className="t12 dim">{t("파티 타입")}</span>
          <span className="tb-types">
            {pickedTypes.map(([tp, n]) => (
              <span key={tp} className={`tb-type type-${toID(tp)}`}>
                {res.text.types?.[tp] || tp}{n > 1 ? ` ×${n}` : ""}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="wtp-draft-rows">
        <div key={step} ref={cardsRef} className="wtp-draft-row" role="radiogroup" aria-label={t("{0}번째 자리", [step + 1])}>
          {renderCards(step, true)}
        </div>
        {gone != null && gone !== step && (
          <div key={`gone-${gone}`} ref={oldRef} className="wtp-draft-row gone" aria-hidden="true" inert="">
            {renderCards(gone, false)}
          </div>
        )}
      </div>

      <Dock>
        <div className="bt-end-keys">
          <Button
            variant="main"
            loading={loading}
            disabled={!allPicked}
            onClick={async () => {
              setLoading(true);
              try { await onConfirm(); } finally { setLoading(false); }
            }}
          >
            {allPicked ? t("엔트리 세팅으로") : t("{0}마리 더 고르기", [draft.length - doneCount])}
          </Button>
        </div>
      </Dock>

      <div className="wtp-abort-row">
        <Button variant="link" onClick={onAbort}>{t("토너먼트 중단")}</Button>
      </div>
    </div>
  );
}

// =========================================================================
// 2. 월드 챔피언십 엔트리 커스텀 세팅 (팀 빌더 439 / 709 2컬럼 양식 이식)
// =========================================================================
const MOVE_CATEGORY_OPTIONS = () => [
  { value: "", label: t("모든 분류") },
  { value: "Physical", label: t("물리") },
  { value: "Special", label: t("특수") },
  { value: "Status", label: t("변화") },
];

export function TournamentSetup({ res, run, onConfirm, onBack, onAbort, backLabel }) {
  const [team, setTeam] = useState(() => (run.playerTeam || []).map(m => normalizeCustomMember(m)));
  const [slot, setSlot] = useState(0);
  const [catalogs, setCatalogs] = useState({});
  const [picker, setPicker] = useState(null); // "item" | 0..3 (move index)
  const [moveTypeFilter, setMoveTypeFilter] = useState("");
  const [moveCategoryFilter, setMoveCategoryFilter] = useState("");
  const [evNote, setEvNote] = useState("");
  const [err, setErr] = useState("");
  const [checking, setChecking] = useState(false);

  const cur = team[slot];
  const curCat = cur ? catalogs[cur.species] : null;
  const curDex = cur ? res.detail.pokedex?.[toID(cur.species)] : null;

  useEffect(() => {
    if (!cur || catalogs[cur.species]) return;
    callWtWorker("wtCatalog", { species: cur.species }).then(d => {
      if (d.catalog) setCatalogs(prev => ({ ...prev, [cur.species]: d.catalog }));
    }).catch(() => {});
  }, [cur?.species]);

  const patchMember = patch => {
    setErr("");
    setTeam(prev => prev.map((m, i) => (i === slot ? normalizeCustomMember({ ...m, ...patch }) : m)));
  };

  const setEv = (key, rawVal) => {
    const val = Math.max(0, Math.min(252, Math.floor(Number(rawVal) || 0)));
    const otherSum = STAT_KEYS.reduce((s, k) => (k === key ? s : s + (cur.evs?.[k] || 0)), 0);
    const capped = Math.min(val, Math.max(0, 508 - otherSum));
    if (val > capped && otherSum >= 508) {
      setEvNote(t("노력치 합계 508이 모두 배분되었습니다. 다른 능력치를 먼저 줄여 주세요."));
    } else {
      setEvNote("");
    }
    patchMember({ evs: { ...(cur.evs || {}), [key]: capped } });
  };

  const setMoveAt = (index, moveName) => {
    const nextMoves = [...(cur?.moves || ["", "", "", ""])];
    nextMoves[index] = moveName;
    patchMember({ moves: nextMoves });
  };

  const itemLabel = id => res.text.items?.[toID(id)]?.name || res.detail.items?.[toID(id)]?.name || id;
  const abilityLabel = id => {
    const ko = res.text.abilities?.[toID(id)]?.name;
    return ko ? bilingualName(ko, id) : id;
  };
  const moveLabel = id => res.text.moves?.[toID(id)]?.name || res.detail.moves?.[toID(id)]?.name || id;

  const evTotal = STAT_KEYS.reduce((s, k) => s + (cur?.evs?.[k] || 0), 0);
  const lv50Stats = cur ? statsAt50(res, cur.species, cur.evs, cur.nature, curCat?.baseStats) : null;
  const curAlignment = ALIGNMENTS.find(a => a.id === toID(cur?.nature)) || ALIGNMENTS[0];
  const curTypes = curCat?.types || curDex?.types || [];
  const curNum = curCat?.num ?? curDex?.num;
  const curAbilities = curCat?.abilities?.length ? curCat.abilities : (cur?.ability ? [cur.ability] : []);
  const curDisplayName = cur ? nameOf(res, cur.species) : "";

  const matchedPreset = useMemo(() => {
    if (!cur) return "";
    const found = EV_PRESETS.find(p =>
      toID(p.nature) === toID(cur.nature)
      && STAT_KEYS.every(k => Number(p.evs[k] || 0) === Number(cur.evs?.[k] || 0))
    );
    return found ? found.id : "";
  }, [cur]);

  const itemPickItems = useMemo(() => {
    const megaSet = new Set(curCat?.megaStones || []);
    const set = new Set([...megaSet, cur?.item, ...GENERAL_ITEMS].filter(Boolean));
    return [...set].map(id => {
      const ko = itemLabel(id);
      const group = megaSet.has(id)
        ? t("전용 메가스톤")
        : Z_CRYSTALS.has(id)
          ? t("Z크리스탈")
          : t("배틀 도구");
      return {
        value: id,
        label: ko,
        sub: ko !== id ? id : "",
        search: `${ko} ${id}`,
        group,
      };
    });
  }, [curCat, cur?.item, res]);

  const movePickItems = useMemo(() => {
    const list = curCat?.learnset || [];
    return list
      .filter(m => (!moveTypeFilter || toID(m.type) === moveTypeFilter) && (!moveCategoryFilter || m.category === moveCategoryFilter))
      .map(m => {
        const ko = moveLabel(m.name);
        const typeId = toID(m.type);
        const typeKo = TYPE_KO[m.type] || res.text.types?.[m.type] || m.type;
        const isStab = m.category !== "Status" && curTypes.includes(m.type);
        const chosenElsewhere = cur?.moves?.some((mv, idx) => idx !== picker && toID(mv) === m.id);
        return {
          value: m.name,
          label: ko,
          sub: ko !== m.name ? m.name : "",
          search: `${ko} ${m.name} ${typeKo}`,
          disabled: Boolean(chosenElsewhere),
          badges: <><span className={`tb-type type-${typeId}`}>{typeKo}</span>{isStab && <span className="tb-type">{t("자속")}</span>}</>,
          trailing: m.basePower > 0 ? `${t("위력")} ${m.basePower}` : t("변화"),
        };
      });
  }, [curCat, cur?.moves, picker, moveTypeFilter, moveCategoryFilter, res]);

  const validateAndConfirm = async () => {
    setErr("");
    setChecking(true);
    try {
      const { problems } = await callWtWorker("wtValidate", { team });
      if (problems && problems.length) {
        setErr(problems[0]);
        return;
      }
      onConfirm(team);
    } catch (e) {
      setErr(e.message || t("파티 검증에 실패했습니다."));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="bt-page wtp-scene">
      <BackLink onClick={onBack}>{backLabel || t("로비")}</BackLink>

      <div className="wtp-head">
        <div>
          <span className="t12 dim">{t("월드 토너먼트")}</span>
          <h1 className="page-title">{t("엔트리 세팅")}</h1>
        </div>
      </div>

      <div className="wtp-setup-layout">
        <div className="wtp-setup-slots">
          <div className="tb-team">
            <div className="tb-team-head">
              <h2 className="t20">{t("내 파티")}</h2>
              <span className="t12 dim tb-team-count">{`${team.length} / 6`}</span>
            </div>
            <div className="tb-team-slots" role="tablist" aria-label={t("파티 슬롯")}>
              {team.map((m, idx) => {
                const isZ = Z_CRYSTALS.has(m.item);
                const isMega = isMegaStoneItem(m.item);
                const needMoves = (m.moves || []).filter(Boolean).length < 4;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === slot}
                    aria-label={nameOf(res, m.species)}
                    className={"stand tb-mon " + (idx === slot ? "inv active" : "pn")}
                    onClick={() => setSlot(idx)}
                  >
                    <i className="floor" aria-hidden="true" />
                    <Mon src={spriteUrl(m.species)} onError={onSpriteError()} />
                    {isMega && <img className="wtp-slot-gimmick" src="/brand/mega-evolution.png" alt={t("메가진화")} draggable="false" />}
                    {!isMega && isZ && <img className="wtp-slot-gimmick" src="/brand/z-move.png" alt={t("Z기술")} draggable="false" />}
                    {needMoves && <span className="wtp-slot-warn"><Bang label={t("기술 미완성")} /></span>}
                  </button>
                );
              })}
            </div>
            {(() => {
              const megaMon = team.find(m => isMegaStoneItem(m.item));
              const zMon = team.find(m => Z_CRYSTALS.has(m.item));
              const zType = zMon ? Z_CRYSTAL_TYPES[zMon.item] : "";
              const zMatch = zMon && zType ? (zMon.moves || []).some(mv => {
                const md = res.detail.moves?.[toID(mv)];
                return !md || md.type === zType;
              }) : true;
              return (
                <div className="wtp-gimmick-ready" aria-label={t("4대 기믹 준비 상태")}>
                  <span className={"wtp-gr-cell" + (megaMon ? " on" : "")}>
                    <GimmickEmblem kind="mega" size={16} />
                    <span>{megaMon ? nameOf(res, megaMon.species) : t("미장착")}</span>
                  </span>
                  <span className={"wtp-gr-cell" + (zMon && zMatch ? " on" : !zMatch ? " warn" : "")}>
                    <GimmickEmblem kind="zmove" size={16} />
                    <span>{!zMon ? t("미장착") : !zMatch ? t("기술 불일치") : nameOf(res, zMon.species)}</span>
                  </span>
                  <span className="wtp-gr-cell on">
                    <GimmickEmblem kind="dynamax" size={16} />
                    <span>{t("전원 가능")}</span>
                  </span>
                  <span className="wtp-gr-cell on">
                    <GimmickEmblem kind="terastallize" size={16} />
                    <span>{t("전원 가능")}</span>
                  </span>
                </div>
              );
            })()}
          </div>
        </div>

        {cur && (
          <div className="tb-editor wtp-setup-editor">
            <div className="tb-editor-head">
              <h2 className="t20">{curDisplayName}</h2>
              {((lang() === "ko" && curDisplayName !== cur.species) || curNum != null) && (
                <span className="t12 reg dim">
                  {[
                    lang() === "ko" && curDisplayName !== cur.species && cur.species,
                    curNum != null && t("전국도감 #{0}", [String(curNum).padStart(4, "0")]),
                  ].filter(Boolean).join(sep())}
                </span>
              )}
              <TypeBadges types={curTypes} />
            </div>

            <div className="cells tb-spec">
              <Cell label={t("특성")}>
                <Dropdown
                  className="tb-dd"
                  value={cur.ability || ""}
                  onChange={v => patchMember({ ability: v })}
                  ariaLabel={t("특성")}
                  options={curAbilities.map(ab => ({ value: ab, label: abilityLabel(ab) }))}
                />
              </Cell>
              <Cell label={t("도구")}>
                <PickField
                  label={t("도구")}
                  value={cur.item ? itemLabel(cur.item) : ""}
                  placeholder={t("도구 없음")}
                  onOpen={() => setPicker("item")}
                  onClear={() => patchMember({ item: "" })}
                />
              </Cell>
              <Cell label={t("성격")}>
                <Dropdown
                  className="tb-dd"
                  value={curAlignment.id}
                  onChange={id => {
                    const found = ALIGNMENTS.find(a => a.id === id);
                    if (found) patchMember({ nature: found.name });
                  }}
                  ariaLabel={t("성격")}
                  options={ALIGNMENTS.map(a => ({ value: a.id, label: alignmentDisplay(a) }))}
                />
              </Cell>
              <Cell label={t("테라타입")}>
                <Dropdown
                  className="tb-dd"
                  value={cur.teraType || "Normal"}
                  onChange={v => patchMember({ teraType: v })}
                  ariaLabel={t("테라타입")}
                  options={TERA_TYPES.map(tp => ({ value: tp, label: res.text.types?.[tp] || tp }))}
                />
              </Cell>
            </div>

            <div className="tb-editor-section">
              <div className="tb-subhead tb-stat-head">
                <span className="t12 dim">{t("노력치")}</span>
                <b className={"t12" + (evTotal > 508 ? " over" : "")}>{evTotal} / 508</b>
                <span className="t12 dim tb-final-head">{t("최종")}</span>
              </div>
              <div className="wtp-setup-presets">
                <Chips
                  label={t("노력치 프리셋")}
                  value={matchedPreset}
                  onChange={id => {
                    const preset = EV_PRESETS.find(p => p.id === id);
                    if (preset) { setEvNote(""); patchMember({ nature: preset.nature, evs: { ...preset.evs } }); }
                  }}
                  options={EV_PRESETS.map(p => [p.id, t(p.labelKey)])}
                />
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => { setEvNote(""); patchMember({ evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } }); }}
                >
                  {t("초기화")}
                </Button>
              </div>
              {evNote && <p className="t12 dim" role="status" style={{ margin: "0 0 var(--s2)" }}>{evNote}</p>}
              <div className="tb-stats">
                {STAT_KEYS.map(key => {
                  const ev = Number(cur.evs?.[key] || 0);
                  const final = lv50Stats?.[key] ?? "-";
                  return (
                    <div className="tb-stat-row wtp-stat-row" key={key}>
                      <span className="t12 tb-stat-key">
                        <span aria-hidden="true">
                          {STAT_LETTERS[key]}
                          {curAlignment.plus === key ? "↑" : curAlignment.minus === key ? "↓" : ""}
                        </span>
                        <span className="sr-only">{STAT_LABELS[key]}</span>
                      </span>
                      <Bar thick value={ev / 252}>
                        <input
                          type="range"
                          min="0"
                          max="252"
                          step="4"
                          value={ev}
                          aria-label={t("{0} 노력치", [STAT_LABELS[key]])}
                          onChange={e => setEv(key, e.target.value)}
                        />
                      </Bar>
                      <button
                        type="button"
                        className={"wtp-ev-quick t12" + (ev >= 252 ? " on" : "")}
                        onClick={() => setEv(key, ev >= 252 ? 0 : 252)}
                        aria-label={t("{0} 노력치 최대 또는 0", [STAT_LABELS[key]])}
                      >
                        {ev >= 252 ? "0" : "252"}
                      </button>
                      <input
                        className="tb-stat-number"
                        type="number"
                        min="0"
                        max="252"
                        step="4"
                        inputMode="numeric"
                        value={ev}
                        onChange={e => setEv(key, e.target.value)}
                        aria-label={t("{0} 노력치 숫자", [STAT_LABELS[key]])}
                      />
                      <span className="t12 reg dim tb-final-stat"><b>{final}</b></span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="tb-editor-section">
              <div className="tb-subhead">
                <span className="t12 dim">{t("기술")}</span>
                <b className="t12">{(cur.moves || []).filter(Boolean).length} / 4</b>
              </div>
              <div className="cells">
                <Cell label={t("타입")}>
                  <Dropdown
                    className="tb-dd"
                    value={moveTypeFilter}
                    onChange={setMoveTypeFilter}
                    ariaLabel={t("기술 타입 필터")}
                    options={[{ value: "", label: t("모든 타입") }, ...TYPE_OPTIONS.map(tp => ({ value: tp.id, label: typeName(tp) }))]}
                  />
                </Cell>
                <Cell label={t("분류")}>
                  <Dropdown
                    className="tb-dd"
                    value={moveCategoryFilter}
                    onChange={setMoveCategoryFilter}
                    ariaLabel={t("기술 분류 필터")}
                    options={MOVE_CATEGORY_OPTIONS()}
                  />
                </Cell>
                {[0, 1, 2, 3].map(index => {
                  const selectedMove = cur.moves?.[index] || "";
                  const moveId = toID(selectedMove);
                  const champMove = res.detail?.moves?.[moveId];
                  const catMove = curCat?.learnset?.find(m => m.id === moveId);
                  const move = champMove || catMove;
                  const metaText = selectedMove
                    ? (champMove
                      ? moveMetadata(res.detail, moveId)
                      : catMove
                        ? [
                          TYPE_KO[catMove.type] || catMove.type,
                          catMove.category === "Physical" ? t("물리") : catMove.category === "Special" ? t("특수") : t("변화"),
                          `${t("위력")} ${catMove.basePower || "-"}`,
                          `${t("명중")} ${catMove.accuracy || "-"}`,
                          `PP ${catMove.pp || "-"}`,
                        ].join(", ")
                        : "")
                    : "";
                  return (
                    <Cell label={t("기술 {0}", [index + 1])} className="tb-move-cell" key={`${slot}-move-${index}`}>
                      <PickField
                        label={t("기술 {0}", [index + 1])}
                        value={selectedMove ? moveLabel(selectedMove) : ""}
                        placeholder={t("기술 선택")}
                        typeId={toID(move?.type)}
                        typeLabel={move ? TYPE_KO[move.type] || move.type : ""}
                        onOpen={() => setPicker(index)}
                        onClear={() => setMoveAt(index, "")}
                      />
                      <span className="t12 reg dim tb-move-meta">{metaText}</span>
                    </Cell>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="wtp-setup-actions">
          <Dock toast={err ? <Toast error>{err}</Toast> : null}>
            <div className="bt-end-keys">
              <Button variant="main" loading={checking} onClick={validateAndConfirm}>{t("출전 확정")}</Button>
            </div>
          </Dock>

          <div className="wtp-abort-row">
            <Button variant="link" onClick={onAbort}>{t("토너먼트 중단")}</Button>
          </div>
        </div>
      </div>

      {cur && picker === "item" && (
        <PickerSheet
          title={t("도구")}
          placeholder={t("도구 이름 검색 (한글, 영문)")}
          items={itemPickItems}
          selected={cur.item || ""}
          onPick={id => patchMember({ item: id })}
          onClose={() => setPicker(null)}
        />
      )}
      {cur && typeof picker === "number" && (
        <PickerSheet
          title={t("기술 {0}", [picker + 1])}
          placeholder={t("기술 이름 검색 (한글, 영문)")}
          items={movePickItems}
          selected={cur.moves?.[picker] || ""}
          onPick={name => setMoveAt(picker, name)}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

// =========================================================================
// 3. 64강 토너먼트 브래킷 (공식 대진표 brackets.css Draw Sheet 이식)
// =========================================================================
const WT_BK_D = 40;
const WT_BK_GAP = 32;
const WT_BK_ROW_H = 32;
const WT_BK_INSET = 12;

function wtLayoutCols(cols) {
  const out = [];
  cols.forEach((ms, c) => {
    let floor = WT_BK_ROW_H;
    out[c] = ms.map((m, j) => {
      if (c === 0) {
        const ya = floor;
        const yb = ya + WT_BK_D;
        const ym = Math.round((ya + yb) / 2);
        floor = yb + WT_BK_GAP;
        return { m, ya, yb, ym };
      }
      const prevA = out[c - 1][j * 2];
      const prevB = out[c - 1][j * 2 + 1];
      const ya = prevA ? prevA.ym : floor;
      const yb = prevB ? prevB.ym : ya + WT_BK_D;
      const ym = Math.round((ya + yb) / 2);
      return { m, ya, yb, ym };
    });
  });
  const totalH = Math.max(WT_BK_ROW_H, ...out.flat().map(s => s.yb)) + WT_BK_GAP / 2;
  return { slots: out, totalH };
}

function wtSlotMatch(slot, winner) {
  if (!slot || !winner) return false;
  if (slot.kind === "player" && winner.kind === "player") return true;
  return slot.kind !== "player" && winner.kind !== "player" && slot.id === winner.id;
}

function wtSheetRects(geo, layout) {
  const rects = [];
  const H = (x0, x1, y, lit) => rects.push(lit ? { x: x0, y: y - 1, w: x1 - x0, h: 2, lit: 1 } : { x: x0, y, w: x1 - x0, h: 1, lit: 0 });
  const V = (x, y0, y1, lit) => rects.push(lit ? { x: x - 2, y: y0 - 1, w: 2, h: y1 - y0 + 2, lit: 1 } : { x: x - 1, y: y0, w: 1, h: y1 - y0 + 1, lit: 0 });
  layout.slots.forEach((col, c) => {
    const g = geo[c];
    if (!g) return;
    const xr = g.x + g.w;
    const x0 = c ? g.x : g.x;
    col.forEach(({ ya, yb, ym, m }) => {
      const wa = wtSlotMatch(m.a, m.winner);
      const wb = wtSlotMatch(m.b, m.winner);
      H(x0, xr, g.y + ya, wa);
      H(x0, xr, g.y + yb, wb);
      V(xr, g.y + ya, g.y + ym, wa);
      V(xr, g.y + ym, g.y + yb, wb);
    });
  });
  rects.sort((a, b) => a.lit - b.lit);
  return rects;
}

function TournamentDrawSheet({ cols, activeCol, run, lang }) {
  const treeRef = useRef(null);
  const [geo, setGeo] = useState(null);
  const layout = useMemo(() => wtLayoutCols(cols.map(c => c.ms)), [cols]);

  useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!tree) return undefined;
    const measure = () => {
      const next = [...tree.querySelectorAll(":scope > .bk-col2")].map(col => {
        const body = col.querySelector(":scope > .bk-col-body");
        return col.offsetParent && body ? { x: col.offsetLeft, w: col.offsetWidth, y: col.offsetTop + body.offsetTop } : null;
      });
      const maxX = Math.max(...next.filter(Boolean).map(c => c.x + c.w), 0);
      next.size = { w: maxX || tree.scrollWidth, h: tree.scrollHeight };
      setGeo(prev => (JSON.stringify(prev) === JSON.stringify(next) && prev?.size?.w === next.size.w && prev?.size?.h === next.size.h ? prev : next));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(tree);
    return () => ro?.disconnect();
  }, [cols.length]);

  const rects = useMemo(() => (geo ? wtSheetRects(geo, layout) : []), [geo, layout]);

  const renderSlot = (slot, winner) => {
    if (!slot) {
      return (
        <div className="mb-row wait">
          <span className="mb-name">{t("대기 중")}</span>
        </div>
      );
    }
    const isPlayer = slot.kind === "player";
    const tr = isPlayer ? null : trainerById(slot.id);
    const won = wtSlotMatch(slot, winner);
    const lost = Boolean(winner) && !won;
    return (
      <div className={"mb-row" + (won ? " inv" : "") + (lost ? " lost" : "")}>
        <img
          className="wtp-slot-ace"
          src={spriteUrl(isPlayer ? (run.playerTeam?.[0]?.species || "Pikachu") : tr.ace)}
          alt=""
          onError={onSpriteError()}
        />
        <span className="mb-name">{isPlayer ? run.playerName : trainerLabel(tr, lang)}</span>
        {isPlayer && run.playerName !== t("나") && <span className="tb-type mb-me">{t("나")}</span>}
      </div>
    );
  };

  return (
    <div className="bk-scroll">
      <div className="bk-tree" ref={treeRef} style={{ "--n": cols.length }}>
        {cols.map((col, c) => (
          <div className="bk-col2" key={col.label}>
            <div className={"bk-col-h t12" + (c === activeCol ? " gf" : " dim")}>{col.label}</div>
            <div className="bk-col-body" style={{ height: layout.totalH }}>
              {col.ms.map((m, j) => {
                const { ya, yb } = layout.slots[c][j];
                const isMine = c === activeCol && j === 0;
                return (
                  <div
                    key={j}
                    className="bk-mpos"
                    style={{ top: `${ya - WT_BK_ROW_H}px`, "--d": `${yb - ya}px` }}
                  >
                    <div className="mb">
                      {isMine && <i className="lamp sig mb-lamp" aria-hidden="true" />}
                      {renderSlot(m.a, m.winner)}
                      {renderSlot(m.b, m.winner)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {geo && (
          <svg className="bk-wires" width={geo.size.w} height={geo.size.h} shapeRendering="crispEdges" aria-hidden="true">
            {rects.map((r, i) => (
              <rect key={i} className={r.lit ? "lit" : "dim"} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

export function LiveBracket({ res, run, spec, foe, foeName, foeSub, lang, error, onEditSetup, onStartBattle, onBack, onAbort }) {
  const matches = run.bracket?.matches;
  const gimmickLabels = GIMMICK_LABEL();
  const roundIdx = run.roundIndex || 0;
  const inFinals = roundIdx >= 3;
  const [viewBlock, setViewBlock] = useState(() => (inFinals ? "finals" : "early"));
  useEffect(() => {
    setViewBlock(inFinals ? "finals" : "early");
  }, [inFinals]);
  const showFinals = inFinals ? viewBlock === "finals" : false;
  const stageMatches = showFinals ? (matches?.finals || matches) : (matches?.early || matches);

  const cols = useMemo(() => {
    if (!stageMatches) return [];
    if (!showFinals) {
      return [
        { label: t("64강"), ms: stageMatches.r64 || [] },
        { label: t("32강"), ms: stageMatches.r32 || [] },
        { label: t("16강"), ms: stageMatches.r16 ? [stageMatches.r16] : [] },
      ];
    }
    return [
      { label: t("8강"), ms: stageMatches.qf || [] },
      { label: t("4강"), ms: stageMatches.sf || [] },
      { label: t("결승"), ms: stageMatches.final ? [stageMatches.final] : [] },
    ];
  }, [stageMatches, showFinals]);

  const activeCol = showFinals === inFinals ? (inFinals ? roundIdx - 3 : roundIdx) : -1;

  return (
    <div className="bt-page wtp-scene">
      <BackLink onClick={onBack}>{t("로비")}</BackLink>

      <div className="wtp-head">
        <div>
          <span className="t12 dim">{inFinals ? t("64강 결선 토너먼트") : t("64강 예선 블록")}</span>
          <h1 className="page-title">{t(spec.labelKey)}</h1>
        </div>
        <span className="wt-stage-emblems" aria-label={t("4대 기믹 활성화")}>
          <GimmickEmblem kind="mega" size={18} />
          <GimmickEmblem kind="zmove" size={18} />
          <GimmickEmblem kind="dynamax" size={18} />
          <GimmickEmblem kind="terastallize" size={18} />
        </span>
      </div>

      <TournamentTrack roundIndex={roundIdx} active />

      {roundIdx === 3 && run.lastSetResult?.roundCleared === "r16" && (
        <p className="wtp-note t15">{t("예선 블록을 돌파해 8강 결선 토너먼트에 진출했습니다.")}</p>
      )}
      {(run.lastSetResult?.roundCleared === "r64" || run.lastSetResult?.roundCleared === "r32") && (
        <p className="wtp-note t15">
          {t("{0} 돌파, 다음 상대 {1}의 주력 기믹은 {2}입니다.", [
            t(TOURNAMENT_ROUNDS.find(r => r.id === run.lastSetResult.roundCleared)?.labelKey || ""),
            foeName,
            gimmickLabels[foe.signatureGimmick || "mega"],
          ])}
        </p>
      )}
      {run.lastSetResult?.winner === "tie" && (
        <p className="wtp-note t15">{t("직전 경기가 무승부로 끝나 같은 라운드를 다시 진행합니다.")}</p>
      )}

      {inFinals && (
        <Chips
          label={t("대진표 블록")}
          value={viewBlock}
          onChange={setViewBlock}
          options={[["early", t("64강 예선")], ["finals", t("8강 결선")]]}
        />
      )}

      <div className="wtp-bracket-grid">
        <div className="wtp-bracket-main">
          {cols.length > 0 && <TournamentDrawSheet cols={cols} activeCol={activeCol} run={run} lang={lang} />}
        </div>

        <div className="wtp-foe-preview">
          <div className="wtp-foe-hero">
            <span className="stand wtp-foe-stand">
              <i className="floor" aria-hidden="true" />
              <Mon src={spriteUrl(foe.ace)} onError={onSpriteError()} />
            </span>
            <div className="wtp-foe-meta">
              <span className="t12 dim">{t(spec.labelKey)} {t("상대")}</span>
              <h2 className="t32">{foeName}</h2>
              <div className="t12 dim">{foeSub}</div>
              <div className="wtp-sig-line">
                <GimmickEmblem kind={foe.signatureGimmick || "mega"} size={16} />
                <span>{gimmickLabels[foe.signatureGimmick || "mega"]}</span>
              </div>
              {trainerLine(foe, "intro", lang) && (
                <p className="t12 dim" style={{ margin: "var(--s1) 0 0" }}>
                  "{trainerLine(foe, "intro", lang)}"
                </p>
              )}
            </div>
          </div>

          <div className="wtp-party-head">
            <span className="t12 dim">{t("내 출전 파티")}</span>
            <Button variant="link" size="sm" onClick={onEditSetup}>{t("세팅 수정")}</Button>
          </div>
          <button type="button" className="wtp-party-bar" onClick={onEditSetup} aria-label={t("내 출전 파티 수정")}>
            {(run.playerTeam || []).map((m, i) => {
              const isZ = Z_CRYSTALS.has(m.item);
              const isMega = isMegaStoneItem(m.item);
              return (
                <span key={i} className="stand wtp-party-mon">
                  <i className="floor" aria-hidden="true" />
                  <Mon src={spriteUrl(m.species)} onError={onSpriteError()} />
                  {isMega && <img className="wtp-slot-gimmick" src="/brand/mega-evolution.png" alt="" draggable="false" />}
                  {!isMega && isZ && <img className="wtp-slot-gimmick" src="/brand/z-move.png" alt="" draggable="false" />}
                </span>
              );
            })}
          </button>

          <Dock toast={error ? <Toast error>{error}</Toast> : null}>
            <div className="bt-end-keys">
              <Button variant="main" onClick={onStartBattle}>{t("배틀 시작")}</Button>
              <Button variant="second" onClick={onEditSetup}>{t("엔트리 세팅")}</Button>
            </div>
          </Dock>

          <div className="wtp-abort-row">
            <Button variant="link" onClick={onAbort}>{t("토너먼트 중단")}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. VS 페이스오프 컷인 (WebGL2 경기장 + 무스크롤 대칭 대진 프레임)
// =========================================================================
export function VsFaceoff({ res, run, spec, foe, foeName, foeSub, onDone }) {
  const doneRef = useRef(false);
  const gimmickLabels = GIMMICK_LABEL();
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  useEffect(() => {
    const timer = setTimeout(finish, 2400);
    return () => clearTimeout(timer);
  }, []);

  const ourLead = run.playerTeam?.[0]?.species || "Metagross";
  const sigKind = foe.signatureGimmick || "mega";

  return (
    <div
      className="bt-page wtp-vs-screen"
      role="button"
      tabIndex={0}
      onClick={finish}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") finish(); }}
    >
      <header className="wtp-vs-top">
        <div>
          <span className="t12 dim">{t("월드 토너먼트")}</span>
          <h1 className="page-title">{t(spec.labelKey)}</h1>
        </div>
        <div className="wt-stage-emblems" aria-label={t("4대 기믹 활성화")}>
          <GimmickEmblem kind="mega" size={20} />
          <GimmickEmblem kind="zmove" size={20} />
          <GimmickEmblem kind="dynamax" size={20} />
          <GimmickEmblem kind="terastallize" size={20} />
        </div>
      </header>

      <div className="wtp-vs-court">
        <LobbyStage
          leads={[ourLead]}
          foeLead={foe.ace}
          doubles={false}
          res={res}
          label={t("대진 경기장")}
        />
      </div>

      <div className="wtp-vs-strip">
        <div className="wtp-vs-side own">
          <span className="t12 dim">{t("도전자")}</span>
          <b className="t32">{run.playerName}</b>
          <div className="wtp-vs-mons">
            {(run.playerTeam || []).map((m, i) => (
              <span key={i} className="stand wtp-vs-mon">
                <i className="floor" aria-hidden="true" />
                <Mon src={spriteUrl(m.species)} onError={onSpriteError()} />
              </span>
            ))}
          </div>
        </div>
        <span className="wtp-vs-logo" aria-hidden="true">VS</span>
        <div className="wtp-vs-side foe">
          <span className="t12 dim">{foeSub}</span>
          <b className="t32">{foeName}</b>
          <div className="wtp-vs-mons" aria-hidden="true">
            <span className="stand wtp-vs-mon">
              <i className="floor" aria-hidden="true" />
              <Mon src={spriteUrl(foe.ace)} onError={onSpriteError()} />
            </span>
            {[0, 1, 2, 3, 4].map(i => (
              <span key={i} className="stand wtp-vs-mon">
                <i className="floor" aria-hidden="true" />
                <span className="wtp-vs-foe-q">?</span>
              </span>
            ))}
          </div>
          <div className="wtp-vs-sig">
            <GimmickEmblem kind={sigKind} size={18} />
            <span className="t12 dim">{gimmickLabels[sigKind]}</span>
          </div>
          {trainerLine(foe, "intro", useLang()) && (
            <p className="t12 dim wtp-vs-quote" style={{ margin: "var(--s1) 0 0" }}>
              "{trainerLine(foe, "intro", useLang())}"
            </p>
          )}
        </div>
      </div>

      <div className="wtp-vs-foot">
        <div className="wtp-vs-bar" aria-hidden="true"><i /></div>
        <div className="wtp-vs-skip">{t("화면을 누르면 바로 시작합니다")}</div>
      </div>
    </div>
  );
}

// =========================================================================
// 4-2. 예선 돌파 8강 결선 보강 (3지선다 영입 또는 현재 파티 유지)
// =========================================================================
export function TournamentReinforce({ res, run, onApply, onSkip, onAbort }) {
  const choices = run?.reinforceChoices || [];
  const team = run?.playerTeam || [];
  const [pickIdx, setPickIdx] = useState(0);
  const [replaceIdx, setReplaceIdx] = useState(-1);
  const chosen = choices[pickIdx] || null;
  const moveLabel = id => res.text.moves?.[toID(id)]?.name || res.detail.moves?.[toID(id)]?.name || id;
  const itemLabel = id => res.text.items?.[toID(id)]?.name || res.detail.items?.[toID(id)]?.name || id;

  return (
    <div className="bt-page wtp-scene">
      <div className="wtp-head">
        <div>
          <span className="t12 dim">{t("예선 블록 돌파")}</span>
          <h1 className="page-title">{t("결선 전력 보강")}</h1>
          <p className="t12 dim" style={{ margin: "var(--s1) 0 0" }}>
            {t("8강 결선을 앞두고 새 포켓몬을 영입하거나 현재 파티 그대로 출전합니다.")}
          </p>
        </div>
        <Counter label={t("다음 라운드")} value="8" h={52} />
      </div>

      <section aria-labelledby="wt-reinf-cand-h">
        <SectionHead id="wt-reinf-cand-h" title={t("영입 후보 3마리")} />
        <div className="wtp-draft-row" role="radiogroup" aria-label={t("영입 후보")}>
          {choices.map((cand, idx) => {
            const on = idx === pickIdx;
            const dex = res.detail?.pokedex?.[toID(cand.species)];
            const types = dex?.types || [];
            const baseStats = dex?.baseStats || {};
            return (
              <button
                key={cand.species}
                type="button"
                role="radio"
                aria-checked={on}
                className={"wtp-pick" + (on ? " on" : "")}
                onClick={() => setPickIdx(idx)}
              >
                <div className="wtp-pick-head">
                  <span className="stand wtp-pick-stand">
                    <i className="floor" aria-hidden="true" />
                    <Mon src={spriteUrl(cand.species)} onError={onSpriteError()} />
                  </span>
                  <div className="wtp-pick-id">
                    <b className="t15">{nameOf(res, cand.species)}</b>
                    <TypeBadges types={types} />
                  </div>
                </div>
                <div className="wtp-pick-ability t12">
                  <span>{t("도구")}</span>
                  <b>{itemLabel(cand.item)}</b>
                </div>
                <div className="t12 dim" style={{ display: "grid", gap: "2px" }}>
                  {(cand.moves || []).map(mv => <span key={mv}>{moveLabel(mv)}</span>)}
                </div>
                <BaseStatBars baseStats={baseStats} />
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="wt-reinf-swap-h">
        <SectionHead id="wt-reinf-swap-h" title={t("교체할 내 포켓몬 선택")} />
        <div className="stack streak-party" role="radiogroup" aria-label={t("교체할 내 포켓몬")}>
          {team.map((m, idx) => {
            const on = idx === replaceIdx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={on}
                className={"streak-slot full" + (on ? " now" : "")}
                aria-label={nameOf(res, m.species)}
                onClick={() => setReplaceIdx(on ? -1 : idx)}
              >
                <img src={spriteUrl(m.species)} alt="" draggable="false" onError={onSpriteError()} />
              </button>
            );
          })}
        </div>
        {replaceIdx >= 0 && team[replaceIdx] && chosen && (
          <p className="t12" style={{ marginTop: "var(--s2)" }}>
            {t("{0} 대신 {1} 투입", [nameOf(res, team[replaceIdx].species), nameOf(res, chosen.species)])}
          </p>
        )}
      </section>

      <Dock>
        <div className="bt-end-keys">
          <Button variant="second" onClick={onSkip}>{t("현재 파티 유지")}</Button>
          <Button
            variant="main"
            disabled={!chosen || replaceIdx < 0}
            onClick={() => onApply(chosen, replaceIdx)}
          >
            {t("교체 후 8강 진출")}
          </Button>
        </div>
      </Dock>

      {onAbort && (
        <div className="wtp-abort-row">
          <Button variant="link" onClick={onAbort}>{t("토너먼트 중단")}</Button>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 5. 우승 대관식 & 도전 종료 (명예의 전당 .hof-crown + 표준 리스트 행)
// =========================================================================
export function ChampionCoronation({ res, run, lang, onDone, onRestart }) {
  const wide = useWide();
  const won = run.status === "won";
  const board = readTournamentBoard();
  const myTitles = board.find(r => r.mine)?.titles || (won ? 1 : 0);
  const spec = currentRoundSpec(run);
  const lostRoundNum = ROUND_NUM[spec.id];
  const gimmickLabels = GIMMICK_LABEL();

  return (
    <div className="bt-page hof wtp-scene">
      {won ? (
        <section className="hof-crown" aria-label={t("월드 챔피언 {0}", [run.playerName])}>
          <div className="hof-crown-who">
            <span className="hof-crown-top">
              <span className="t15 dim">{t("월드 챔피언")}</span>
              <span className="hof-gen">
                <Fig value={String(myTitles)} h={wide ? 240 : 136} label={t("{0}회 우승", [myTitles])} />
                <span className="t32">{t("회")}</span>
              </span>
            </span>
            <span className="hof-crown-end">
              <h2 className="t32 hof-crown-name">{run.playerName}</h2>
              <span className="t15 dim">{t("총 {0}턴, {1}전 전승", [run.totalTurns || 0, run.setsPlayed || 6])}</span>
              <span className="t12 dim">{t("칭호 획득 조건 달성: {0}", [WORLD_TOURNAMENT_TITLE])}</span>
            </span>
          </div>
          <div className="hof-crown-six" aria-label={t("우승 파티")}>
            {(run.playerTeam || []).map((m, i) => {
              const itemKo = m.item ? (res.text.items?.[toID(m.item)]?.name || m.item) : "";
              const teraKo = m.teraType ? (res.text.types?.[m.teraType] || m.teraType) : "";
              return (
                <div key={i} className="wtp-crown-item">
                  <span className="stand hof-crown-mon">
                    <Mon src={spriteUrl(m.species)} onError={onSpriteError()} />
                    <b className="floor hof-band t15">{nameOf(res, m.species)}</b>
                  </span>
                  {(itemKo || teraKo) && (
                    <span className="t12 dim wtp-crown-meta">
                      {[itemKo, teraKo && t("테라 {0}", [teraKo])].filter(Boolean).join(" / ")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="wtp-lost-hero" aria-label={t("월드 토너먼트 {0} 탈락", [t(spec.labelKey)])}>
          <span className="t12 dim">{t("월드 토너먼트")}</span>
          <div className="wtp-lost-fig">
            {lostRoundNum ? (
              <>
                <Fig value={lostRoundNum} h={wide ? 120 : 84} label={t(spec.labelKey)} />
                <span className="t20">{t("강 탈락")}</span>
              </>
            ) : (
              <h1 className="page-title">{t("준우승")}</h1>
            )}
          </div>
          <TournamentTrack roundIndex={run.roundIndex || 0} lost />
          <div className="wtp-lost-meta t15 dim">
            <span>{t("총 {0}턴", [run.totalTurns || 0])}</span>
            <span>{t("{0}승 {1}패", [run.history.filter(h => h.winner === "p1").length, run.history.filter(h => h.winner !== "p1").length])}</span>
          </div>
        </section>
      )}

      <section className="hof-past" aria-labelledby="wt-hist-head">
        <SectionHead id="wt-hist-head" title={t("토너먼트 기록")} />
        <div className="wtp-hist-list">
          {run.history.map((h, i) => {
            const tr = trainerById(h.opponentId);
            const roundLabel = t(TOURNAMENT_ROUNDS.find(r => r.id === h.roundId)?.labelKey || h.roundId);
            const sigKind = tr?.signatureGimmick || "mega";
            const isWin = h.winner === "p1";
            return (
              <div key={i} className={"wtp-hist-row" + (isWin ? "" : " lost")}>
                <div className="wtp-hist-round">
                  <b>{roundLabel}</b>
                  <span className="t12 dim">{isWin ? t("승리") : t("패배")}{h.turns ? ` ${t("{0}턴", [h.turns])}` : ""}</span>
                </div>
                <span className="stand wtp-hist-mon">
                  <i className="floor" aria-hidden="true" />
                  <Mon src={spriteUrl(tr?.ace || "Pikachu")} onError={onSpriteError()} />
                </span>
                <div className="wtp-hist-who">
                  <b className="t15">{trainerLabel(tr, lang)}</b>
                  <span className="t12 dim">{trainerTitle(tr, lang)}</span>
                </div>
                <GimmickEmblem kind={sigKind} size={20} title={gimmickLabels[sigKind]} />
              </div>
            );
          })}
        </div>
      </section>

      <Dock>
        <div className="bt-end-keys">
          <Button variant="main" onClick={onDone}>{t("로비로 돌아가기")}</Button>
          {onRestart && <Button variant="second" onClick={onRestart}>{t("새로 도전")}</Button>}
        </div>
      </Dock>
    </div>
  );
}
