// 월드 토너먼트 (National Dex 전 포켓몬 드래프트 · 챔피언십 커스텀 세팅 · 8인 Bo1 브래킷 · VS 페이스오프 · 스카우트 보상 · 우승 대관식).
import React, { useEffect, useMemo, useRef, useState } from "react";
import Button from "../../components/common/Button.jsx";
import Dropdown from "../../components/common/Dropdown.jsx";
import Fig from "../../components/common/Fig.jsx";
import Icon from "../../components/common/Icon.jsx";
import Loader from "../../components/common/Loader.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import PickerSheet, { PickField } from "../../components/common/PickerSheet.jsx";
import { Bar, Cell, Counter, Dock, Mon, Row, SectionHead, Toast } from "../../components/common/Board.jsx";
import StandTable from "../../components/common/StandTable.jsx";
import { siteConfirm } from "../../components/common/SiteDialog.jsx";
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
import { trainerLabel, trainerTitle } from "../../services/worldTournamentRoster.js";
import { DRAFT_SLOT_META, EV_PRESETS, normalizeCustomMember } from "../../services/worldTournamentDraft.js";
import {
  ALL_GIMMICKS,
  TOURNAMENT_ROUNDS,
  WORLD_TOURNAMENT_TITLE,
  confirmTournamentDraft,
  confirmTournamentSetup,
  createTournamentRun,
  currentOpponent,
  currentRoundSpec,
  enterVsFaceoff,
  finishTournamentSet,
  openTournamentSetup,
  pickDraftSlot,
  readTournamentBoard,
  readTournamentRun,
  recordTournamentChampion,
  saveTournamentRun,
  startTournamentSet,
  trainerById,
} from "../../services/worldTournament.js";
import { STAT_LETTERS, TypeBadges } from "../builder/BuilderPanels.jsx";
import { GimmickEmblem, TournamentStage } from "./TournamentEmblems.jsx";
import { LobbyStage, nameOf } from "./Stage.jsx";
import { useLang } from "../../i18n/useLang.js";
import { lang } from "../../i18n/lang.js";
import { sep, t } from "../../i18n/t.js";

const MEGA_EMBLEM = "/brand/mega-evolution.png";

const GIMMICK_LABEL = () => ({
  mega: t("메가진화"),
  zmove: t("Z기술"),
  dynamax: t("다이맥스"),
  terastallize: t("테라스탈"),
});

const TERA_TYPES = [
  "Normal", "Fire", "Water", "Electric", "Grass", "Ice",
  "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug",
  "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy",
];

const GENERAL_ITEMS = [
  "Leftovers", "Life Orb", "Choice Scarf", "Choice Band", "Choice Specs",
  "Focus Sash", "Heavy-Duty Boots", "Assault Vest", "Rocky Helmet",
  "Black Sludge", "Air Balloon", "Weakness Policy", "Sitrus Berry",
  "White Herb", "Light Clay", "Toxic Orb", "Flame Orb", "Expert Belt",
  "Booster Energy", "Loaded Dice", "Covert Cloak", "Clear Amulet",
  "Eviolite", "Safety Goggles", "Choice Band", "Mental Herb",
  "Normalium Z", "Firium Z", "Waterium Z", "Electrium Z", "Grassium Z",
  "Icium Z", "Fightinium Z", "Poisonium Z", "Groundium Z", "Flyinium Z",
  "Psychium Z", "Buginium Z", "Rockium Z", "Ghostium Z", "Dragonium Z",
  "Darkinium Z", "Steelium Z", "Fairium Z",
];

const BAR_TOP = 230;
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

function BaseStatBars({ baseStats }) {
  if (!baseStats) return null;
  const labels = STAT_WORD();
  const bst = STAT_KEYS.reduce((sum, k) => sum + (baseStats[k] || 0), 0);
  return (
    <div className="wtp-stats">
      {STAT_KEYS.map(k => (
        <div key={k} className="wtp-stat">
          <small>{labels[k]}</small>
          <Bar value={Math.min(1, (baseStats[k] || 0) / BASE_TOP)} />
          <b>{baseStats[k] || 0}</b>
        </div>
      ))}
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

// 배틀 중 상단 양측 기믹 현황 HUD (대칭 3컬럼 엠블럼 텔레메트리 바)
export function TournamentGimmickHud({ gimmicks, run }) {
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
  const spec = currentRoundSpec(run);
  return (
    <div className="wt-hud" aria-label={t("양측 기믹 현황")}>
      {renderSide(t("내 기믹"), gimmicks.p1, "own")}
      <div className="wt-hud-center t12">
        <i className="lamp sig" aria-hidden="true" />
        <b>{t(spec.labelKey)}</b>
      </div>
      {renderSide(t("상대 기믹"), gimmicks.p2, "foe")}
    </div>
  );
}

// =========================================================================
// 도전 > 월드 토너먼트 로비 탭 (YPL League Almanac 준수)
// =========================================================================
export function WorldTournamentOpen({ res, onOpen, tabs, segment }) {
  const lang = useLang();
  const [run, setRun] = useState(() => readTournamentRun());
  const [board, setBoard] = useState(() => readTournamentBoard());
  const [boardMode, setBoardMode] = useState("titles");
  const [starting, setStarting] = useState(false);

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
    setStarting(true);
    try {
      const { draft } = await callWtWorker("wtDraft");
      const next = createTournamentRun({ playerName: t("나"), draft });
      saveTournamentRun(next);
      setRun(next);
      onOpen("wt");
    } catch {
      const next = createTournamentRun({ playerName: t("나") });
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

  useEffect(() => { setBoard(readTournamentBoard()); }, [run]);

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
                  <>
                    <Fig value={t(spec.labelKey)} h={84} label={t("현재 라운드")} />
                    <span className="t20">{t("66 내셔널 덱스")}</span>
                  </>
                ) : (
                  <>
                    <Fig value={String(heroTitles)} h={120} label={t("{0}회 우승", [heroTitles])} />
                    <span className="t20">{t("우승")}</span>
                  </>
                )}
              </span>
            </div>
          </div>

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
    if (updated.status === "won") recordTournamentChampion(updated);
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

  // 1) National Dex 포켓몬 드래프트
  if (run.phase === "draft") {
    return (
      <TournamentDraft
        res={res}
        run={run}
        onPick={(slotIdx, species) => updateRun(pickDraftSlot(run, slotIdx, species))}
        onConfirm={async () => {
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
        onConfirm={team => updateRun(confirmTournamentSetup(run, team))}
        onBack={onLeave}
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

  // 4) 배틀 진행 중
  if (run.phase === "battle" && !battleState) {
    return <div className="bt-page"><Loader /></div>;
  }
  if (run.phase === "battle" && battleState) {
    return (
      <div className="wt-arena-wrap">
        <TournamentGimmickHud gimmicks={battleState.gimmicks} run={run} />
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
            opponent: foe,
            opponentName: foeName,
            opponentTitle: foeSub,
          }}
        />
      </div>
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
      />
    );
  }

  // 7) 8인 토너먼트 브래킷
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
      onEditSetup={() => updateRun(openTournamentSetup(run))}
      onStartBattle={() => updateRun(enterVsFaceoff(run))}
      onBack={onLeave}
      onAbort={abortTournament}
    />
  );
}

// =========================================================================
// 1. National Dex 포켓몬 드래프트 (포켓몬 자체만 선택, 상세 세팅은 다음 단계)
// =========================================================================
function TournamentDraft({ res, run, onPick, onConfirm, onBack, onAbort }) {
  const draft = run.draft || [];
  const picks = run.draftPicks || [];
  const firstEmpty = draft.findIndex((_, k) => !picks[k]);
  const [step, setStep] = useState(() => (firstEmpty < 0 ? 0 : firstEmpty));
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const reached = firstEmpty < 0 ? draft.length - 1 : firstEmpty;
  const doneCount = picks.filter(Boolean).length;
  const allPicked = doneCount === draft.length && draft.length === 6;
  const slotMeta = DRAFT_SLOT_META[step] || DRAFT_SLOT_META[0];
  const candidates = draft[step] || [];

  const choose = species => {
    const already = picks[step] === species;
    onPick(step, species);
    if (already) return;
    clearTimeout(timerRef.current);
    const nextEmpty = draft.findIndex((_, k) => k !== step && !picks[k]);
    if (nextEmpty >= 0) {
      timerRef.current = setTimeout(() => setStep(nextEmpty), 220);
    }
  };

  return (
    <div className="bt-page wtp-scene">
      <div className="wtp-head">
        <div>
          <h1 className="page-title">{t("파티 드래프트")}</h1>
          <div className="wtp-head-sub t15">
            <b>{t(slotMeta.labelKey)}</b>
            <span>{t(slotMeta.hintKey)}</span>
          </div>
        </div>
        <Counter label={t("선발 진행")} value={`${doneCount} / ${draft.length}`} h={52} />
      </div>

      <div className="wtp-party-strip" role="tablist" aria-label={t("드래프트 슬롯")}>
        {draft.map((_, idx) => {
          const pickedSpecies = picks[idx];
          const shut = !pickedSpecies && idx > reached;
          const pickedCand = draft[idx]?.find(c => c.species === pickedSpecies);
          return (
            <button
              key={idx}
              type="button"
              disabled={shut}
              className={"wtp-slot" + (pickedSpecies ? " full" : "") + (idx === step ? " now" : "")}
              onClick={() => setStep(idx)}
            >
              {pickedCand?.canMega && <img className="wtp-slot-mega" src={MEGA_EMBLEM} alt="" draggable="false" />}
              {pickedSpecies
                ? <img className="wtp-slot-mon" src={spriteUrl(pickedSpecies)} alt={nameOf(res, pickedSpecies)} onError={onSpriteError()} />
                : <span>{idx + 1}</span>}
              {pickedSpecies && <span className="wtp-slot-name">{nameOf(res, pickedSpecies)}</span>}
            </button>
          );
        })}
      </div>

      <div key={step} className="wtp-draft-row">
        {candidates.map(cand => {
          const selected = picks[step] === cand.species;
          const dimmed = Boolean(picks[step]) && !selected;
          const dexMon = res.detail.pokedex?.[toID(cand.species)];
          const types = cand.types || dexMon?.types || [];
          const baseStats = cand.baseStats || dexMon?.baseStats;
          return (
            <button
              key={cand.species}
              type="button"
              className={"wtp-pick" + (selected ? " on" : "") + (dimmed ? " off" : "")}
              onClick={() => choose(cand.species)}
            >
              <div className="wtp-pick-head">
                <span className="stand wtp-pick-stand">
                  <i className="floor" />
                  <Mon src={spriteUrl(cand.species)} onError={onSpriteError()} />
                </span>
                <div className="wtp-pick-id">
                  <b className="t15">{nameOf(res, cand.species)}</b>
                  <span className="tb-types">
                    {types.map(tp => (
                      <span key={tp} className={`tb-type type-${toID(tp)}`}>{res.text.types?.[tp] || tp}</span>
                    ))}
                  </span>
                </div>
                {cand.canMega && <img className="wtp-pick-mega" src={MEGA_EMBLEM} alt={t("메가진화")} draggable="false" />}
              </div>
              <BaseStatBars baseStats={baseStats} />
            </button>
          );
        })}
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
            {allPicked ? t("상세 세팅으로") : t("{0}마리 더 고르기", [draft.length - doneCount])}
          </Button>
          <Button variant="second" onClick={onBack}>{t("로비")}</Button>
          <Button variant="second" onClick={onAbort}>{t("중단")}</Button>
        </div>
      </Dock>
    </div>
  );
}

// =========================================================================
// 2. 월드 챔피언십 엔트리 커스텀 세팅 (팀 빌더 양식 및 사용감 계승)
// =========================================================================
const MOVE_CATEGORY_OPTIONS = () => [
  { value: "", label: t("모든 분류") },
  { value: "Physical", label: t("물리") },
  { value: "Special", label: t("특수") },
  { value: "Status", label: t("변화") },
];

function TournamentSetup({ res, run, onConfirm, onBack, onAbort }) {
  const [team, setTeam] = useState(() => (run.playerTeam || []).map(m => normalizeCustomMember(m)));
  const [slot, setSlot] = useState(0);
  const [catalogs, setCatalogs] = useState({});
  const [picker, setPicker] = useState(null); // "item" | 0..3 (move index)
  const [moveTypeFilter, setMoveTypeFilter] = useState("");
  const [moveCategoryFilter, setMoveCategoryFilter] = useState("");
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

  const itemPickItems = useMemo(() => {
    const set = new Set([...(curCat?.megaStones || []), cur?.item, ...GENERAL_ITEMS].filter(Boolean));
    return [...set].map(id => {
      const ko = itemLabel(id);
      return {
        value: id,
        label: ko,
        sub: ko !== id ? id : "",
        search: `${ko} ${id}`,
        group: curCat?.megaStones?.includes(id) ? t("전용 메가스톤") : t("배틀 도구"),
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
        const chosenElsewhere = cur?.moves?.some((mv, idx) => idx !== picker && toID(mv) === m.id);
        return {
          value: m.name,
          label: ko,
          sub: ko !== m.name ? m.name : "",
          search: `${ko} ${m.name} ${typeKo}`,
          disabled: Boolean(chosenElsewhere),
          badges: <span className={`tb-type type-${typeId}`}>{typeKo}</span>,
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
      <div className="wtp-head">
        <div>
          <h1 className="page-title">{t("엔트리 세팅")}</h1>
          <div className="wtp-head-sub t15">
            <span>{t("특성, 도구, 성격, 노력치와 기술을 자유롭게 설정하세요.")}</span>
          </div>
        </div>
        <Counter label={t("노력치 합계")} value={`${evTotal} / 508`} h={52} />
      </div>

      <div className="tb-team-slots" role="tablist" aria-label={t("파티 슬롯")}>
        {team.map((m, idx) => (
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
          </button>
        ))}
      </div>

      {cur && (
        <div className="tb-editor">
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
            <div className="wtp-preset-row">
              {EV_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className="wtp-preset-btn"
                  onClick={() => patchMember({ nature: p.nature, evs: { ...p.evs } })}
                >
                  {t(p.labelKey)}
                </button>
              ))}
            </div>
            <div className="tb-stats">
              {STAT_KEYS.map(key => {
                const ev = Number(cur.evs?.[key] || 0);
                const final = lv50Stats?.[key] ?? "-";
                return (
                  <div className="tb-stat-row" key={key}>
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

      <Dock toast={err ? <Toast error>{err}</Toast> : null}>
        <div className="bt-end-keys">
          <Button variant="main" loading={checking} onClick={validateAndConfirm}>{t("출전 확정")}</Button>
          <Button variant="second" onClick={onBack}>{t("로비")}</Button>
          <Button variant="second" onClick={onAbort}>{t("중단")}</Button>
        </div>
      </Dock>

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
// 3. 64강 토너먼트 브래킷 (예선 64→32→16강 / 결선 8→4→결승)
// =========================================================================
function LiveBracket({ res, run, spec, foe, foeName, foeSub, lang, error, onEditSetup, onStartBattle, onBack, onAbort }) {
  const matches = run.bracket?.matches;
  const gimmickLabels = GIMMICK_LABEL();
  const roundIdx = run.roundIndex || 0;
  const inFinals = roundIdx >= 3;
  const stageMatches = inFinals ? (matches?.finals || matches) : (matches?.early || matches);

  const renderSlot = (slot, winner) => {
    if (!slot) return <div className="wtp-match-slot"><span className="dim">{t("대기 중")}</span></div>;
    const isPlayer = slot.kind === "player";
    const tr = isPlayer ? null : trainerById(slot.id);
    const won = winner && ((isPlayer && winner.kind === "player") || (!isPlayer && winner.id === slot.id));
    const lost = Boolean(winner) && !won;
    return (
      <div className={"wtp-match-slot" + (isPlayer ? " player" : "") + (won ? " won" : "") + (lost ? " lost" : "")}>
        {isPlayer
          ? <img className="wtp-slot-ace" src={spriteUrl(run.playerTeam?.[0]?.species || "Pikachu")} alt="" onError={onSpriteError()} />
          : <img className="wtp-slot-ace" src={spriteUrl(tr.ace)} alt="" onError={onSpriteError()} />}
        <span>{isPlayer ? run.playerName : trainerLabel(tr, lang)}</span>
      </div>
    );
  };

  return (
    <div className="bt-page wtp-scene">
      <div className="wtp-head">
        <div>
          <span className="t12 dim">{inFinals ? t("64강 결선 토너먼트") : t("64강 예선 블록")}</span>
          <h1 className="page-title">{t(spec.labelKey)}</h1>
        </div>
        <span className="t12 dim">{t("초기 엔트리 고정, 4대 기믹 활성화")}</span>
      </div>

      <div className="wt-stage-track">
        {TOURNAMENT_ROUNDS.map((step, idx) => {
          const state = roundIdx > idx ? "won" : roundIdx === idx ? "now" : "";
          return (
            <div key={step.id} className={"wt-track-step " + state}>
              <span className="t12">{t(step.labelKey)}</span>
              <i aria-hidden="true" />
            </div>
          );
        })}
      </div>

      {run.lastSetResult?.winner === "tie" && (
        <Toast>{t("직전 경기가 무승부로 끝나 같은 라운드를 다시 진행합니다.")}</Toast>
      )}

      <div className="wtp-bracket-grid">
        {stageMatches && (
          <div className="wtp-tree" aria-label={t("토너먼트 대진표")}>
            {!inFinals ? (
              <>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("64강")}</div>
                  {(stageMatches.r64 || []).map((m, i) => (
                    <div key={i} className={"wtp-match-box" + (roundIdx === 0 && i === 0 ? " active" : "")}>
                      {renderSlot(m.a, m.winner)}
                      {renderSlot(m.b, m.winner)}
                    </div>
                  ))}
                </div>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("32강")}</div>
                  {(stageMatches.r32 || []).map((m, i) => (
                    <div key={i} className={"wtp-match-box" + (roundIdx === 1 && i === 0 ? " active" : "")}>
                      {renderSlot(m.a, m.winner)}
                      {renderSlot(m.b, m.winner)}
                    </div>
                  ))}
                </div>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("16강")}</div>
                  {stageMatches.r16 && (
                    <div className={"wtp-match-box" + (roundIdx === 2 ? " active" : "")}>
                      {renderSlot(stageMatches.r16.a, stageMatches.r16.winner)}
                      {renderSlot(stageMatches.r16.b, stageMatches.r16.winner)}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("8강")}</div>
                  {(stageMatches.qf || []).map((m, i) => (
                    <div key={i} className={"wtp-match-box" + (roundIdx === 3 && i === 0 ? " active" : "")}>
                      {renderSlot(m.a, m.winner)}
                      {renderSlot(m.b, m.winner)}
                    </div>
                  ))}
                </div>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("4강")}</div>
                  {(stageMatches.sf || []).map((m, i) => (
                    <div key={i} className={"wtp-match-box" + (roundIdx === 4 && i === 0 ? " active" : "")}>
                      {renderSlot(m.a, m.winner)}
                      {renderSlot(m.b, m.winner)}
                    </div>
                  ))}
                </div>
                <div className="wtp-tree-col">
                  <div className="wtp-tree-col-head">{t("결승")}</div>
                  {stageMatches.final && (
                    <div className={"wtp-match-box" + (roundIdx === 5 ? " active" : "")}>
                      {renderSlot(stageMatches.final.a, stageMatches.final.winner)}
                      {renderSlot(stageMatches.final.b, stageMatches.final.winner)}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        <div className="wtp-foe-preview">
          <div className="wtp-foe-hero">
            <span className="stand wtp-foe-stand">
              <i className="floor" />
              <Mon src={spriteUrl(foe.ace)} onError={onSpriteError()} />
            </span>
            <div>
              <span className="t12 dim">{t(spec.labelKey)} {t("상대")}</span>
              <h2 className="t32">{foeName}</h2>
              <div className="t12 dim">{foeSub}</div>
              <div className="wtp-sig-line">
                <GimmickEmblem kind={foe.signatureGimmick || "mega"} size={16} />
                <span>{gimmickLabels[foe.signatureGimmick || "mega"]}</span>
              </div>
            </div>
          </div>

          <div className="wtp-party-bar" aria-label={t("내 출전 파티")}>
            {(run.playerTeam || []).map((m, i) => (
              <div key={i} className="wtp-party-chip">
                <img src={spriteUrl(m.species)} alt={nameOf(res, m.species)} onError={onSpriteError()} />
                <span>{nameOf(res, m.species)}</span>
              </div>
            ))}
          </div>

          <Dock toast={error ? <Toast error>{error}</Toast> : null}>
            <div className="bt-end-keys">
              <Button variant="main" onClick={onStartBattle}>{t("배틀 시작")}</Button>
              <Button variant="second" onClick={onEditSetup}>{t("엔트리 세팅")}</Button>
              <Button variant="second" onClick={onBack}>{t("로비")}</Button>
              <Button variant="second" onClick={onAbort}>{t("중단")}</Button>
            </div>
          </Dock>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. VS 페이스오프 컷인 (WebGL2 경기장 + YPL 에디토리얼 대진 프레임)
// =========================================================================
function VsFaceoff({ res, run, spec, foe, foeName, foeSub, onDone }) {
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
          <div className="wtp-vs-sig">
            <GimmickEmblem kind={sigKind} size={18} />
            <span className="t12 dim">{gimmickLabels[sigKind]}</span>
          </div>
        </div>
      </div>

      <div className="wtp-vs-skip">{t("화면을 누르면 바로 시작합니다")}</div>
    </div>
  );
}

// =========================================================================
// 5. 우승 대관식 & 도전 종료 (명예의 전당 hall.css 양식 계승)
// =========================================================================
function ChampionCoronation({ res, run, lang, onDone }) {
  const won = run.status === "won";
  const board = readTournamentBoard();
  const myTitles = board.find(r => r.mine)?.titles || (won ? 1 : 0);

  return (
    <div className="bt-page hof wtp-scene">
      {won ? (
        <section className="hof-crown" aria-label={t("월드 챔피언 {0}", [run.playerName])}>
          <div className="hof-crown-who">
            <span className="hof-crown-top">
              <span className="t15 dim">{t("월드 챔피언")}</span>
              <span className="hof-gen">
                <Fig value={String(myTitles)} h={136} label={t("{0}회 우승", [myTitles])} />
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
            {(run.playerTeam || []).map((m, i) => (
              <span key={i} className="stand hof-crown-mon">
                <Mon src={spriteUrl(m.species)} onError={onSpriteError()} />
                <b className="floor hof-band t15">{nameOf(res, m.species)}</b>
              </span>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className="wtp-head">
            <div>
              <span className="t12 dim">{t("월드 토너먼트")}</span>
              <h1 className="page-title">{t("도전 종료")}</h1>
            </div>
          </div>
          <div className="stack wt-result-counts">
            <Counter label={t("총 소요 턴")} value={String(run.totalTurns || 0)} h={52} />
            <Counter label={t("치른 경기")} value={String(run.setsPlayed || 0)} h={52} />
          </div>
        </>
      )}

      <section className="hof-past" aria-labelledby="wt-hist-head">
        <SectionHead id="wt-hist-head" title={t("토너먼트 기록")} />
        <div className="hof-line">
          {run.history.map((h, i) => {
            const tr = trainerById(h.opponentId);
            const roundLabel = t(TOURNAMENT_ROUNDS.find(r => r.id === h.roundId)?.labelKey || h.roundId);
            return (
              <div key={i} className="hof-row">
                <div className="hof-row-head">
                  <span className="hof-gen">
                    <Fig value={String(i + 1)} h={40} label={roundLabel} />
                  </span>
                  <div className="hof-row-who">
                    <span className="t12 dim">{`${roundLabel} ${h.winner === "p1" ? t("승리") : t("패배")}`}</span>
                    <b>{trainerLabel(tr, lang)}</b>
                    <span className="t12 dim">{`${trainerTitle(tr, lang)} (${h.p1Score} - ${h.p2Score})`}</span>
                  </div>
                </div>
                {tr?.ace && (
                  <div className="hof-row-six">
                    <span className="stand hof-row-mon">
                      <i className="floor" aria-hidden="true" />
                      <Mon src={spriteUrl(tr.ace)} onError={onSpriteError()} />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Dock>
        <div className="bt-end-keys">
          <Button variant="main" onClick={onDone}>{t("로비로 돌아가기")}</Button>
        </div>
      </Dock>
    </div>
  );
}
