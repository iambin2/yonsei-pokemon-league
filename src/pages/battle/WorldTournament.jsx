// 월드 토너먼트 (Bo3 4대 기믹 피어리스 + 사이드보드 + 결승 리미트 해제).
// 도전의 탑(Streak.jsx)의 2단 로비·16:10 무대·대형 Fig 보드와 팀 빌더/배틀(Sets.jsx MonCard, Modal 피커)의
// 게임 UI 언어를 100% 통일해 구성한다.
import React, { useEffect, useMemo, useRef, useState } from "react";
import Button from "../../components/common/Button.jsx";
import Fig from "../../components/common/Fig.jsx";
import Icon from "../../components/common/Icon.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import { Counter, Dock, Mon, Row, SectionHead, Toast } from "../../components/common/Board.jsx";
import StandTable from "../../components/common/StandTable.jsx";
import { siteConfirm } from "../../components/common/SiteDialog.jsx";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { readSavedTeams, showdownTeam } from "../../services/battleTeams.js";
import { toID } from "../../services/battleLog.js";
import { RENTAL_TEAMS, trainerLabel, trainerTitle } from "../../services/worldTournamentRoster.js";
import {
  ALL_GIMMICKS,
  TOURNAMENT_ROUNDS,
  WORLD_TOURNAMENT_TITLE,
  createTournamentRun,
  currentOpponent,
  currentRoundSpec,
  finishTournamentSet,
  readTournamentBoard,
  readTournamentRun,
  recordTournamentChampion,
  saveTournamentRun,
  startTournamentSet,
  trainerById,
} from "../../services/worldTournament.js";
import { MonCard } from "./Sets.jsx";
import { GimmickEmblem, TournamentStage } from "./TournamentEmblems.jsx";
import { nameOf } from "./Stage.jsx";
import { useLang } from "../../i18n/useLang.js";
import { sep, t } from "../../i18n/t.js";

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

const Z_CRYSTAL_TYPES = {
  normaliumz: "Normal", firiumz: "Fire", wateriumz: "Water", electriumz: "Electric",
  grassiumz: "Grass", iciumz: "Ice", fightiniumz: "Fighting", poisoniumz: "Poison",
  groundiumz: "Ground", flyiniumz: "Flying", psychiumz: "Psychic", buginiumz: "Bug",
  rockiumz: "Rock", ghostiumz: "Ghost", dragoniumz: "Dragon", darkiniumz: "Dark",
  steeliumz: "Steel", fairiumz: "Fairy",
};

const COMMON_ITEMS = [
  "Leftovers", "Life Orb", "Choice Scarf", "Choice Band", "Choice Specs",
  "Focus Sash", "Heavy-Duty Boots", "Assault Vest", "Rocky Helmet",
  "Black Sludge", "Air Balloon", "Weakness Policy", "Sitrus Berry",
  "White Herb", "Light Clay", "Toxic Orb", "Flame Orb", "Expert Belt",
  "Normalium Z", "Firium Z", "Waterium Z", "Electrium Z", "Grassium Z",
  "Icium Z", "Fightinium Z", "Poisonium Z", "Groundium Z", "Flyinium Z",
  "Psychium Z", "Buginium Z", "Rockium Z", "Ghostium Z", "Dragonium Z",
  "Darkinium Z", "Steelium Z", "Fairium Z",
];

const wtWorker = () => new Worker(new URL("./tournament.worker.js", import.meta.url), { type: "module" });

// 배틀 중 상단 양측 기믹 현황 HUD
export function TournamentGimmickHud({ gimmicks, run }) {
  if (!gimmicks) return null;
  const labels = GIMMICK_LABEL();
  const renderSide = (title, side) => (
    <div className="wt-hud-side">
      <span className="t12 dim">{title}</span>
      <div className="wt-hud-pills">
        {ALL_GIMMICKS.map(g => {
          const allowed = side.allowed.includes(g);
          const used = side.used.includes(g);
          const stateClass = !allowed ? "lock" : used ? "used" : "ready";
          return (
            <span key={g} className={`wt-hud-pill ${stateClass}`}>
              <GimmickEmblem kind={g} size={16} />
              <span>{labels[g]}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
  const spec = currentRoundSpec(run);
  return (
    <div className="wt-hud" aria-label={t("양측 기믹 현황")}>
      <div className="wt-hud-meta t12">
        <b>{t(spec.labelKey)}</b>
        <span className="dim">{run.p1Score} - {run.p2Score}</span>
      </div>
      {renderSide(t("내 기믹"), gimmicks.p1)}
      {renderSide(t("상대 기믹"), gimmicks.p2)}
    </div>
  );
}

// 도전 > 월드 토너먼트 진입 화면 (도전의 탑 StreakOpen과 동일한 .bt-lobby 2단 구조)
export function WorldTournamentOpen({ res, onOpen, tabs, segment }) {
  const lang = useLang();
  const [run, setRun] = useState(() => readTournamentRun());
  const [board, setBoard] = useState(() => readTournamentBoard());
  const [boardMode, setBoardMode] = useState("titles");
  const [partyModal, setPartyModal] = useState(false);

  const savedTeams = useMemo(() => readSavedTeams().map(team => ({
    id: team.id,
    name: team.name,
    isRental: false,
    members: showdownTeam(team, res.detail).map(m => ({ ...m, level: 50, dynamaxLevel: 0 })),
  })), [res.detail]);

  const rentalList = useMemo(() => RENTAL_TEAMS.map(r => ({
    id: r.id,
    name: r.name[lang] || r.name.ko,
    isRental: true,
    members: r.members,
  })), [lang]);

  const allParties = useMemo(() => [...savedTeams, ...rentalList], [savedTeams, rentalList]);
  const [partyId, setPartyId] = useState(() => allParties[0]?.id || "");
  const chosenParty = allParties.find(p => p.id === partyId) || allParties[0];

  const startNew = async () => {
    if (!chosenParty) return;
    if (run?.status === "active") {
      const ok = await siteConfirm({
        title: t("새 토너먼트를 시작할까요?"),
        body: t("진행 중인 월드 토너먼트 기록은 초기화됩니다."),
        confirmLabel: t("새로 도전"),
      });
      if (!ok) return;
    }
    const next = createTournamentRun({
      playerName: t("나"),
      playerTeam: chosenParty.members,
      teamId: chosenParty.id,
    });
    saveTournamentRun(next);
    setRun(next);
    onOpen("wt");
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
            <TournamentStage run={run} party={chosenParty} lang={lang} />
          </div>

          {/* 무대 하단 6마리 파티 스트립 (클릭 시 파티 선택 시트 오픈) */}
          {chosenParty && (
            <button type="button" className="pn wt-party-strip" onClick={() => setPartyModal(true)}>
              <span className="wt-party-strip-head">
                <b className="t15">{chosenParty.name}</b>
                <span className="t12 dim">{chosenParty.isRental ? t("렌탈 파티") : t("저장한 팀")}</span>
              </span>
              <span className="bt-team-six" aria-hidden="true">
                {chosenParty.members.map((m, i) => (
                  <span key={i} className="stand">
                    <i className="floor" />
                    <Mon src={spriteUrl(m.species)} loading="lazy" onError={onSpriteError()} />
                  </span>
                ))}
              </span>
            </button>
          )}

          <Dock>
            <div className="bt-end-keys">
              {run?.status === "active" && <Button variant="main" onClick={resumeRun}>{t("이어서 하기")}</Button>}
              <Button variant={run?.status === "active" ? "second" : "main"} onClick={startNew} disabled={!chosenParty}>
                {run?.status === "active" ? t("새로 도전") : t("도전 시작")}
              </Button>
            </div>
          </Dock>
        </div>

        {/* 오른쪽: 도전의 탑 StreakOpen과 100% 동일한 RunBoard + StandTable 구조 */}
        <div className="bt-lobby-set streak-side">
          <div className="streak-run">
            <div className="pn streak-hero">
              <span className="t12 dim streak-named">
                <span className="streak-hero-label">
                  {run?.status === "active" && <i className="lamp sig" aria-hidden="true" />}
                  {run?.status === "active" ? `${t(spec.labelKey)} ${trainerLabel(currentOpponent(run), lang)}` : t("내 토너먼트 우승")}
                </span>
              </span>
              <span className="streak-hero-board">
                {run?.status === "active" ? (
                  <>
                    <Fig value={`${run.p1Score}-${run.p2Score}`} h={84} label={t("현재 세트 스코어")} />
                    <span className="t20">{t(spec.labelKey)}</span>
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

      {partyModal && (
        <Modal title={t("출전 파티")} onClose={() => setPartyModal(false)}>
          <div className="stack bt-teams" role="radiogroup" aria-label={t("출전 파티")}>
            {allParties.map(party => {
              const on = party.id === chosenParty?.id;
              return (
                <label key={party.id} className={"bt-team pn" + (on ? " on" : "")}>
                  <input
                    type="radio"
                    className="sr-only"
                    name="wt-party"
                    checked={on}
                    onChange={() => { setPartyId(party.id); setPartyModal(false); }}
                  />
                  <span className="bt-team-head">
                    <b className="t15">{party.name}</b>
                    <span className="t12 dim">{party.isRental ? t("렌탈 파티") : t("저장한 팀")}</span>
                    {on && <Icon n="check" size={20} />}
                  </span>
                  <span className="bt-team-six" aria-hidden="true">
                    {party.members.map((m, i) => (
                      <span key={i} className="stand">
                        <i className="floor" />
                        <Mon src={spriteUrl(m.species)} loading="lazy" onError={onSpriteError()} />
                      </span>
                    ))}
                  </span>
                </label>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}

// 세트 간 사이드보드 인터미션 + 배틀 룸 + 결과 화면을 통합 관리하는 룸 컴포넌트
export function WorldTournamentRoom({ res, say, go, onLeave, ArenaComponent }) {
  const lang = useLang();
  const [run, setRun] = useState(() => {
    const kept = readTournamentRun();
    // 배틀 도중 새로고침해 워커가 사라진 경우 사이드보드 인터미션으로 안전하게 복귀한다
    if (kept?.phase === "battle") {
      const fixed = { ...kept, phase: "sideboard", currentSet: null };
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

  const spec = currentRoundSpec(run);
  const foe = currentOpponent(run);
  const foeName = trainerLabel(foe, lang);
  const foeSub = trainerTitle(foe, lang);

  // 세트 시작: 워커 생성 및 배틀 개시
  const beginSet = ({ playerTeam, playerGimmick, leadIndex }) => {
    setError("");
    try {
      const nextRun = startTournamentSet(run, { playerTeam, playerGimmick, leadIndex });
      saveTournamentRun(nextRun);
      setRun(nextRun);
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
        const reverted = { ...run, phase: "sideboard", currentSet: null };
        saveTournamentRun(reverted);
        setRun(reverted);
      };
      const ask = (type, args = {}) => new Promise((resolve, reject) => {
        const id = ++seqRef.current;
        callsRef.current.set(id, { resolve, reject });
        w.postMessage({ id, type, ...args });
      });
      w.ask = ask;
      ask("start", {
        p1Name: nextRun.playerName,
        p2Name: foeName,
        p1Team: nextRun.currentSet.p1Team,
        p2Team: nextRun.currentSet.p2Team,
        allowedGimmicks: { p1: nextRun.currentSet.p1Allowed, p2: nextRun.currentSet.p2Allowed },
      }).catch(e => {
        setError(e.message || t("배틀을 시작하지 못했습니다."));
        const reverted = { ...run, phase: "sideboard", currentSet: null };
        saveTournamentRun(reverted);
        setRun(reverted);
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
    saveTournamentRun(updated);
    setBattleState(null);
    setRun(updated);
  };

  const leaveWithConfirm = async () => {
    if (run.phase === "battle" && battleState?.row?.status === "active") {
      const ok = await siteConfirm({
        title: t("배틀에서 나갈까요?"),
        body: t("현재 진행 중인 세트가 중단됩니다. 토너먼트 진행 상태는 유지됩니다."),
        confirmLabel: t("나가기"),
      });
      if (!ok) return;
      destroyWorker();
      const paused = { ...run, phase: "sideboard", currentSet: null };
      saveTournamentRun(paused);
      setBattleState(null);
      setRun(paused);
      return;
    }
    destroyWorker();
    onLeave();
  };

  // 1) 배틀 진행 중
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
          tournament={{ onContinue: completeCurrentSet, isFinal: spec.id === "final", roundId: spec.id }}
        />
      </div>
    );
  }

  // 2) 토너먼트 종료(우승 또는 탈락)
  if (run.phase === "result") {
    const won = run.status === "won";
    return (
      <div className="bt-page wt-result">
        <h1 className="page-title">{won ? t("월드 토너먼트 우승") : t("도전 종료")}</h1>
        <div className="bt-lobby">
          <div className="bt-lobby-main">
            <TournamentStage run={run} party={{ members: run.playerTeam }} lang={lang} />
            <div className="stack wt-result-counts">
              <Counter label={t("총 소요 턴")} value={String(run.totalTurns || 0)} h={52} />
              <Counter label={t("치른 세트")} value={String(run.setsPlayed || 0)} h={52} />
            </div>
            {won && (
              <Row
                title={t("칭호 획득 조건 달성: {0}", [WORLD_TOURNAMENT_TITLE])}
                line={t("우승 기록이 로컬 순위표에 저장되었습니다.")}
              />
            )}
            <Dock>
              <div className="bt-end-keys">
                <Button variant="main" onClick={() => { saveTournamentRun(null); onLeave(); }}>{t("로비로 돌아가기")}</Button>
              </div>
            </Dock>
          </div>
          <div className="bt-lobby-set">
            <SectionHead id="wt-hist-head" title={t("경기 결과")} />
            <div className="stack">
              {run.history.map((h, i) => (
                <Row
                  key={i}
                  title={`${t(TOURNAMENT_ROUNDS.find(r => r.id === h.roundId)?.labelKey || h.roundId)} ${trainerLabel(trainerById(h.opponentId), lang)}`}
                  line={`${h.p1Score} - ${h.p2Score}`}
                  value={<span className="t12">{h.winner === "p1" ? t("승리") : t("패배")}</span>}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3) 세트 간 사이드보드 인터미션 화면 (게임 UI)
  return (
    <SideboardIntermission
      res={res}
      run={run}
      spec={spec}
      foe={foe}
      foeName={foeName}
      foeSub={foeSub}
      error={error}
      onStartSet={beginSet}
      onAbort={async () => {
        const ok = await siteConfirm({
          title: t("토너먼트를 중단할까요?"),
          body: t("현재 진행 중인 월드 토너먼트 도전이 종료됩니다."),
          confirmLabel: t("중단"),
        });
        if (!ok) return;
        saveTournamentRun(null);
        onLeave();
      }}
      onBack={onLeave}
    />
  );
}

// 세트 간 사이드보드 인터미션 — MonCard + 대형 기믹 문양 카드 + Modal 피커 (<select> 0개!)
function SideboardIntermission({ res, run, spec, foe, foeName, foeSub, error, onStartSet, onAbort, onBack }) {
  const [team, setTeam] = useState(() => (run.playerTeam || []).map(m => ({ ...m })));
  const [leadIndex, setLeadIndex] = useState(0);
  const [editItemIdx, setEditItemIdx] = useState(null);
  const [editTeraIdx, setEditTeraIdx] = useState(null);

  const availGimmicks = useMemo(
    () => (spec.fearless ? ALL_GIMMICKS.filter(g => !run.p1LockedGimmicks.includes(g)) : ALL_GIMMICKS),
    [spec.fearless, run.p1LockedGimmicks]
  );
  const [gimmick, setGimmick] = useState(() => availGimmicks[0] || "terastallize");

  useEffect(() => {
    if (!availGimmicks.includes(gimmick)) setGimmick(availGimmicks[0] || "terastallize");
  }, [availGimmicks, gimmick]);

  const labels = GIMMICK_LABEL();
  const scoutingEntries = Object.values(run.scouting?.pokemon || {});

  const updateMember = (idx, patch) => {
    setTeam(prev => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const compatList = useMemo(() => team.map(m => {
    const itemId = toID(m.item);
    const spId = toID(m.species);
    const megaForm = Object.values(res.detail.pokedex || {}).find(p => /^Mega/.test(p.forme) && toID(p.requiredItem) === itemId);
    if (megaForm && toID(megaForm.baseSpecies) !== spId) {
      return { ok: false, reason: t("이 메가스톤은 해당 포켓몬에게 맞지 않습니다.") };
    }
    const zType = Z_CRYSTAL_TYPES[itemId];
    if (zType) {
      const hasMoveOfType = (m.moves || []).some(mv => res.detail.moves?.[toID(mv)]?.type === zType);
      if (!hasMoveOfType) {
        return { ok: false, reason: t("해당 타입 기술이 없어 이 Z크리스탈을 사용할 수 없습니다.") };
      }
    }
    return { ok: true, reason: "" };
  }), [team, res.detail]);

  const hasCompatWarning = compatList.some(c => !c.ok);

  const itemChoicesFor = mon => {
    const set = new Set([mon.item, ...COMMON_ITEMS].filter(Boolean));
    const spId = toID(mon.species);
    for (const p of Object.values(res.detail.pokedex || {})) {
      if (/^Mega/.test(p.forme) && toID(p.baseSpecies) === spId && p.requiredItem) set.add(p.requiredItem);
    }
    return [...set];
  };

  const itemLabel = id => res.text.items?.[toID(id)]?.name || res.detail.items?.[toID(id)]?.name || id;

  return (
    <div className="bt-page wt-sideboard">
      {/* 상단 게임 매치업 배너 */}
      <div className="wt-sb-head">
        <div className="wt-sb-foe">
          <span className="stand wt-sb-ace">
            <i className="floor" />
            <Mon src={spriteUrl(foe.ace)} onError={onSpriteError()} />
          </span>
          <div>
            <span className="t12 dim">{t(spec.labelKey)} {spec.fearless ? t("Bo3 기믹 피어리스") : t("결승 리미트 해제")}</span>
            <h1 className="page-title">{foeName}</h1>
            <span className="t12 dim">{foeSub}</span>
          </div>
        </div>
        <div className="wt-sb-score">
          <Fig value={String(run.p1Score)} h={52} label={t("내 승수")} />
          <span className="t20 dim">-</span>
          <Fig value={String(run.p2Score)} h={52} label={t("상대 승수")} />
        </div>
      </div>

      {run.lastSetResult?.winner === "tie" && (
        <Toast>{t("직전 세트가 무승부로 끝나 점수와 기믹 잠금을 유지한 채 재경기합니다.")}</Toast>
      )}

      <div className="bt-lobby">
        <div className="bt-lobby-main">
          {/* 과감한 대형 4대 기믹 엠블럼 선택 카드 */}
          <section className="wt-gimmick-pick" aria-labelledby="wt-gimmick-title">
            <SectionHead id="wt-gimmick-title" title={spec.fearless ? t("이번 세트 기믹 선택") : t("결승전 리미트 해제")} />
            <div className="wt-gimmick-grid" role="radiogroup" aria-label={t("이번 세트 기믹")}>
              {ALL_GIMMICKS.map(g => {
                const locked = spec.fearless && run.p1LockedGimmicks.includes(g);
                const on = !spec.fearless || (gimmick === g && !locked);
                return (
                  <button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={locked || !spec.fearless}
                    className={`wt-gimmick-card wt-gc-${g}${on ? " on" : ""}${locked ? " locked" : ""}`}
                    onClick={() => spec.fearless && setGimmick(g)}
                  >
                    <GimmickEmblem kind={g} size={36} />
                    <b className="t15">{labels[g]}</b>
                    <span className="t12 dim">
                      {!spec.fearless ? t("해방됨") : locked ? t("사용 완료") : on ? t("선택됨") : t("선택 가능")}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 아군 6마리 엔트리: 배틀/팀빌더와 동일한 MonCard 2열 그리드 */}
          <section className="wt-roster" aria-labelledby="wt-roster-title">
            <SectionHead id="wt-roster-title" title={t("내 엔트리 및 사이드보드")} />
            <div className="wt-card-grid">
              {team.map((mon, idx) => {
                const dexMon = res.detail.pokedex?.[toID(mon.species)] || {};
                const tera = mon.teraType || dexMon.types?.[0] || "Normal";
                const compat = compatList[idx];
                const isLead = idx === leadIndex;
                return (
                  <div key={`${mon.species}-${idx}`} className={"wt-mon-slot" + (isLead ? " lead" : "")}>
                    <MonCard
                      res={res}
                      species={mon.species}
                      ability={mon.ability}
                      item={mon.item}
                      moves={(mon.moves || []).map(id => ({ id: toID(id), pp: "" }))}
                      compact
                    />
                    <div className="wt-mon-actions">
                      <button
                        type="button"
                        className={"wt-act-btn" + (isLead ? " on" : "")}
                        aria-pressed={isLead}
                        onClick={() => setLeadIndex(idx)}
                      >
                        {isLead ? t("선봉") : t("선봉 지정")}
                      </button>
                      <button type="button" className="wt-act-btn" onClick={() => setEditItemIdx(idx)}>
                        {t("도구 변경")}
                      </button>
                      <button type="button" className="wt-act-btn" onClick={() => setEditTeraIdx(idx)}>
                        <span className={`tb-type type-${toID(tera)}`}>{res.text.types?.[tera] || tera}</span>
                        <span>{t("테라")}</span>
                      </button>
                    </div>
                    {!compat.ok && <p className="q-error t12" role="alert">{compat.reason}</p>}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* 오른쪽: 상대 전력 분석 리포트 (MonCard 통일) + 액션 도크 */}
        <div className="bt-lobby-set streak-side">
          <section className="wt-scout" aria-labelledby="wt-scout-title">
            <SectionHead id="wt-scout-title" title={t("전력 분석 리포트")} />
            {run.p2LockedGimmicks?.length > 0 && (
              <Row
                title={t("상대가 사용한 기믹")}
                line={run.p2LockedGimmicks.map(g => labels[g]).join(sep())}
              />
            )}
            {!scoutingEntries.length ? (
              <Row title={t("아직 드러난 정보가 없습니다.")} />
            ) : (
              <div className="stack wt-scout-list">
                {scoutingEntries.map(entry => (
                  <div key={entry.species} className="wt-scout-card">
                    <MonCard
                      res={res}
                      species={entry.species}
                      ability={entry.abilities?.[0] || ""}
                      item={entry.items?.[0] || ""}
                      moves={(entry.moves || []).map(id => ({ id: toID(id), pp: "" }))}
                      unseen={!entry.moves?.length && !entry.items?.length && !entry.abilities?.length}
                      compact
                    />
                    {entry.teraTypes?.length > 0 && (
                      <div className="wt-scout-tera t12 dim">
                        {t("테라")}: {entry.teraTypes.map(tp => res.text.types?.[tp] || tp).join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <Dock toast={error ? <Toast error>{error}</Toast> : null}>
            <div className="wt-sb-actions">
              <Button
                variant="main"
                disabled={hasCompatWarning}
                onClick={() => onStartSet({ playerTeam: team, playerGimmick: spec.fearless ? gimmick : "all", leadIndex })}
              >
                {t("세트 시작")}
              </Button>
              <div className="wt-sb-subactions">
                <Button variant="second" onClick={onBack}>{t("로비")}</Button>
                <Button variant="second" onClick={onAbort}>{t("중단")}</Button>
              </div>
            </div>
          </Dock>
        </div>
      </div>

      {/* 도구 변경 시트 (팀 빌더 PickerSheet 스타일) */}
      {editItemIdx != null && team[editItemIdx] && (
        <Modal title={`${nameOf(res, team[editItemIdx].species)} ${t("지닌물건")}`} onClose={() => setEditItemIdx(null)}>
          <div className="wt-picker-grid">
            {itemChoicesFor(team[editItemIdx]).map(it => {
              const on = team[editItemIdx].item === it;
              return (
                <button
                  key={it}
                  type="button"
                  className={"wt-pick-opt" + (on ? " on" : "")}
                  onClick={() => { updateMember(editItemIdx, { item: it }); setEditItemIdx(null); }}
                >
                  <span className="t15">{itemLabel(it)}</span>
                  {on && <Icon n="check" size={16} />}
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {/* 테라타입 변경 시트 (18타입 아이콘 그리드) */}
      {editTeraIdx != null && team[editTeraIdx] && (
        <Modal title={`${nameOf(res, team[editTeraIdx].species)} ${t("테라타입")}`} onClose={() => setEditTeraIdx(null)}>
          <div className="wt-tera-grid">
            {TERA_TYPES.map(tp => {
              const cur = team[editTeraIdx].teraType || res.detail.pokedex?.[toID(team[editTeraIdx].species)]?.types?.[0] || "Normal";
              const on = cur === tp;
              return (
                <button
                  key={tp}
                  type="button"
                  className={"wt-pick-opt" + (on ? " on" : "")}
                  onClick={() => { updateMember(editTeraIdx, { teraType: tp }); setEditTeraIdx(null); }}
                >
                  <span className={`tb-type type-${toID(tp)}`}>{res.text.types?.[tp] || tp}</span>
                  <span className="t12">{res.text.types?.[tp] || tp}</span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
