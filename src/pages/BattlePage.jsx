import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LANGS, lang, setLang, trainerName } from "../i18n/lang.js";
import { liveRow, sep, t } from "../i18n/t.js";
import { useLang } from "../i18n/useLang.js";
import { DUR, desktop, goOut, light, lineup, passOn, place, reduced, tone } from "../components/common/motion.js";
import { useMediaQuery } from "../components/common/useMediaQuery.js";
import { attachBattleWorker, spawnCpuWorker as cpuWorker, workerError } from "./battle/workerClient.js";
import { replaceQueryParams } from "../components/common/useQueryState.js";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Fig from "../components/common/Fig.jsx";
import Empty from "../components/common/Empty.jsx";
import ErrorNote from "../components/common/ErrorNote.jsx";
import Loader, { Busy } from "../components/common/Loader.jsx";
import { Bar, Chips, Choice, Counter, Dock, Mon, OptionRows, Question, Row, SectionHead, SpecRow, SwitchRow, TabsLine, Toast } from "../components/common/Board.jsx";
import ListSearch from "../components/common/ListSearch.jsx";
import Pager from "../components/common/Pager.jsx";
import { siteConfirm } from "../components/common/SiteDialog.jsx";
import Modal from "../components/common/Modal.jsx";
import { checkBuild, popHandlers, pushHistory } from "../components/layout/history.js";
import { titled } from "../components/layout/title.js";
import { championsData } from "../services/index.js";
import { onSpriteError, spriteUrl } from "../services/teamBuilderCore.js";
import { readSavedTeams, showdownTeam } from "../services/battleTeams.js";
import { createBattleReader, fourMoves, parseHP, requestKey, revives, slotPasses, toID } from "../services/battleLog.js";
import { LobbyArena, LobbyStage, NameError, NameField, ResultBand, STATUS, SideParty, Stage, WATCHED, effLabel, effectiveness, nameOf, other, sceneOf, typesOf, useBox, useStageTape } from "./battle/Stage.jsx";
import { goIn, prewarm, standBack, setSpeed as setStageSpeed } from "./battle/stageFx.js";
import { sfx } from "./battle/sfx.js";
import { TRACK_TITLES, currentTrack, nextTrack, onTrack, useMusic } from "./battle/music.js";
import { CHANNELS, audio, buzz, buzzOn, canBuzz, madeAudio, mixOf, onMix, setBuzz, setMix, setSoundOn, soundOn, whenAudio } from "./battle/cries.js";
import { readRunState } from "../services/battleService.js";
import { BOARD_DRAFT_KEY, battleHref, battlePollDelay, canRematch, cancelBattle, chooseInBattle, createBattle, recordCpuBattle, readCpuReplay, forfeitBattle, forgetSeat, formatWord, isDoubles, isInverse, joinBattle, listEventBattles, listOpenRooms, playerViewIsCurrent, readBattleRow, readBattleVersion, readSeat, rematchBattle, runGames, takeOfficialSeat, viewBattle, warmBattle } from "../services/battleService.js";
import { parseBoutKey } from "../services/teamBouts.js";
import { watchBattleSignal } from "../services/battleSignal.js";
import { broughtIn, currentTypes, shownHits, weatherSuppressed } from "./battle/battleWords.js";
import { estimate, loadCommonSets, weaker } from "../services/battleDamage.js";
import { DEFAULT_LEVEL, LEVELS, LEVEL_IDS, levelOf } from "../services/cpuLevels.js";
import { collectGraphMatches, evalGraph } from "../services/bracketWinnerPlan.js";
import { shareLink } from "../services/communityStore.js";
import { logUpTo, nextStop, prevStop, replayStops, secondsLeft, turnStop } from "../services/battleReplay.js";
import { claimTimeout, expireStreakGame, rememberBattle } from "../services/battleWatch.js";
import { BattleLists, ReplayBar, downloadReplay, replayKey } from "./battle/Replay.jsx";
import { EndSides, FoeSix, InfoPanel, MonCard, PartyCards, PickDock, TeamPick, WatchPick, ownCards, packedCards, seenCards } from "./battle/Sets.jsx";
import { firstInfoTab, showCastLog, useLayout } from "./battle/layout.js";
import { StreakBand, StreakEnd, StreakOpen, StreakStake, TrackBar, floorCall, useAccount } from "./battle/Streak.jsx";
import { liftArrive, towerDrop } from "./battle/tower.js";
import { dropCourt, holdCourt, landCourt, turnStage } from "./battle/court.js";
import { arrive } from "./battle/changeover.js";
import { floorGame, runTrack, streakFloor, streakMaster } from "../services/streak.js";
import { LiveCard, LiveHall, useLabels, useLiveBoards } from "./battle/Live.jsx";
import { Choices, tipFor } from "./battle/Choices.jsx";
import { TournamentGimmickHud, WorldTournamentOpen, WorldTournamentRoom } from "./battle/WorldTournament.jsx";
import Segmented from "../components/common/Segmented.jsx";

/* 배틀 (DESIGN.md "Battle"). 친선전은 팀 빌더에 저장한 팀으로 열고, 링크를 받은 사람이 참가한다.
   공식 경기는 대진표의 경기에서 열고, 그 경기의 두 선수가 제출 비밀번호로 앉아 공식 파티로 치른다. 끝나면 서버가 승자를 대진표에 넣는다.
   판정은 모두 쇼다운 엔진이 서버(battle 함수)에서 하고, 이 화면은 고른 것을 보내고 기록을 읽어 보여 줄 뿐이다. */
import { BATTLE_REGULATIONS as REGULATIONS } from "../data/teamBuilderRegulations.js";
const FORMATS = [liveRow("singles", () => t("싱글")), liveRow("doubles", () => t("더블"))];
// 거꾸로 배틀 (2026-11-30, 시안 a): the type chart turned over, a friendly battle's own choice beside its format
const RULES = [liveRow(false, () => t("일반")), liveRow(true, () => t("거꾸로"))];
import { saveBattleName } from "../services/battleIdentity.js";
import { useBattleName } from "../components/common/useBattleName.js";
// the hold's one-time hint (DESIGN.md "Battle", Information at hand)
const HINT_KEY = "ypl-battle:hold-hint";
// a phone (under 860): the battle takes the window and the deck stands at its foot (DESIGN.md "Battle", The play screen)
const NARROW = "(max-width: 859px)";
const useNarrow = (query = NARROW) => useMediaQuery(query);

export function useResources() {
  const [res, setRes] = useState(null);
  const [tries, setTries] = useState(0);
  const lang = useLang();
  useEffect(() => {
    let live = true;
    // what each move, ability and item does (the games' own Korean words, or Showdown's English) loads with the rest; the battle never waits on it alone
    const text = lang === "en" ? import("../data/battle-text-en.json") : lang === "ja" ? import("../data/battle-text-ja.json") : import("../data/battle-text-ko.json");
    const info = lang === "en" ? import("../data/battle-info-en.json") : lang === "ja" ? import("../data/battle-info-ja.json") : import("../data/battle-info-ko.json");
    Promise.all([text, championsData.load(), info.catch(() => null)])
      .then(([text, detail, info]) => { if (live) setRes({ text: text.default, detail, info: info?.default || null, lang }); }, error => { if (live) setRes({ error, retry: () => { setRes(null); setTries(n => n + 1); } }); });
    return () => { live = false; };
  }, [tries, lang]);
  return res;
}


// the saved team a battle was opened with, so its waiting screen can stand that team on the court (this device only)
const OPEN_TEAM_KEY = "ypl-battle:open-team:v1";
const openTeams = () => { try { return JSON.parse(localStorage.getItem(OPEN_TEAM_KEY) || "{}"); } catch { return {}; } };
const keepOpenTeam = (id, teamId) => { try { localStorage.setItem(OPEN_TEAM_KEY, JSON.stringify({ ...Object.fromEntries(Object.entries(openTeams()).slice(-19)), [id]: teamId })); } catch { /* 대기 화면이 팀 없이 선다 */ } };
// a random party is kept by its id too (random:m-c), so the waiting screen says what was brought instead of standing empty
const openTeam = id => { const kept = openTeams()[id]; return readSavedTeams().find(t => t.id === kept) || (String(kept).startsWith("random:") ? randomTeams([kept.slice(7)])[0] : null); };

export default function BattlePage({ flash: say, go, admin = false }) {
  const params = new URLSearchParams(window.location.search);
  const [id, setId] = useState(() => params.get("id"));
  /* a shared replay of a battle with the computer (?replay=…) is state like the battle's id: read from the address only once, it
     changed nothing when 새 배틀 left it, so the page never moved (2026-11-07, the user: "새 배틀 버튼을 누르면 아무 작동도 안 해") */
  const [replay, setReplay] = useState(() => params.get("replay"));
  const official = params.get("event") && params.get("match") ? { eventId: params.get("event"), nodeKey: params.get("match") } : null;
  /* the computer's room opens only on a battle this device holds: a link to it (?cpu=1) shared, opened on another device or after the
     battle was cleared comes to the battle page instead of a page with nothing on it */
  const [cpu, setCpu] = useState(() => {
    if (params.get("cpu") !== "1") return false;
    const kept = readCpuBattle();
    if (kept?.start || kept?.inputLog) return true;
    try { window.history.replaceState(window.history.state, "", "?view=battle"); } catch { /* the address keeps ?cpu=1 */ }
    return false;
  });
  // 다시하기 with the computer starts the room over with a new battle
  const [cpuRound, setCpuRound] = useState(0);
  const [wt, setWt] = useState(() => params.get("wt") === "1");
  /* a battle's names and moves are mostly outside the font's core slice: asked for as the battle page opens, before its data, the rest
     of the 600 weight is there when they first stand. Asked for by the names themselves, they were laid out in fallback fonts while it
     came, a frame of 118 ms at a phone's speed in a replay's opening (2026-11-18, a Chrome trace) */
  useEffect(() => {
    if (!(id || replay || cpu)) return undefined;
    document.fonts?.load?.("600 1em Freesentation", "뷁").catch(() => {}); // i18n-keep: 글꼴을 미리 부르는 글자
    /* the battle's signs (▲▼ on a stat, ♀♂ in a name, the replay's arrows) are in none of the site's fonts, so the first to stand opens
       the device's own font for them in its weight: on Windows the 10 MB Noto Sans KR, 60 to 105 ms of a frame at a phone's speed in
       the middle of a replay (2026-11-18, a Chrome trace). Laid out once here, unseen, while the page loads */
    const signs = [600, 700].map(weight => {
      const el = Object.assign(document.createElement("span"), { textContent: String.fromCodePoint(0x25B2, 0x25BC, 0x2640, 0x2642, 0x2190, 0x2192) });
      el.setAttribute("aria-hidden", "true");
      // pinned at the top-left corner: left to the flow it stood under the page and made a desktop battle 24 taller than its window
      Object.assign(el.style, { position: "absolute", top: "0", left: "0", visibility: "hidden", pointerEvents: "none", fontWeight: weight });
      return document.body.appendChild(el);
    });
    return () => signs.forEach(el => el.remove());
  }, [id, replay, cpu]);
  const res = useResources();
  useEffect(() => {
    const syncFromUrl = () => {
      const p = new URLSearchParams(window.location.search);
      setId(p.get("id"));
      setReplay(p.get("replay"));
      const wantCpu = p.get("cpu") === "1";
      setCpu(wantCpu ? Boolean(readCpuBattle()?.start || readCpuBattle()?.inputLog) : false);
      setWt(p.get("wt") === "1");
    };
    popHandlers.add(syncFromUrl);
    return () => { popHandlers.delete(syncFromUrl); };
  }, []);
  // next: a battle's id, CPU_ROOM for the battle with the computer, null for the battle page; code: a code room's four digits
  // tab: the battle page's tab to come back to (연승 순위 from a game of a run opens 연승 도전)
  const open = useCallback((next, code, tab) => {
    const url = new URL(window.location.href);
    url.search = next === CPU_ROOM ? "view=battle&cpu=1" : next === "wt" ? "view=battle&wt=1" : next ? `view=battle&id=${encodeURIComponent(next)}${code ? `&code=${code}` : ""}` : `view=battle${tab ? `&tab=${tab}` : ""}`;
    pushHistory({ view: "battle" }, url);
    moved.current = true;
    setCpu(next === CPU_ROOM); setWt(next === "wt");
    setId(next === CPU_ROOM || next === "wt" ? null : next);
    setReplay(null);
  }, []);
  /* the new screen starts at its top, as a page does, before its first paint (on a phone 배틀 시작 stands low, and the room opened
     scrolled down to the footer) */
  const moved = useRef(false);
  useLayoutEffect(() => { if (moved.current) { moved.current = false; window.scrollTo(0, 0); } }, [cpu, id, replay, wt, cpuRound]);
  // the stage's first paintings are made in idle moments while the page waits for its data (stageFx prewarm), not as a battle opens
  useEffect(() => { prewarm(); }, []);
  /* the battle's frame (page--battle, which Arena sets) stays from one game to the next while a battle stands open, and goes when the
     page goes back to its tabs or is left (2026-11-23 audit, P-03: between a run's games the site's bars stepped in for a moment) */
  const inBattle = Boolean(id || cpu || (wt && admin) || replay);
  useEffect(() => { if (!inBattle) document.getElementById("ypl-main")?.classList.remove("page--battle"); }, [inBattle]);
  useEffect(() => () => { document.getElementById("ypl-main")?.classList.remove("page--battle"); towerDrop(true); }, []);
  // a battle's own address waits on its frame with the court dark, not on the site's loader alone (T8)
  if (!res) return cpu || (wt && admin) || replay || id ? <MatchWait /> : <Loader />;
  if (res.error) return <ErrorNote onRetry={res.retry}>{t("배틀을 준비하지 못했습니다.")}</ErrorNote>;
  // a replay's link may open it at a turn and from a side (?turn=5&side=p2)
  if (wt && admin) return <RoomGuard key="wt"><WorldTournamentRoom res={res} say={say} go={go} onLeave={() => open(null, null, "streak&mode=tournament")} ArenaComponent={Arena} /></RoomGuard>;
  if (cpu) return <RoomGuard key={`cpu${cpuRound}`}><CpuRoom res={res} say={say} go={go} onLeave={() => open(null)} onRestart={() => { moved.current = true; setCpuRound(n => n + 1); }} /></RoomGuard>;
  if (replay) return <RoomGuard key={replay}><CpuReplay id={replay} res={res} say={say} go={go} onLeave={() => open(null)} start={{ turn: params.get("turn"), side: params.get("side") }} /></RoomGuard>;
  if (id) return <RoomGuard key={id}><BattleRoom id={id} res={res} say={say} go={go} onLeave={() => open(null)} onOpen={open} code={params.get("code")} start={{ turn: params.get("turn"), side: params.get("side") }} /></RoomGuard>;
  if (official) return <OfficialSeat {...official} res={res} onOpen={open} />;
  return <BattleOpen res={res} onOpen={open} go={go} preset={params.get("team")} admin={admin} />;
}

/* the match's frame with its court dark, standing while a battle is read (2026-11-18, docs/BATTLE_TRANSITIONS.md T2, T8): the court
   that went dark on the screen left goes on dark here, where the match will stand, instead of the site's loader alone on a blank page
   (going in from the lobby showed a quarter second of empty navy with one busy cell between the dark court and the team preview, and a
   replay's link three seconds of it) */
function MatchWait() {
  return <div className="bt-page bt-match bt-wait" aria-busy="true" aria-label={t("배틀을 불러오는 중")}>
    <div className="bt-main"><div className="bt-stagebox"><div className="bs-stage hud" /></div></div>
  </div>;
}

/* a battle that fails to draw stands up again by itself: everything it shows is read again from the server, so starting the room
   over is what a reload does, without the error screen in between. Only a failure that keeps coming back (four in 15 seconds) is
   shown. The last error is kept on this device (sessionStorage ypl-battle:last-error) so a report can name its cause. */
const LAST_ERROR_KEY = "ypl-battle:last-error";
class RoomGuard extends React.Component {
  state = { failed: false, round: 0, gaveUp: false };
  recent = [];
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) {
    console.error("battle room", error, info?.componentStack);
    try { sessionStorage.setItem(LAST_ERROR_KEY, JSON.stringify({ at: new Date().toISOString(), error: String(error?.stack || error).slice(0, 2000), where: String(info?.componentStack || "").slice(0, 2000) })); } catch { /* 남기지 못해도 화면은 다시 선다 */ }
    const now = Date.now();
    this.recent = [...this.recent.filter(t => now - t < 15000), now];
    if (this.recent.length > 3) this.setState({ gaveUp: true });
    else this.setState(s => ({ failed: false, round: s.round + 1 }));
  }
  render() {
    if (this.state.gaveUp) return <ErrorNote action={t("새로고침")} onRetry={() => window.location.reload()}>{t("배틀 화면을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.")}</ErrorNote>;
    if (this.state.failed) return <Loader />;
    return <React.Fragment key={this.state.round}>{this.props.children}</React.Fragment>;
  }
}

/* 저장한 팀: 팀 이름과 규정, 그리고 여섯을 그림으로(DESIGN.md "Where a Pokémon stands": 파티 목록은 이름 줄이 아니라 그림). 고른 팀은 이름이
   굵어지고 그 아래 2px 줄이 시작 쪽에서 그어진다(battle.css). */
function TeamRows({ teams, value, onChange, res }) {
  return <div className="stack bt-teams" role="radiogroup" aria-label={t("팀")}>
    {teams.map(team => {
      const on = team.id === value;
      const reg = REGULATIONS[team.regulationId] || team.regulationId;
      const said = `${team.name}, ${reg}, ${team.members.map(m => res.text.pokedex[m.pokemonId] || m.pokemonName).join(sep())}`;
      return <label key={team.id} className={"bt-team pn" + (on ? " on" : "")}>
        <input type="radio" className="sr-only" name="battle-team" checked={on} onChange={() => onChange(team.id)} aria-label={said} />
        <span className="bt-team-head"><b className="t15">{team.name}</b><span className="t12 reg dim">{reg}</span>{on && <Icon n="check" size={20} />}</span>
        <span className="bt-team-six" aria-hidden="true">{team.members.map((m, i) => <span key={i} className="stand"><i className="floor" /><Mon src={spriteUrl(m.pokemonName)} loading="lazy" onError={onSpriteError()} /></span>)}</span>
      </label>;
    })}
  </div>;
}

/* a random party (a random battle): chosen like a team, drawn by the battle function when the battle opens */
const RANDOM = "random:";
const randomTeams = regs => regs.map(reg => ({ id: RANDOM + reg, get name() { return t("랜덤 파티"); }, regulationId: reg, members: [], random: true }));
const sendTeam = (team, res) => (team.random ? "random" : showdownTeam(team, res.detail));
// the party a rematch brings: the saved team played with, as it is saved now, or a random party drawn again (also when the team is gone)
function rematchTeam(teamId, regulation, res) {
  const saved = teamId && !String(teamId).startsWith(RANDOM) ? readSavedTeams().find(t => t.id === teamId && t.regulationId === regulation) : null;
  return saved ? { id: saved.id, send: showdownTeam(saved, res.detail) } : { id: RANDOM + regulation, send: "random" };
}

/* the parties, in the sheet our strip opens (2026-11-18, the owner's draft B, the user: "레귤레이션 같이 앞으로 계속 쌓일 수밖에 없는
   것들은 구조적으로 해결해줘"): the rules are a list, one row each with how many teams are saved for it, so a new rule is one more row
   and never a wider row of buttons; under it the parties of the chosen rule, the random party first, then the saved teams. A room's
   joiner has the room's rule alone, so no rule is asked. Choosing a party closes the sheet; choosing a rule keeps it open on that
   rule's parties, its random party chosen unless the team chosen already plays it. */
function PartyPick({ teams, teamId, setTeamId, res, onDone }) {
  const team = teams.find(t => t.id === teamId);
  const regs = teams.filter(t => t.random).map(t => t.regulationId);
  const reg = team?.regulationId || regs[0];
  const saved = teams.filter(t => !t.random && t.regulationId === reg);
  const pick = id => { setTeamId(id); onDone?.(); };
  return <div className="stack bt-partypick">
    {regs.length > 1 && <Question id="bt-reg" label={t("규정")} group>
      <OptionRows name="bt-reg" value={reg} onChange={r => { if (r !== reg) setTeamId(RANDOM + r); }}
        options={regs.map(r => { const n = teams.filter(t => !t.random && t.regulationId === r).length; return { value: r, title: t("{0} 규정", [REGULATIONS[r] || r]), line: n ? t("저장한 팀 {0}개", [n]) : t("저장한 팀 없음") }; })} />
    </Question>}
    <Question id="bt-party" label={regs.length > 1 ? t("{0} 파티", [REGULATIONS[reg] || reg]) : t("파티")} group>
      <OptionRows name="battle-random" value={team?.random ? "random" : ""} onChange={() => pick(RANDOM + reg)}
        options={[{ value: "random", title: t("무작위 여섯 마리") }]} />
    </Question>
    <div className="q"><span className="q-label t12 dim">{t("저장한 팀")}</span>{saved.length ? <TeamRows teams={saved} value={teamId} onChange={pick} res={res} /> : <NoTeams />}</div>
  </div>;
}

/* the random party is always there, so a visitor with no saved team still sees a choice; under 저장한 팀 the way to make one stands
   as a key in the teams' own place (2026-11-10: a sentence and a link lay on the open ground there, and the label and the key say
   it without the sentence) */
function NoTeams() {
  return <Button href="?view=builder" className="bt-noteams">{t("팀 빌더 열기")}</Button>;
}
/* what is rarely changed, on one line that says how it stands now and opens in place (2026-12-23) */
function Fold({ title, line, children }) {
  const [open, setOpen] = useState(false);
  return <div className="bt-fold">
    <button type="button" className="pn row row--2" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <span className="row-main"><b className="t15">{title}</b><span className="t12 dim reg">{line}</span></span>
      <span className="row-value"><Icon n="chev" size={16} /></span>
    </button>
    {open && <div className="stack bt-fold-body">{children}</div>}
  </div>;
}
// the name is asked on the press, not by a key that will not press: an empty name focuses the field and says why
// the battle's language (배틀 화면의 언어), each language named in its own words; the label says both, so it is found in either
function LangQuestion({ id }) {
  const lang = useLang();
  return <Question id={id} label={t("언어 (Language)")} group>
    <Choice name={id} options={LANGS.map(([, word]) => word)} value={LANGS.find(([key]) => key === lang)?.[1]} onChange={word => setLang(LANGS.find(([, w]) => w === word)[0])} />
  </Question>;
}
// a sentinel the name field compares against; it is shown in the battle's language where it is drawn
const NAME_MISSING = "이름을 입력해 주세요."; // i18n-keep: 비교에 쓰는 표지이고, 보일 때는 t()가 말한다
const focusName = () => document.getElementById("bt-name")?.focus();

/* 배틀 전 화면(DESIGN.md "Battle", Opening and waiting, 2026-11-07 다시 설계). 배틀이 핵심이라 경기장이 주인공이다: 709에 배틀이 설
   모습 그대로의 경기장(상대의 줄, 고른 팀의 앞 포켓몬과 상대가 선 경기장, 내 이름을 쓰는 우리 줄과 여섯)이 서고 주 행동이 그 바로
   아래. 고르는 것은 두 줄이 연다(2026-11-18, 시안 B "무대가 메뉴"): 상대의 줄은 상대, 난이도, 형식의 시트(foeSheet), 우리 파티는
   규정과 파티의 시트(PartyPick). below는 경기장 아래에 서는 것(참가하는 사람의 방 줄과 방 코드). 여는 사람과 참가하는 사람이 같은
   화면을 쓴다.
   foe는 참가하는 쪽에서 본 연 사람의 이름(없으면 foeHint를 흐리게), foeNote는 그 뒤의 흐린 말(컴퓨터의 난이도). */
function Lobby({ res, teams, teamId, setTeamId, name, setName, nameError = "", foe, foeHint = t("링크로 참가"), foeNote = "", foeWord = "", foeLead = null, doubles, foePick = null, foeSheet = null, rules = null, rulesLine = "", below = null, action, tabs, before, after, onEnter, stood = false }) {
  const team = teams.find(t => t.id === teamId);
  const random = Boolean(team?.random);
  const six = random ? [] : (team?.members || []).map(m => res.detail.pokedex[m.pokemonId]?.name || m.pokemonName);
  const leads = six.slice(0, doubles ? 2 : 1);
  const stageLabel = random ? t("경기장, 랜덤 파티는 배틀이 열리면 정해집니다.") : team ? `${t("경기장")}, ${leads.map(species => nameOf(res, species)).join(sep())}` : t("빈 경기장");
  // the sheet a strip opened: "foe" (상대, 난이도, 형식) or "party" (규정, the parties)
  const [sheet, setSheet] = useState(null);
  /* from 860 what the sheets hold stands open in a column beside the court, as 도전의 탑's side stands beside its tower (2026-11-19,
     the owner's draft A: "배틀 창의 양 옆의 여백이 의미 없이 낭비되는 것 같아"), so the court keeps its place between the two tabs; on a
     phone the strips still open them as sheets */
  const laid = !useNarrow();
  const rulesFold = rules && <Fold title={t("규칙과 언어")} line={rulesLine}>{rules}</Fold>;
  const reg = REGULATIONS[team?.regulationId] || team?.regulationId || "";
  return (
    <div className="bt-page">
      <h1 className="page-title">{t("배틀")}</h1>
      {tabs}
      {before}
      <div className="bt-lobby">
        {/* who is played is asked first and in the open: a room to open stood behind the opponent's small line on a phone (2026-12-24) */}
        {!laid && foePick && <div className="bt-foetop">{foePick}</div>}
        <div className={"bt-lobby-main" + (below ? "" : " bt-lobby-tall")}>
          {/* the court for every party (2026-11-06, the user: one look for a random party and a saved team): a random party's leads are
              not drawn yet, so our floor stands empty until they come out. The strips are the menu (2026-11-18, draft B) */}
          <LobbyArena res={res} foe={foe || foeHint} foeMuted={!foe} foeNote={foeNote} foeWord={foeWord} six={six}
            oursWord={random ? `${t("무작위 여섯 마리")}${sep()}${reg}` : ""} onFoe={foeSheet && !laid ? () => setSheet("foe") : null} onOurs={laid ? null : () => setSheet("party")}
            ours={<NameField id="bt-name" value={name} onChange={setName} onEnter={onEnter} error={nameError} />}>
            <LobbyStage stood={stood} leads={leads} doubles={doubles} random={random} foeLead={foeLead} label={`${stageLabel}${foeLead ? `, ${t("상대")} ${nameOf(res, foeLead)}` : ""}`} />
          </LobbyArena>
          {nameError && <NameError id="bt-name">{nameError === NAME_MISSING ? t("이름을 입력해 주세요.") : nameError}</NameError>}
          {below}
          {action}
          {after && <div className="bt-after">{after}</div>}
        </div>
        {laid && <div className="bt-lobby-set">
          {foePick}
          {foeSheet}
          <PartyPick teams={teams} teamId={teamId} setTeamId={setTeamId} res={res} />
          {rulesFold}
        </div>}
      </div>
      {sheet === "foe" && <Modal title={t("상대||Opponent")} onClose={() => setSheet(null)}><div className="stack bt-foepick">{foeSheet}{rulesFold}</div></Modal>}
      {sheet === "party" && <Modal title={t("파티")} onClose={() => setSheet(null)}><PartyPick teams={teams} teamId={teamId} setTeamId={setTeamId} res={res} onDone={() => setSheet(null)} /></Modal>}
    </div>
  );
}

// what the battle function refused, with the Pokémon it names in Korean (기술이 하나도 없는 포켓몬(Garchomp) → 한카리아스)
const failText = (e, res) => {
  const problem = e.problems?.[0];
  if (!problem) return e.message;
  return `${e.message} ${res ? problem.replace(/포켓몬\(([^)]+)\)/, (_, species) => `포켓몬(${nameOf(res, species)})`) : problem}`; // i18n-keep: 서버가 돌려준 문구에서 포켓몬 이름만 바꾼다
};
/* ---------- the battle with the computer (src/services/battleCpu.js): the engine and the computer run in a worker on this device ----------
   Nothing goes to the server while it is played. The battle is kept here as its input log (the seed and every choice), so it comes
   back as it was after a reload: the worker plays the log again. A new battle with the computer replaces the one kept. Once it has
   ended, its input log alone is sent to be kept for the computer to learn from (docs/db/cpu_battles.sql). */
const CPU_ROOM = "cpu";
const CPU_KEY = "ypl-battle:cpu:v1";
/* the battle is held in memory too: where the browser cannot keep it (a private window, storage full), the battle just started still
   opens, and only a reload loses it (feedback 2026-11-06: "배틀하고 싶어도 배틀 창이 안 뜬다") */
let cpuHeld = null;
function readCpuBattle() { try { return JSON.parse(localStorage.getItem(CPU_KEY) || "null") || cpuHeld; } catch { return cpuHeld; } }
function keepCpuBattle(next) { cpuHeld = next; try { localStorage.setItem(CPU_KEY, JSON.stringify(next)); } catch { /* 이 화면을 닫으면 이어서 할 수 없다 */ } }

/* the computer's worker. The lobby's 배틀 시작 starts one before its going in plays, so the engine loads while the court goes dark and the
   team preview stands as the lamps go down, not after a blank moment; the room takes it once */
/* cpuWorker imported from ./battle/workerClient.js */
let earlyWorker = null;
/* the battle it was started with, asked while the court goes dark: the room takes this answer instead of asking again, and the parties'
   pictures are taken before the team preview lights (2026-11-07, the user: the party's pictures came in a moment after the screen) */
let earlyStart = null;
/* its answer once it has come: the room opens on it in its first frame, so no empty frame stands between the screen left and the team
   preview (2026-11-24, recorded: the room's first frame was the match's empty frame while the answer was taken a second time) */
let earlyDone = null;
function startEarly(w, start) {
  earlyDone = null;
  return new Promise((resolve, reject) => {
    const clean = () => { w.removeEventListener("message", take); w.removeEventListener("error", fail); };
    const take = ({ data }) => {
      if (data.id !== 0) return;
      clean();
      if (data.ok) { earlyDone = data; resolve(data); } else reject(workerError(data));
    };
    const fail = err => { clean(); reject(workerError(err)); };
    w.addEventListener("message", take);
    w.addEventListener("error", fail);
    w.postMessage({ id: 0, type: "start", ...start });
  });
}

/* ---------- going into a battle (DESIGN.md "Battle", Going in) ----------
   The court's Pokémon are called back and its lamps go down (goIn) while what the next screen needs is read: the battle's first screen
   and both parties' pictures, decoded before it lights, so no picture comes in after the screen has (2026-11-07). The room then opens
   on what was read instead of on its loader. cap: the most the pictures may hold the page, on a slow connection. */
const primed = new Map();
export async function preloadSprites(species, cap = 2000) {
  const urls = [...new Set(species.filter(Boolean).map(s => spriteUrl(s)))];
  const all = Promise.all(urls.map(url => { const img = new Image(); img.src = url; return img.decode().catch(() => {}); }));
  await Promise.race([all, new Promise(resolve => setTimeout(resolve, cap))]);
}
// the species a team preview shows: our party from the request, and both sides' as the preview lines name them
const partySpecies = (row, view) => [
  ...(view?.request?.side?.pokemon || []).map(p => String(p.details).split(", ")[0]),
  ...[...String(row?.spectator_log || "").matchAll(/^\|poke\|p[12]\|([^,|]+)/gm)].map(m => m[1]),
];
export async function enterBattle(id, dark) {
  // a watcher going into a run's next game has no seat there: the row is all it reads
  const ready = Promise.all([readBattleRow(id), readSeat(id) ? viewBattle(id) : null]).then(async ([row, view]) => {
    await preloadSprites(partySpecies(row, view));
    return { row, view };
  });
  const [, got] = await Promise.all([dark, ready]);
  primed.set(id, got);
}
/* the Pokémon of the court a key was pressed on are called back (goIn), and the rest of that screen leaves (260, ease-in) at once:
   what stays is the court, lit, in its own frame, the key pressed (busy in its dock) and a match's
   head, whose words switch by tone on the next screen (2026-11-24, recorded: a rematch flipped 종료 to 선출 중 and dropped the turn's
   figure in one frame). The head's figure leaves with the rest. A refusal stands it all up again (standUp) */
let dimmed = [];
const KEEP = ".bt-arena, .tw-hall, .dock, .bt-head";
const leavers = (el, keep = KEEP) => [...el.children].flatMap(c => (c.matches(keep) ? [] : c.querySelector(keep) ? leavers(c, keep) : [c]));
// the head of the match a key was pressed on stays for the next one, which switches its words by tone instead of lighting it anew
let headStays = false;
/* court false: the court stands lit as it is and the tower comes up over it (a watcher following a run into its next game, as the
   player goes from the break: 2026-11-24, the owner: "관전에서는 여전히 탑 진입 애니메이션이 옛날 것") */
export const goingIn = (scope, court = true) => {
  const page = document.querySelector(scope)?.closest(".bt-page");
  headStays = Boolean(page?.classList.contains("bt-match"));
  /* a run's break already stands the tower in the stage's place (Streak.jsx BreakTower): the camera goes on from there into the door,
     so the break stays and the game it covers is never shown again (2026-11-24, recorded: the tower vanished at 250, the ended court
     came back to call its Pokémon to their balls, and the walk in through the door played unseen under it) */
  const hall = document.querySelector(`${scope} .bt-stagebox .streak-break .tw-hall`);
  if (page) dimmed = goOut([...leavers(page, hall ? `${KEEP}, .streak-break` : KEEP), ...page.querySelectorAll(".bt-head .bt-win")]);
  if (hall) return Promise.resolve();
  /* going in from a page scrolled past its stage (a phone choosing a 연승 도전 swap, a rematch under the result) comes back to the
     stage first, so the court is seen going dark and the floor called on it (2026-11-09) */
  const stage = document.querySelector(`${scope} .bs-stage`);
  if (stage && stage.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  return court ? goIn(stage).catch(() => {}) : Promise.resolve();
};
export const standUp = () => {
  dimmed.forEach(a => a.cancel()); dimmed = []; headStays = false; leftBehind(); dropCourt();
  // the Pokémon called back stand on it again (2026-12-24: a refused start left the lobby's court empty until the page was left)
  standBack(document.querySelector("#ypl-main .bs-stage"));
};
/* the screen being left goes all the way out (260) the moment before the next one takes its place, so the change is a fade and a
   light, never the screen vanishing in one frame (2026-11-09, measured by recording every frame of a battle: going in and a rematch
   each removed the .382 screen at once). On a phone the site's bars leave with it, the battle being the one screen without them
   (2026-11-24: they vanished in one frame). The next screen cancels it as it lights (useMatchLit), and so does a refusal; if no
   battle screen comes, it lets go by itself. A match's head stays to the swap, and on into the next match (headStays) */
let leaving = [];
export const leftBehind = () => { leaving.forEach(a => a.cancel()); leaving = []; };
export async function leaveNow() {
  if (reduced()) return;
  leftBehind();
  const main = document.getElementById("ypl-main");
  /* what stays to the swap: a match's head (the battle's bar: it goes on into the next match, or gives its place to the site's bars
     going back), and the court, whose picture goes on to the next screen's court (court.js) */
  holdCourt();
  const going = main?.querySelector(".bt-match .bt-head") ? leavers(main, ".bt-head") : [...(main?.children || [])];
  const bars = desktop() || main?.classList.contains("page--battle") ? [] : [...document.querySelectorAll(".topbar, .tabbar")];
  leaving = goOut([...going, ...bars]);
  await Promise.all(leaving.map(a => a.finished.catch(() => {})));
  setTimeout(leftBehind, 2000);
}
function CpuRoom({ res, say, go, onLeave, onRestart }) {
  // a battle gone into from the lobby or a rematch opens on its answer already taken (earlyDone), not on the match's empty frame
  const [state, setState] = useState(() => (earlyWorker && earlyDone ? { row: earlyDone.row, view: earlyDone.view } : null));
  const [error, setError] = useState(null);
  const worker = useRef(null);
  useEffect(() => {
    const kept = readCpuBattle();
    if (!kept?.start && !kept?.inputLog) { setError({ none: true }); return undefined; }
    const early = earlyWorker ? earlyStart : null;
    const take = data => {
      const now = readCpuBattle() || {};
      const same = now.inputLog === data.inputLog;
      const kept = { teamId: now.teamId, level: now.level ?? now.start?.level, regulation: data.row.regulation, createdAt: data.row.created_at, endedBy: data.row.ended_by === "forfeit" ? "forfeit" : null, status: data.row.status, inputLog: data.inputLog, recorded: same && now.recorded, replayId: same ? now.replayId : undefined };
      keepCpuBattle(kept);
      setState({ row: data.row, view: data.view });
      if (kept.status === "ended" && !kept.recorded) {
        recordCpuBattle(kept.inputLog, kept.level).then(({ recorded, id }) => {
          if (recorded && readCpuBattle()?.inputLog === kept.inputLog) keepCpuBattle({ ...readCpuBattle(), recorded: true, replayId: id });
        }, () => {});
      }
    };
    const client = attachBattleWorker({
      worker: earlyWorker,
      onData: take,
      onError: setError,
    });
    earlyWorker = null;
    earlyStart = null;
    earlyDone = null;
    worker.current = client;
    const { ask } = client;
    (kept.inputLog ? ask("resume", { inputLog: kept.inputLog, regulation: kept.regulation, createdAt: kept.createdAt, endedBy: kept.endedBy, level: kept.level })
      : early ? early.then(data => { take(data); return data.view; }) : ask("start", kept.start))
      .catch(e => setError({ message: failText(e, res), refused: e.refused }));
    return () => { client.terminate(); worker.current = null; };
  }, []);
  const api = useMemo(() => ({
    choose: (_, choice) => worker.current.ask("choose", { choice }),
    forfeit: () => worker.current.ask("forfeit"),
  }), []);
  /* 다시하기: a new battle with the computer at once, the same name, rule and format, the same saved team (a random party drawn
     again) and a new party for the computer, which is always drawn when a battle starts */
  /* it goes in as the lobby's 배틀 시작 does (DESIGN.md "Battle", Going in): the finished court's Pokémon are called back and its lamps
     go down while the next battle is drawn on a worker started on the press and its pictures are taken, so the team preview lights
     straight after, with no blank page and no loader between (2026-11-08, the user: it cut to the team preview with no animation) */
  const rematch = async () => {
    const kept = readCpuBattle() || {};
    const doubles = isDoubles(state.row.format_id);
    const team = rematchTeam(kept.teamId, state.row.regulation, res);
    const next = { regulation: state.row.regulation, battleFormat: doubles ? "doubles" : "singles", inverse: isInverse(state.row.format_id), name: state.row.p1_name, team: team.send, level: kept.level };
    earlyWorker?.terminate();
    earlyWorker = cpuWorker();
    earlyStart = startEarly(earlyWorker, next);
    const dark = goingIn(".bt-main");
    try {
      await Promise.all([dark, earlyStart.then(d => preloadSprites(partySpecies(d.row, d.view)))]);
    } catch (e) {
      earlyWorker?.terminate(); earlyWorker = null; earlyStart = null; earlyDone = null;
      await dark; standUp();
      say?.(failText(e, res));
      return;
    }
    keepCpuBattle({ start: next, teamId: team.id });
    await leaveNow();
    onRestart();
  };
  if (error?.none) return <ErrorNote action={t("배틀 화면으로")} onRetry={onLeave}>{t("진행 중인 컴퓨터와의 배틀이 없습니다. 배틀 화면에서 새로 시작해 주세요.")}</ErrorNote>;
  // a battle is kept as its input log, so trying again takes it up where it stopped; a refusal would only be refused again
  if (error?.refused) return <ErrorNote action={t("배틀 화면으로")} onRetry={onLeave}>{error.message}</ErrorNote>;
  if (error) return <ErrorNote onRetry={onRestart} onBack={onLeave} back={t("배틀 화면으로")}>{error.message}</ErrorNote>;
  /* 리플레이 공유: the battle's record on the server is its replay's address. It is sent when the battle ends; one that has not gone
     yet (offline, or the site taking too many) is sent now. A recorded battle from before the address was kept is sent again,
     which the server takes as the same row and answers with its id */
  const replayId = async () => {
    const kept = readCpuBattle() || {};
    if (kept.replayId) return kept.replayId;
    const { recorded, id } = await recordCpuBattle(kept.inputLog, kept.level);
    if (!recorded || !id) throw new Error(t("지금은 리플레이를 만들 수 없습니다. 잠시 뒤 다시 시도해 주세요."));
    if (readCpuBattle()?.inputLog === kept.inputLog) keepCpuBattle({ ...readCpuBattle(), recorded: true, replayId: id });
    return id;
  };
  if (!state) return <MatchWait />;
  return <Arena row={state.row} view={state.view} seat={{ side: "p1" }} res={res} onView={view => setState(s => ({ ...s, view }))} go={go} say={say} api={api} onLeave={onLeave} onRematch={rematch} replayId={replayId} />;
}

/* a shared replay of a battle with the computer (?view=battle&replay=…): read from the server, watched as any finished battle is */
function CpuReplay({ id, res, say, go, onLeave, start }) {
  const [row, setRow] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let on = true;
    readCpuReplay(id).then(r => on && setRow(r), e => on && setError(failText(e, res)));
    return () => { on = false; };
  }, [id]);
  if (error) return <ErrorNote action={t("배틀 화면으로")} onRetry={onLeave}>{error}</ErrorNote>;
  if (!row) return <MatchWait />;
  return <Arena row={row} seat={null} res={res} go={go} say={say} start={start} onLeave={onLeave} />;
}

/* ---------- rooms: open and code rooms stand as one list, newest first. An open room is joined at once; a code room's join screen
   asks for its four digits (2026-11-07, the user: no separate code field, a code room asks when it is pressed) ---------- */
/* the rooms waiting for someone, read again every 15 seconds while the page is in view (a room fills or opens while it stands);
   null until the first read, false when it failed (a list once read stays through a later failed read); again reads it afresh */
function useRooms() {
  const [rooms, setRooms] = useState(null);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let on = true;
    const load = () => listOpenRooms().then(list => on && setRooms(list), () => on && setRooms(r => (Array.isArray(r) ? r : false)));
    load();
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 15000);
    return () => { on = false; clearInterval(t); };
  }, [asked]);
  return [rooms, () => { setRooms(null); setAsked(n => n + 1); }];
}

/* 방 목록 (DESIGN.md "Battle", The rooms, 2026-11-07): every room waiting for someone, on a page of its own beside 배틀 열기, built
   for many rooms at once. The counts first (기다리는 방, 공개, 비밀), then the search by the opener's name with 방 만들기 beside it,
   the filters (규정, 형식, 종류) on one line, and the rooms as rows, newest first, three to a line on a wide screen, 30 a page.
   Pressing a room goes in; a secret one asks its code there. */
const HALL_PAGE = 30;
const ALL = "all";
const HALL_RULES = [liveRow(ALL, () => t("전체")), ...Object.entries(REGULATIONS)];
const HALL_FORMATS = [liveRow(ALL, () => t("전체")), liveRow("singles", () => t("싱글")), liveRow("doubles", () => t("더블"))];
const HALL_KINDS = [liveRow(ALL, () => t("전체")), liveRow("open", () => t("공개")), liveRow("code", () => t("비밀"))];
const ago = (at, now) => { const m = Math.floor((now - Date.parse(at || "")) / 60000); return !(m >= 1) ? t("방금") : t("{0}분 전", [m]); };
function RoomHall({ rooms, onOpen, onMake, onRetry }) {
  const [q, setQ] = useState("");
  const [rule, setRule] = useState(ALL);
  const [format, setFormat] = useState(ALL);
  const [kind, setKind] = useState(ALL);
  const [page, setPage] = useState(1);
  const now = useNow(true);
  const all = rooms || [];
  const word = q.trim().toLowerCase();
  const list = all.filter(r => (rule === ALL || r.regulation === rule) && (format === ALL || (format === "doubles") === isDoubles(r.format_id))
    && (kind === ALL || r.room === kind) && (!word || String(r.p1_name || "").toLowerCase().includes(word)));
  const pages = Math.max(1, Math.ceil(list.length / HALL_PAGE));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * HALL_PAGE, cur * HALL_PAGE);
  // a filter or a search starts the list from its first page
  const pick = set => v => { set(v); setPage(1); };
  const count = n => (rooms ? String(n) : null);
  if (rooms === false) return <ErrorNote action={t("다시 불러오기")} onRetry={onRetry}>{t("방 목록을 불러오지 못했습니다.")}</ErrorNote>;
  // nothing waiting: the one thing to do, not three zeros and two rows of filters over an empty list (2026-12-23)
  if (rooms && !rooms.length) return <Empty title={t("기다리는 방이 없습니다.")}><Button variant="main" icon="plus" onClick={onMake}>{t("방 만들기")}</Button></Empty>;
  return <>
    <div className="stack bt-hall-counts">
      <Counter label={t("기다리는 방")} value={count(all.length)} lamp={all.length > 0 ? "sig" : undefined} />
      <Counter label={t("공개 방")} value={count(all.filter(r => r.room === "open").length)} />
      <SpecRow label={t("비밀 방")} value={rooms ? String(all.filter(r => r.room === "code").length) : "-"} />
    </div>
    <div className="stack bt-hall-tools"><ListSearch q={q} setQ={pick(setQ)} placeholder={t("방을 연 사람")} count={list.length} /><Button variant="main" icon="plus" onClick={onMake}>{t("방 만들기")}</Button></div>
    <div className="bt-hall-filters">
      {[[t("규정"), rule, setRule, HALL_RULES], [t("형식"), format, setFormat, HALL_FORMATS], [t("종류"), kind, setKind, HALL_KINDS]].map(([label, value, set, options]) =>
        <span key={label} className="bt-hall-filter"><span className="t12 dim" aria-hidden="true">{label}</span><Chips value={value} onChange={pick(set)} label={label} options={options} /></span>)}
    </div>
    {!rooms ? <Loader />
      : !list.length ? <Empty title={t("조건에 맞는 방이 없습니다.")} desc={t("검색어나 조건을 바꿔 보세요.")} />
      : <div className="stack bt-hall-list">
        {shown.map(r => { const secret = r.room === "code";
          return <Row key={r.id} title={t("{0}의 방", [r.p1_name])} line={`${REGULATIONS[r.regulation] || ""} ${formatWord(r.format_id)}, ${ago(r.created_at, now)}`}
            value={<span className={"bt-hall-kind t12" + (secret ? "" : " dim")}>{secret && <Icon n="lock" size={16} />}{secret ? t("비밀") : t("공개")}</span>}
            onClick={() => onOpen(r.id)} label={(secret ? t("{0}의 비밀 방에 참가", [r.p1_name]) : t("{0}의 공개 방에 참가", [r.p1_name]))} />; })}
      </div>}
    {/* in its own box, so a turned page lights the list just before it, as the board's pager does */}
    <div><Pager page={cur} pages={pages} onGo={setPage} /></div>
  </>;
}

/* 상대: 컴퓨터(이 기기에서 바로, 난이도는 폴리곤, 폴리곤2, 폴리곤Z) 또는 방 만들기. 방은 하나의 선택이고, 공개 방(열린 방 목록에 선다)인지 비밀 방(숫자 4자리를 알려 준
   사람만)인지는 그 아래에서 고른다(2026-11-06, 따로 선 공개 방과 코드 방을 하나로). 두 방 모두 링크로도 들어온다. */
const OPPONENTS = [liveRow("cpu", () => t("컴퓨터")), liveRow("room", () => t("방 만들기"))];
const ROOMS = [liveRow("open", () => t("공개 방||Public room"), () => t("누구나 참가")), liveRow("code", () => t("비밀 방||Private room"), () => t("코드로 참가"))];
/* the battle page: 배틀 열기 (the lobby), 연승 도전 (docs/BATTLE_STREAK.md), 방 목록 (every room waiting), 중계 (every battle
   being played, battle/Live.jsx) and 기록 (this device's battles, battle/Replay.jsx; 2026-11-10, the user: "배틀 기록이 배틀 열기
   아래 끝도 없이 쌓이는데 ... 중계 옆의 별도 탭으로") as page tabs; the tab is kept in the address (&tab=streak, &tab=rooms, &tab=live,
   &tab=mine) */
const BATTLE_TABS = ["open", "streak", "rooms", "live", "mine"];
function BattleOpen({ res, onOpen, go, preset, admin = false }) {
  /* it lights as a page does when it comes, and lets go of the battle's going out (2026-11-09: going back from a battle, and the
     first load, swapped to it in one frame) */
  useLayoutEffect(() => {
    const main = document.getElementById("ypl-main");
    // back from a battle on a phone the site's bars come back with the page, by light, never in one frame (2026-11-24)
    const back = main?.classList.contains("page--battle");
    main?.classList.remove("page--battle");
    leftBehind();
    // only the lobby has a court for the picture to land on; under any other tab it goes out as the page lights
    if (tab === "open") landCourt("#ypl-main .bt-lobby-arena > .bs-stage"); else dropCourt();
    light(main);
    if (back && !desktop()) place([...document.querySelectorAll(".topbar, .tabbar")]);
  }, []);
  const [tab, setTab] = useState(() => { const asked = new URLSearchParams(window.location.search).get("tab"); return BATTLE_TABS.includes(asked) ? asked : "open"; });
  const [challengeMode, setChallengeMode] = useState(() => (admin && new URLSearchParams(window.location.search).get("mode") === "tournament" ? "tournament" : "tower"));
  useEffect(() => {
    if (!admin && challengeMode === "tournament") setChallengeMode("tower");
    else if (admin && new URLSearchParams(window.location.search).get("mode") === "tournament") setChallengeMode("tournament");
  }, [admin, challengeMode]);
  useEffect(() => {
    const syncOpen = () => {
      const p = new URLSearchParams(window.location.search);
      const asked = p.get("tab");
      setTab(BATTLE_TABS.includes(asked) ? asked : "open");
      setChallengeMode(admin && p.get("mode") === "tournament" ? "tournament" : "tower");
    };
    popHandlers.add(syncOpen);
    return () => { popHandlers.delete(syncOpen); };
  }, [admin]);
  const [rooms, rereadRooms] = useRooms();
  const [live, rereadLive] = useLiveBoards();
  // 방 만들기 on the list opens the lobby with 방 만들기 chosen as the opponent
  const [firstFoe, setFirstFoe] = useState(null);
  // the lobby once seen: coming back to it from another tab, its Pokémon stand where they stood
  const lobbySeen = useRef(false);
  useEffect(() => { if (tab === "open") lobbySeen.current = true; }, [tab]);
  const changeTab = t => {
    if (t === tab) return;
    passOn([...document.querySelectorAll("#ypl-main .bt-page > .bt-tabs ~ *")], () => { flushSync(() => { setTab(t); if (t !== "open") setFirstFoe(null); }); replaceQueryParams({ tab: t !== "open" ? t : null }); });
  };
  const changeChallengeMode = next => {
    setChallengeMode(next);
    replaceQueryParams({ mode: next === "tournament" ? "tournament" : null });
  };
  const tabs = <div className="bt-tabs"><TabsLine value={tab} onChange={changeTab} label={t("배틀 화면")} options={[["open", t("배틀 열기")], ["streak", t("도전")], ["rooms", rooms?.length ? `${t("방 목록")} ${rooms.length}` : t("방 목록")], ["live", live?.length ? `${t("관전")} ${live.length}` : t("관전")], ["mine", t("기록")]]} /></div>;
  /* 월드 토너먼트 is the operators' until it opens, so the choice is drawn for them alone (2026-12-24, the owner's pick: for a visitor a locked
     half took a whole line and pushed the challenge down). It opens to everyone by taking admin off here and at the tab below */
  const challengeSegment = admin && (
    <div className="wt-seg">
      <Segmented
        value={challengeMode}
        onChange={changeChallengeMode}
        options={[
          ["tower", t("도전의 탑")],
          ["tournament", t("월드 토너먼트")],
        ]}
        ariaLabel={t("도전 모드")}
      />
    </div>
  );
  if (tab === "live") return <div className="bt-page"><h1 className="page-title">{t("배틀")}</h1>{tabs}<LiveHall res={res} rows={live} onOpen={onOpen} onRetry={rereadLive} /></div>;
  if (tab === "mine") return <div className="bt-page"><h1 className="page-title">{t("배틀")}</h1>{tabs}<BattleLists onOpen={onOpen} /></div>;
  if (tab === "streak") return admin && challengeMode === "tournament" ? <WorldTournamentOpen res={res} onOpen={onOpen} go={go} tabs={tabs} segment={challengeSegment} /> : <StreakOpen res={res} onOpen={onOpen} go={go} tabs={tabs} segment={challengeSegment} enter={enterBattle} goingIn={goingIn} standUp={standUp} leaveNow={leaveNow} />;
  return tab === "rooms"
    ? <div className="bt-page"><h1 className="page-title">{t("배틀")}</h1>{tabs}<RoomHall rooms={rooms} onOpen={onOpen} onMake={() => { setFirstFoe("room"); changeTab("open"); }} onRetry={rereadRooms} /></div>
    : <BattleSetup res={res} onOpen={onOpen} preset={preset} tabs={tabs} firstFoe={firstFoe} stood={lobbySeen.current} />;
}
// what the lobby was last set to: another tab, or a battle and back, finds it as it was left (2026-12-27)
let lobbyKept = {};
function BattleSetup({ res, onOpen, preset, tabs, firstFoe, stood }) {
  const teams = useMemo(() => [...readSavedTeams().filter(team => REGULATIONS[team.regulationId]), ...randomTeams(Object.keys(REGULATIONS))], []);
  const [name, setName] = useBattleName();
  const [nameError, setNameError] = useState("");
  // the name starts filled: the account's trainer name when this device has none of its own yet
  const account = useAccount();
  useEffect(() => { if (account?.status === "approved" && account.requested_name) setName(n => n || account.requested_name); }, [account?.status]);
  const [format, setFormat] = useState(lobbyKept.format || "singles");
  const [inverse, setInverse] = useState(lobbyKept.inverse || false);
  const [foe, setFoe] = useState(firstFoe || lobbyKept.foe || "cpu");
  const [room, setRoom] = useState(lobbyKept.room || "open");
  const [level, setLevel] = useState(lobbyKept.level ?? DEFAULT_LEVEL);
  const saved = readCpuBattle();
  // the team builder's 이 팀으로 배틀 opens here with its team chosen
  const [teamId, setTeamId] = useState(([preset, lobbyKept.teamId].find(id => teams.some(t => t.id === id)) ?? teams[0]?.id) || "");
  useEffect(() => { lobbyKept = { format, inverse, foe, room, level, teamId }; });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const team = teams.find(t => t.id === teamId);
  const submit = async () => {
    if (busy || !team) return;
    // a battle with the computer is played on this device and never asks for a name (it plays as 나); a room is seen by others
    if (!name.trim() && foe !== "cpu") { setNameError(NAME_MISSING); focusName(); return; }
    const me = name.trim() || "나"; // i18n-keep: 기록에 남는 이름이고, 보일 때는 trainerName이 말한다
    if (foe === "cpu") {
      if (saved?.status === "active" && !(await siteConfirm({ title: t("새 배틀을 시작할까요?"), body: t("진행 중인 컴퓨터와의 배틀은 남지 않습니다."), confirmLabel: t("새로 시작"), danger: true }))) return;
      if (name.trim()) saveBattleName(me);
      setBusy(true); setError("");
      earlyWorker?.terminate();
      earlyWorker = cpuWorker();
      const start = { regulation: team.regulationId, battleFormat: format, inverse, name: me, team: sendTeam(team, res), level };
      earlyStart = startEarly(earlyWorker, start);
      // going in (DESIGN.md "Battle", Going in): the court's Pokémon are called back and its lamps go down while the battle is drawn
      // and its pictures are taken, then the battle's screen lights
      const dark = goingIn(".bt-lobby-main");
      try {
        await Promise.all([dark, earlyStart.then(d => preloadSprites(partySpecies(d.row, d.view)))]);
        keepCpuBattle({ start, teamId: team.id });
        await leaveNow();
        onOpen(CPU_ROOM);
      } catch (e) {
        earlyWorker?.terminate(); earlyWorker = null; earlyStart = null; earlyDone = null;
        await dark; standUp();
        setError(failText(e, res));
        setBusy(false);
      }
      return;
    }
    setBusy(true); setError("");
    try {
      saveBattleName(me);
      // the key turns busy while the room is made; the waiting screen opens on it
      const made = await createBattle({ regulation: team.regulationId, battleFormat: format, inverse, name: me, team: sendTeam(team, res), room });
      keepOpenTeam(made.id, team.id);
      onOpen(made.id);
    } catch (e) {
      setError(failText(e, res));
      setBusy(false);
    }
  };
  const typeName = v => { setName(v); setNameError(""); };
  const roomRow = ROOMS.find(([key]) => key === room);
  return <Lobby res={res} teams={teams} teamId={teamId} setTeamId={setTeamId} name={name} setName={typeName} nameError={nameError} doubles={format === "doubles"} onEnter={submit} stood={stood}
    foe={foe === "cpu" ? t("컴퓨터") : null} foeNote={foe === "cpu" ? `${t("난이도")} ${levelOf(level).label}` : ""} foeHint={roomRow[2]} foeLead={foe === "cpu" ? levelOf(level).species : null}
    foeWord={`${FORMATS.find(([key]) => key === format)[1]}${inverse ? `, ${t("거꾸로")}` : ""}`}
    before={saved?.status === "active" && <Row className="bt-resume" title={t("컴퓨터와의 배틀")} line={`${t("난이도")} ${levelOf(saved.level ?? saved.start?.level).label}`} lamp={t("진행 중")} onClick={() => onOpen(CPU_ROOM)} label={t("컴퓨터와의 배틀 이어서 하기")} />}
    foePick={<Question id="bt-foe" label={t("상대||Opponent")} group>
      <Choice name="bt-foe" options={OPPONENTS.map(([, label]) => label)} value={OPPONENTS.find(([key]) => key === foe)[1]} onChange={label => { setFoe(OPPONENTS.find(([, l]) => l === label)[0]); setError(""); setNameError(""); }} />
    </Question>}
    foeSheet={<>
      {foe === "cpu" && <Question id="bt-level" label={t("난이도")} group>
        <Choice name="bt-level" options={LEVEL_IDS.map(id => LEVELS[id].label)} value={levelOf(level).label} onChange={label => setLevel(LEVEL_IDS.find(id => LEVELS[id].label === label))} />
      </Question>}
      {foe === "room" && <Question id="bt-room" label={t("공개||Visibility")} group>
        <Choice name="bt-room" options={ROOMS.map(([, label]) => label)} value={roomRow[1]} onChange={label => setRoom(ROOMS.find(([, l]) => l === label)[0])} />
      </Question>}
      <Question id="bt-format" label={t("형식")} group>
        <Choice name="bt-format" options={FORMATS.map(([, label]) => label)} value={FORMATS.find(([key]) => key === format)[1]} onChange={label => setFormat(FORMATS.find(([, l]) => l === label)[0])} />
      </Question>
    </>}
    rulesLine={[RULES.find(([key]) => key === inverse)[1], LANGS.find(([key]) => key === lang())?.[1]].join(sep())}
    rules={<>
      <Question id="bt-rule" label={t("규칙")} group>
        <Choice name="bt-rule" options={RULES.map(([, label]) => label)} value={RULES.find(([key]) => key === inverse)[1]} onChange={label => setInverse(RULES.find(([, l]) => l === label)[0])} />
        {inverse && <p className="t12 dim reg">{t("타입 상성이 반대로 적용됩니다.")}</p>}
      </Question>
      <LangQuestion id="bt-lang-lobby" />
    </>}
    action={<Dock toast={error ? <Toast error>{error}</Toast> : null}>
      <Button variant="main" onClick={submit} loading={busy} disabled={!team}>{foe === "cpu" ? t("배틀 시작") : t("방 만들기")}</Button>
    </Dock>}
    tabs={tabs} />;
}

/* ---------- a battle: its version is asked on battlePollDelay's rhythm, and only a change of version reads the row ----------
   A player's own view comes back with each choice; the server is asked for it again only when the engine moved since. */
function BattleRoom({ id, res, say, go, onLeave, onOpen, start, code }) {
  // a battle gone into from a key opens on what was read as the court went dark (enterBattle), not on its loader
  const [boot] = useState(() => { const got = primed.get(id) || null; primed.delete(id); return got; });
  const [row, setRow] = useState(boot?.row);
  const [view, setView] = useState(boot?.view ?? null);
  const [seat, setSeat] = useState(() => readSeat(id));
  // how many screens without a seat are watching now (battleSignal.js presence); null until the channel says
  const [watchers, setWatchers] = useState(null);
  /* the connection, said where the screen says whose choice is awaited (2026-11-16: a failed read was only tried again, so a lost
     connection looked the same as an opponent thinking, and a first read that failed left the busy cell turning for good).
     Two reads in a row must fail, so one dropped request says nothing. */
  const [lost, setLost] = useState(false);
  const fails = useRef(0);
  // undefined until read: a battle that is not there reads null, which must still count as a change (a cancelled or mistyped link)
  const version = useRef(boot?.row?.version);
  const rowRef = useRef(boot?.row);
  const viewRef = useRef(boot?.view ?? null);
  const viewRow = useRef(boot?.row ?? null); // the last row this device's view is known to be current with
  const movedAt = useRef(Date.now());
  const show = useCallback(next => { viewRef.current = next; movedAt.current = Date.now(); setView(next); }, []);
  /* a view comes from the poll and from our own choice. A poll's view that set out before a newer one, or while a choice was
     on its way, may be older than the choice's answer: it is dropped, and the version is left unread so the next tick reads again */
  const order = useRef({ n: 0, busy: 0 });
  // this device finds the battle again on the battle page (이 기기의 배틀), played or watched
  useEffect(() => { rememberBattle(id); }, [id]);
  /* hint: a signal said the battle moved (battleSignal.js). When the engine ran, a seat asks its own view at once, beside the row,
     instead of after it; not for a version its view already is (its own choice, answered with that view), nor while a choice is on
     its way. That view is used only if it is of the row's version or later; otherwise (the battle moved again meanwhile) it is asked again. */
  const refresh = useCallback(async (hint = null) => {
    const early = hint?.moved && readSeat(id) && rowRef.current?.status === "active" && !order.current.busy
      && (hint.version == null || viewRef.current?.version !== hint.version)
      ? { n: ++order.current.n, view: viewBattle(id).catch(() => null) } : null;
    const next = await readBattleRow(id);
    // the clock of the decision it waits on (docs/db/battle_timer.sql), read with the row; none before that SQL runs, and none unless active
    if (next) { if (next.status === "active") next.deadline_at ??= null; else { delete next.deadline_at; delete next.paused_left; } }
    const needStreakSettle = next?.kind === "streak" && next.status === "ended" && readSeat(id) && typeof readSeat(id)?.won !== "boolean";
    if (!needStreakSettle) {
      rowRef.current = next;
      setRow(next);
    }
    if (next && readSeat(id) && next.status !== "waiting") {
      if (!playerViewIsCurrent(viewRef.current, viewRow.current, next) || needStreakSettle) {
        const n = early ? early.n : ++order.current.n;
        try {
          let fresh = early ? await early.view : null;
          if (!fresh || fresh.version < next.version) fresh = await viewBattle(id);
          if (needStreakSettle) {
            rowRef.current = next;
            setRow(next);
            show(fresh);
          } else {
            if (n !== order.current.n || order.current.busy) return;
            show(fresh);
          }
        } catch (e) {
          if (needStreakSettle) { rowRef.current = next; setRow(next); }
          if (e.status !== 403) throw e;
          // the seat moved to another device (the same player came in again there): this one watches
          forgetSeat(id); setSeat(null); show(null);
        }
      }
      viewRow.current = next;
    }
    version.current = next?.version ?? null; // only once all of it was read, so a failed or dropped read is tried again
  }, [id, show]);
  const api = useMemo(() => {
    const act = run => async (...args) => {
      const o = order.current;
      o.n += 1; o.busy += 1;
      try { return await run(...args); } finally { o.busy -= 1; o.n += 1; }
    };
    /* a refusal because the battle moved on (the request answered is old, or the battle ended) brings the screen up to date at once,
       so the new choices or the result stand there instead of the old keys waiting for the next poll. So does an answer lost on the
       way (status 0): the server may have taken the choice all the same */
    const catchUp = run => async (...args) => {
      try { return await run(...args); }
      catch (e) {
        if (e.status === 409 || e.status === 0) refresh().catch(() => {});
        throw e;
      }
    };
    // timeout must be here too: without it the waiting player's screen never tells the server the other's clock ran out
    return { choose: catchUp(act(chooseInBattle)), forfeit: catchUp(act(forfeitBattle)), timeout: act(claimTimeout) };
  }, [id, show, refresh]);
  useEffect(() => {
    let stopped = false, busy = false, timer = null, queued = null;
    /* hint: a signal from the server (battleSignal.js) that the battle moved. It reads at once what a poll would read once it
       noticed; a signal that comes while a read is on its way is kept and read right after it. While the signal is heard the polls slow to 6 s
       (battlePollDelay live); when it is not, they run as before. */
    const tick = async (hint = null) => {
      if (busy) { if (hint) queued = { version: null, moved: Boolean(queued?.moved || hint.moved) }; return; }
      busy = true;
      clearTimeout(timer);
      try {
        // a player in a live battle keeps asking from a background tab too, so the tab's title can say when it is their turn
        if (document.visibilityState === "visible" || (rowRef.current?.status === "active" && readSeat(id))) {
          if (hint) { if (hint.version == null || hint.version !== version.current) { await refresh(hint); movedAt.current = Date.now(); } }
          // a finished official battle waits for its bracket line, which the server writes without moving the version
          else if (rowRef.current?.status === "ended") await refresh();
          else if ((await readBattleVersion(id)) !== version.current) { await refresh(); movedAt.current = Date.now(); }
        }
        fails.current = 0; setLost(false);
      } catch { if (++fails.current >= 2 || !navigator.onLine) setLost(true); /* 다음 차례에 다시 읽는다 */ }
      busy = false;
      if (stopped) return;
      if (queued) { const again = queued; queued = null; void tick(again); return; }
      if (rowRef.current?.status === "waiting") void takeNewBuild();
      // a read that failed is asked again in a second, so a lost connection is said within two and not after two slow polls
      const delay = fails.current === 1 ? 1000 : battlePollDelay(rowRef.current, Date.now() - movedAt.current, Boolean(readSeat(id)), signal.live());
      if (delay != null) timer = setTimeout(tick, delay);
      else signal.stop(); // the battle will not change again: nothing more to hear
    };
    const signal = watchBattleSignal(id, hint => { if (!stopped) void tick(hint); }, { watcher: !readSeat(id), onWatchers: n => { if (!stopped) setWatchers(n); } });
    /* a battle page can stay open for an hour: when a newer build is out it takes it, at a moment that loses nothing (the tab coming
       back into view, or while it only waits for an opponent); the room is read again from the server, as any reload does */
    const takeNewBuild = force => checkBuild(force).then(newer => { if (newer && !stopped) window.location.reload(); });
    const onVisible = () => { if (document.visibilityState === "visible") { void takeNewBuild(true); void tick(); } };
    document.addEventListener("visibilitychange", onVisible);
    // the browser knows at once when the device goes off the network and comes back
    const onOffline = () => setLost(true), onOnline = () => void tick();
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    void tick();
    return () => { stopped = true; clearTimeout(timer); signal.stop(); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("offline", onOffline); window.removeEventListener("online", onOnline); };
  }, [id, refresh]);
  /* while this seat owes a choice and its player thinks, the battle function is kept warm (warmBattle), so the choice lands on a
     worker that is already up. Every 10 seconds from each new request, only while the page is in view. */
  const owes = Boolean(seat && row?.status === "active" && view?.request && !view.request.wait && !view.chosen);
  useEffect(() => {
    if (!owes) return undefined;
    const timer = setInterval(() => { if (document.visibilityState === "visible") void warmBattle(id); }, 10_000);
    return () => clearInterval(timer);
  }, [owes, id, view]);

  useEffect(() => {
    if ((row === undefined && lost) || row === null || row?.status === "waiting") towerDrop(true);
  }, [row, lost]);
  if (row === undefined) return lost ? <ErrorNote onRetry={() => window.location.reload()}>{t("연결이 끊겼습니다. 연결을 확인하고 다시 시도해 주세요.")}</ErrorNote> : <MatchWait />;
  if (row === null) return <Empty title={t("배틀을 찾을 수 없습니다.")} desc={t("링크가 맞는지 확인해 주세요.")}><Button variant="second" onClick={onLeave}>{t("배틀로 돌아가기")}</Button></Empty>;
  // a code room's link carries its code, so the one who opens it comes straight in
  const share = async () => { const how = await shareLink({ view: "battle", id, ...(seat?.code ? { code: seat.code } : {}) }, t("YPL 배틀")); if (how === "copied") say?.(t("링크를 복사했습니다.")); };
  if (row.status === "waiting") {
    const cancel = async () => {
      if (!(await siteConfirm({ title: t("대기를 취소할까요?"), body: t("아직 아무도 참가하지 않아 남는 기록이 없습니다."), confirmLabel: t("대기 취소"), danger: true }))) return;
      try { await cancelBattle(id); say?.(t("대기를 취소했습니다.")); onLeave(); }
      catch (e) { say?.(e.message); refresh(); }
    };
    /* only the opener waits (a room's opener is always p1): a joiner's seat stands a moment over the row still read as waiting, and
       the screen it pressed 참가 on stays, its key busy, until the battle has started (DESIGN.md "Battle", Going in) */
    if (seat?.side === "p1") return <Waiting row={row} res={res} team={openTeam(id)} code={seat.code} rematch={seat.rematch} onShare={share} onCancel={cancel} />;
    // an official match is entered from its own seat screen: the player's party PIN, never a builder team
    if (row.kind === "official") return <OfficialSeat res={res} eventId={row.event_id} nodeKey={row.source_node_key} onOpen={() => { setSeat(readSeat(id)); refresh(); }} />;
    return <Join row={row} res={res} code={code} onJoined={next => { setSeat(readSeat(id)); show(next); refresh(); }} onRefresh={() => refresh().catch(() => {})} />;
  }
  /* 다시하기 with a person (docs/db/battle_rematch.sql): the next battle opened, joined, or already this player's; the key is busy
     while the server answers, and the room opens on it */
  const rematch = !seat || row.kind !== "friendly" || !canRematch() ? null : async () => {
    const team = rematchTeam(openTeams()[id], row.regulation, res);
    try {
      const made = await rematchBattle(id, team.send);
      keepOpenTeam(made.id, team.id);
      // the room is made before the court goes down, so a refusal never leaves this screen dark
      await goingIn(".bt-main");
      await leaveNow();
      onOpen(made.id);
    } catch (e) { say?.(failText(e, res)); }
  };
  // a game of a 연승 도전 run ends on the run's keys: 다음 판 or 다시 도전, and 나가기 back to the 연승 도전 tab
  /* 나가기 (and 다시 도전) back to the tab: the battle screen goes out (260) before the tab lights, as the head's back key does; it
     vanished in one frame (2026-11-24, recorded) */
  const streak = seat && row.kind === "streak" ? { onOpen, onOut: async () => { await leaveNow(); onOpen(null, null, "streak"); }, enter: enterBattle, goingIn, standUp, leaveNow } : null;
  return <Arena row={row} view={view} seat={seat} res={res} onView={show} go={go} api={api} say={say} start={start} onRematch={rematch} onLeave={onLeave} streak={streak} watchers={watchers} onOpen={onOpen} lost={lost} />;
}

/* a battle screen that takes the place of the one pressed (the waiting room, the team preview) lights as a page does (DESIGN.md
   "Battle", Going in; "Motion"), not under a gate: 2026-11-07, the user found the 배틀 시작 popup made the start stutter */
// the waiting room 다시하기 opens comes from the battle itself, so it gives the site's page its margins and bars back (2026-12-24)
const useLit = () => useLayoutEffect(() => {
  const main = document.getElementById("ypl-main"), back = main?.classList.contains("page--battle");
  main?.classList.remove("page--battle");
  light(main);
  if (back && !desktop()) place([...document.querySelectorAll(".topbar, .tabbar")]);
}, []);

/* the opener waits (DESIGN.md "Battle", Opening and waiting): the lobby's screen, now set. What the opener needs stands first and
   large: a code room's four digits to read out, the time waited, and 링크 공유. Beside it (under it on a phone) the matchup with our
   name lit and the opponent's place waiting, and the court with our leads standing and a light breathing where theirs will come in.
   rematch: the room 다시하기 opened, which the other player enters by pressing 다시하기 too, so it shows no code. */
export function Waiting({ row, res, team, code, rematch = false, onShare, onCancel }) {
  useLit();
  const official = row.kind === "official";
  const doubles = isDoubles(row.format_id);
  const six = team?.random ? [] : (team?.members || []).map(m => res?.detail.pokedex[m.pokemonId]?.name || m.pokemonName);
  const leads = six.slice(0, doubles ? 2 : 1);
  const now = useNow(true);
  const since = Date.parse(row.created_at || "") || now;
  const waited = Math.max(0, Math.floor((now - since) / 1000));
  const clock = `${Math.min(99, Math.floor(waited / 60))}:${String(waited % 60).padStart(2, "0")}`;
  const rule = `${REGULATIONS[row.regulation] || ""} ${formatWord(row.format_id)}`;
  const kind = rematch ? t("다시하기") : official ? t("공식 경기") : row.room === "open" ? t("공개 방||Public room") : row.room === "code" ? t("비밀 방||Private room") : t("친선 배틀");
  return (
    <div className="bt-page">
      <h1 className="page-title">{t("배틀")}</h1>
      <div className="bt-lobby bt-lobby-wait">
        <div className="bt-lobby-main">
          {res && <LobbyArena res={res} foe={t("참가 대기")} foeMuted waiting six={six} ours={<b className="bt-trainer">{row.p1_name || t("나")}</b>}>
            <LobbyStage leads={leads} doubles={doubles} awaiting random={Boolean(team?.random)} label={(leads.length ? t("경기장, {0}, 상대 쪽은 비어 있음", [leads.map(s => nameOf(res, s)).join(sep())]) : t("경기장, 우리 쪽, 상대 쪽은 비어 있음"))} />
          </LobbyArena>}
          {/* a phone keeps 대기 취소 in the dock beside 링크 공유, 1 to 1.618 as a dialog's two keys; a desktop under it (P-04: on a phone it
              stood under the tab bar) */}
          <Dock><div className="stack bt-wait-keys"><Button variant="second" className="bt-cancel-dock" onClick={onCancel}>{t("대기 취소")}</Button><Button variant="main" onClick={onShare}>{t("링크 공유")}</Button></div></Dock>
          <Button variant="second" className="bt-cancel" onClick={onCancel}>{t("대기 취소")}</Button>
        </div>
        <div className="bt-lobby-set">
          {/* 참가 대기 with its lamp stands once, on the foe's strip over the court where the one coming in will stand (2026-11-18: it
              stood here too, read twice side by side) */}
          <Row title={rematch ? t("상대의 다시하기를 기다리는 중입니다.") : t("상대를 기다리는 중입니다.")} line={`${rule} ${kind}`} />
          {/* a code room's four digits stand first and largest: they are what the opener reads out to the one coming in */}
          <div className="bt-wait-counters">
            {code && !rematch && <Counter label={t("방 코드")} value={code} h={84} keepZero />}
            {/* only the code is read out large; the time waited is a 40 counter beside it, so a phone keeps 대기 취소 in view (P-04) */}
            <Counter label={t("기다린 시간")} value={clock} h={40} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- an official match: the player taps their name and gives their party PIN; their latest official party plays ---------- */
function useMatchPlayers(eventId, nodeKey) {
  const [match, setMatch] = useState(undefined);
  useEffect(() => {
    let alive = true;
    import("../services/index.js").then(s => s.fetchNormalizedBracketRuntime(eventId)).then(facts => {
      const graph = facts?.bracket?.graph;
      // a team bout (teamBouts.js) belongs to its team match: the seat is a member of either team
      const bout = parseBoutKey(nodeKey);
      const node = graph && collectGraphMatches(graph).find(m => m.id === (bout ? bout.parent : nodeKey));
      if (!node) { if (alive) setMatch(null); return; }
      const { sp } = evalGraph(graph);
      const team = entryId => facts.bracket.participants?.find(p => p.entryId === entryId);
      const nameOf = entryId => team(entryId)?.name || "";
      const members = side => (team(sp(node[side]))?.memberIdentities || []).map(x => ({ side, player: x.playerId, label: x.name }));
      const label = [node.label, bout && (bout.ace ? t("에이스 결정전") : t("{0}경기", [bout.bout]))].filter(Boolean).join(" ");
      if (alive) setMatch({ eventName: facts.event?.name || "", label, a: nameOf(sp(node.a)), b: nameOf(sp(node.b)), entries: [sp(node.a), sp(node.b)], decided: Boolean(node.winner),
        seats: bout ? [...members("a"), ...members("b")] : null });
    }).catch(() => alive && setMatch(null));
    return () => { alive = false; };
  }, [eventId, nodeKey]);
  return match;
}

function OfficialSeat({ eventId, nodeKey, res, onOpen }) {
  const match = useMatchPlayers(eventId, nodeKey);
  const [side, setSide] = useState("");
  const [player, setPlayer] = useState(""); // a team bout's member
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  /* this device may already hold a seat in the match's open battle. Only a battle of this match's two players counts: when an
     operator changed an earlier match, the same place holds new players, and the old battle is closed as they sit down. */
  const entries = match?.entries?.join(",");
  useEffect(() => {
    if (!entries) return;
    listEventBattles(eventId).then(list => setOpen(list.find(b => b.source_node_key === nodeKey && b.status !== "ended"
      && [b.p1_entry_id, b.p2_entry_id].filter(Boolean).every(id => match.entries.includes(id))) || null));
  }, [eventId, nodeKey, entries]);
  useEffect(() => { if (open && readSeat(open.id)) onOpen(open.id); }, [open]);
  if (match === undefined) return <Loader />;
  if (!match) return <Empty title={t("경기를 찾을 수 없습니다.")} desc={t("대진표에서 다시 열어 주세요.")} />;
  const ready = Boolean(side) && (!match.seats || Boolean(player)) && pin.length === 4;
  const submit = async () => {
    if (busy || !ready) return;
    setBusy(true); setError("");
    try { onOpen((await takeOfficialSeat({ eventId, nodeKey, side, pin, player })).id); }
    // a wrong PIN is typed again from empty, with the field ready for it
    catch (e) { setError(failText(e, res)); setBusy(false); if (e.status === 403 || e.status === 401) { setPin(""); document.getElementById("bt-pin")?.focus(); } }
  };
  const names = [match.a, match.b];
  return (
    <div className="bt-page">
      <h1 className="page-title">{t("공식 경기")}</h1>
      <Row title={t("{0} 대 {1}", [match.a, match.b])} line={[match.eventName, match.label].filter(Boolean).join(sep())} lamp={open ? t("진행 중") : null} />
      {match.decided
        ? <Empty title={t("이미 승자가 정해진 경기입니다.")} desc={t("대진표에서 결과를 확인해 주세요.")} />
        : <>
          {match.seats
            /* a team bout: each team's members under the team's name, one of them chosen across both */
            ? ["a", "b"].map(t => {
              const seats = match.seats.filter(x => x.side === t);
              return <Question key={t} id={`bt-side-${t}`} label={t === "a" ? match.a : match.b} group>
                <Choice name={`bt-side-${t}`} options={seats.map(x => x.label)} value={side === t ? seats.find(x => x.player === player)?.label || "" : ""}
                  onChange={label => { setSide(t); setPlayer(seats.find(x => x.label === label).player); }} />
              </Question>;
            })
            : <Question id="bt-side" label={t("선수")} group>
              <Choice name="bt-side" options={names} value={side === "a" ? match.a : side === "b" ? match.b : ""} onChange={label => setSide(label === match.a ? "a" : "b")} />
            </Question>}
          <Question id="bt-pin" label={t("제출 비밀번호")}>
            <input id="bt-pin" className="in" type="password" inputMode="numeric" autoComplete="off" maxLength={4} enterKeyHint="go" value={pin}
              onChange={e => { setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)); if (error) setError(""); }}
              onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} placeholder={t("숫자 4자리")} />
            <p className="t12 dim reg">{t("신청하거나 파티를 제출할 때 정한 숫자 4자리입니다.")}</p>
          </Question>
          <Dock toast={error ? <Toast error>{error}</Toast> : null}>
            <Button variant="main" onClick={submit} loading={busy} disabled={!ready}>{open ? t("경기 들어가기") : t("경기 시작")}</Button>
          </Dock>
        </>}
      {open && <Button variant="second" href={battleHref(open.id)}>{t("관전")}</Button>}
    </div>
  );
}

function Join({ row, res, code: linkCode, onJoined, onRefresh }) {
  const teams = useMemo(() => [...readSavedTeams().filter(team => team.regulationId === row.regulation), ...randomTeams([row.regulation])], [row.regulation]);
  const [name, setName] = useBattleName();
  // a code room asks for its four digits, unless the link brought them
  const [code, setCode] = useState(() => (/^[0-9]{4}$/.test(linkCode || "") ? linkCode : ""));
  const askCode = row.room === "code" && !/^[0-9]{4}$/.test(linkCode || "");
  const [teamId, setTeamId] = useState(teams[0]?.id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const team = teams.find(t => t.id === teamId);
  const doubles = isDoubles(row.format_id);
  const submit = async () => {
    if (busy || !team) return;
    if (!name.trim()) { setError(NAME_MISSING); focusName(); return; }
    if (askCode && code.length !== 4) { setError(t("방 코드 4자리를 입력해 주세요.")); document.getElementById("bt-code")?.focus(); return; }
    setBusy(true); setError("");
    try {
      saveBattleName(name.trim());
      const joined = await joinBattle(row.id, { name: name.trim(), team: sendTeam(team, res), ...(row.room === "code" ? { code } : {}) });
      // kept, so 다시하기 brings the same team
      keepOpenTeam(row.id, team.id);
      onJoined(joined);
    } catch (e) {
      setError(failText(e, res));
      setBusy(false);
      // someone else took the seat first, or the opener cancelled: the room reads the battle again and shows what it is now
      if (e.status === 409 || e.status === 404) onRefresh?.();
    }
  };
  const typeName = v => { setName(v); if (error === NAME_MISSING) setError(""); };
  return <Lobby res={res} teams={teams} teamId={teamId} setTeamId={setTeamId} name={name} setName={typeName} nameError={error === NAME_MISSING ? error : ""}
    foe={row.p1_name} foeWord={formatWord(row.format_id)} doubles={doubles} onEnter={submit}
    below={<>
      <Row title={`${REGULATIONS[row.regulation]} ${formatWord(row.format_id)} ${t("친선 배틀||friendly battle")}`} lamp={t("참가 대기")} />
      {askCode && <Question id="bt-code" label={t("방 코드")}>
        <input id="bt-code" className="in" inputMode="numeric" autoComplete="off" maxLength={4} enterKeyHint="go" value={code} placeholder={t("숫자 4자리")}
          onChange={e => { setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)); if (error) setError(""); }}
          onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
      </Question>}
    </>}
    /* a missing name is the name field's own error under the strip, as on the opener's screen, never a toast over the choices (2026-11-10) */
    action={<Dock toast={error && error !== NAME_MISSING ? <Toast error>{error}</Toast> : null}>
      <Button variant="main" onClick={submit} loading={busy} disabled={!team}>{t("참가")}</Button>
    </Dock>} />;
}

/* ---------- the arena: the stage, its playback, the choices and the log (DESIGN.md "Battle", The stage) ---------- */
const SPEED_KEY = "ypl-battle:speed";
// slowest first, as the replay's < and > step through them; 느리게 is the golden ratio over 보통 (DESIGN.md "The golden law": time)
const SPEEDS = [liveRow(1.618, () => t("느리게")), liveRow(1, () => t("보통")), liveRow(.5, () => t("빠르게")), liveRow(0, () => t("건너뛰기"))];
function readSpeed(defaultSpeed = 1) {
  try { const v = localStorage.getItem(SPEED_KEY); return SPEEDS.some(([s]) => String(s) === v) ? Number(v) : defaultSpeed; } catch { return defaultSpeed; }
}

/* the whole log behind its key. It reads its lines by itself (Stage.jsx useBox), so a line added draws the log and not the match, and
   a log that stands shut draws no line at all: shut, it still drew every line of the battle again for each one added (2026-11-10) */
/* the sound sheet (DESIGN.md "Battle", Sound; 2026-11-20, the owner's draft A): 전체 and each channel as a switch and a slider of 5 steps.
   A slider moved turns its channel back on; 전체 off quiets every channel without losing their levels */
function SoundSheet() {
  const [m, setM] = useState(mixOf);
  const [shake, setShake] = useState(buzzOn);
  const [track, setTrack] = useState(currentTrack);
  useEffect(() => onMix(setM), []);
  useEffect(() => onTrack(setTrack), []);
  const trackEntry = track?.key ? TRACK_TITLES[track.key] : null;
  const trackTitle = trackEntry ? (trackEntry[lang()] || trackEntry.ko) : null;
  return <div className="stack bt-mixer">{CHANNELS.map(([k, label]) => {
    const on = !m[k].mute, pct = Math.round(m[k].v * 100), lit = on && (k === "all" || !m.all.mute);
    return <div key={k} className={"pn bt-mix" + (lit ? "" : " off")}>
      <b className="t15">{label}</b>
      <span className="t15 bt-mix-n">{on ? pct : t("끔")}</span>
      {/* the site's one switch (board.css .sw, 52 by 32) inside its key, as on 알림: the switch itself as the button took a phone's 44
          minimum and stood 52 by 44 with its square at the top (2026-11-22, the owner: "토글들 이거 통일성이 다른 것들과 안 맞는") */}
      <button type="button" className="bt-mix-sw" role="switch" aria-checked={on} aria-label={label} onClick={() => setMix(k, { mute: on })}>
        <span className={"sw" + (on ? " on" : "")} aria-hidden="true"><i /></span>
      </button>
      <Bar thick value={m[k].v}><input type="range" min="0" max="100" step="5" value={pct} aria-label={t("{0} 음량", [label])}
        onChange={e => setMix(k, { v: Number(e.target.value) / 100, mute: false })} /></Bar>
    </div>;
  })}
  {canBuzz && <SwitchRow label={t("진동")} hint={t("기술을 고를 때와 크게 맞았을 때 울립니다.")} checked={shake} onChange={() => setShake(setBuzz(!shake))} />}
  {trackTitle && <div className="pn bt-mix bt-mix-track">
    <span className="t12 dim">{t("현재 곡")}</span>
    <b className="t15">{trackTitle}</b>
    <Button size="sm" onClick={nextTrack}>{t("다른 곡")}</Button>
  </div>}
  </div>;
}

// live: always following its newest line (the watcher's band, the information column's 기록 tab); else only inside an open <details>
function Log({ box, live = false }) {
  const lines = useBox(box);
  const ref = useRef(null);
  // keep the newest line in view, once a frame at most and only while the log is open (a closed one costs no layout)
  useEffect(() => {
    const el = ref.current;
    if (!el || (!live && !el.closest("details")?.open)) return;
    const id = requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
    return () => cancelAnimationFrame(id);
  }, [lines.length]);
  return (
    <div className="stack bt-log" ref={ref} aria-live="off">
      {lines.map((line, i) => line.turn != null
        ? <div key={i} className="pn2 bt-turn t12">{t("{0}턴", [line.turn])}</div>
        : <p key={i} className="pn bt-line">{line.text}</p>)}
    </div>
  );
}

/* api: where choices go. The server by default; the battle lab (BattleLabPage.jsx, dev only) passes its own engine. */
const SERVER = { choose: chooseInBattle, forfeit: forfeitBattle, timeout: claimTimeout };
// a clock that moves once a second while it is on
function useNow(on) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!on) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [on]);
  return now;
}
// an element's height as the browser lays it out, told whenever it changes; on: while it is wanted
function useHeight(ref, on, take) {
  const fn = useRef(take);
  fn.current = take;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !on) return undefined;
    const ro = new ResizeObserver(([e]) => fn.current(e.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [on]);
}
const TURN_BEAT = 680; // a replay's turn stands this long before the next one plays, as a message stands
/* a match screen lights as a page does, but the team preview is the moment a battle is met and arrives as a scene: the other side's six
   switch on one by one, then ours (motion.js lineup), and what stands round them (the column beside the cards, or a phone's dock)
   lights in our cards' turns, 기권 last of all (2026-11-08, the user: going into a battle did not feel natural; the preview stood lit
   all at once after the court went dark. 2026-11-10: the column lit as a page from the first frame, so the menu and the red 기권
   stood lit over cards still dark) */
function useMatchLit() {
  useLayoutEffect(() => {
    const main = document.getElementById("ypl-main");
    /* a 도전의 탑 game gone into (tower.js): the slab taken out of the tower is laid down as this screen's court (2026-12-26), and what
       stands round the court comes once the slab is over most of its way, not before (wait). The battle's own page frame is set first (on a
       phone the site's bars step away), so the slab goes to where the court will stand, not to where it stood a frame before */
    main?.classList.add("page--battle");
    leftBehind();
    const wait = liftArrive(main?.querySelector(".bt-match .bt-stagebox")) || 0;
    // any other way in: the court of the screen left comes to stand as this one's
    const carried = !wait && landCourt("#ypl-main .bt-match .bs-stage");
    /* the stage stays off until then, and its court until the slab has become it (towerLand.js): lit before, it showed as a silhouette of
       the arena (2026-11-18, the user: "선출창에 들어가는 연출에 살짝 경기장 실루엣이 보여") */
    if (wait && !reduced()) main.querySelectorAll(".bt-match .bt-stagebox :is(.bt-pv-stage, .bt-arena)").forEach(a => { a.style.opacity = "0"; setTimeout(() => a.style.removeProperty("opacity"), wait); });
    /* a screen with no preview lights whole. A preview drawn a moment after the screen mounted (a run's next game, read from the server)
       still has its cards lined up as they come (2026-11-23 audit, P-02) */
    const pv = () => main?.querySelector(".bt-match .bt-preview");
    const first = pv();
    if (!first) light(main);
    const side = main.querySelector(".bt-match .bt-side");
    /* the match's head: on a rematch or a run's next game it stood through the change (goingIn), so only its words switch, by tone;
       coming from the lobby it arrives first, then the court and our strip over the cards (2026-11-24, recorded: the head and the
       court stood in one frame while the cards lined up) */
    const stay = headStays;
    headStays = false;
    /* the head is the battle's bar on a phone and stands at once, its words coming up by tone, so the first frame of the new screen is
       never the bare ground while the rest is still being drawn (2026-11-24, recorded: 117 of nothing after the swap) */
    const head = main.querySelector(".bt-match .bt-head");
    if (stay || (first && !head?.closest(".bt-side"))) tone([...(head?.querySelectorAll(".bt-head-main > *, .bt-head-key") || [])]);
    if (first) lineup([null, wait || carried ? null : first.querySelector(".bt-pv-room"), first.querySelector(".bt-pv-strip.own")], [], -wait);
    // round the cards: the column's parts in order (the menu's own rows one by one) with 기권 at the end, or the dock under a phone's cards
    const round = () => {
      const forfeit = side?.querySelector(".bt-forfeit");
      // the pick's key under the cards comes with the column: it stood lit alone on the bare page before anything else had come (2026-12-26)
      const parts = side ? [...main.querySelectorAll(".bt-match .bt-deck > .bt-pickdock"), ...[...side.children].flatMap(el => (el.classList.contains("bt-menu") ? [...el.children] : [el])).filter(el => el !== forfeit && !(stay && el === head))]
        : [...main.querySelectorAll(".bt-match .bt-deck > *")];
      return forfeit ? [...parts, forfeit] : parts;
    };
    /* the column's last part lights without rising: 12 under its place it reached out of the column, whose scrollbar then stood alone
       beside the dark cards for the whole line-up */
    if (first) lineup(Array(7).fill(null), round(), -wait, side?.lastElementChild);
    // the other side's six are read from the log a frame or two after the preview mounts: ours keep their turn after the six places,
    // and the six take theirs when they are drawn
    const cells = () => [...(pv()?.querySelectorAll(".bt-foe-cell") || [])];
    /* a card with an info key stands in .bt-pick with the key beside it: the two light as one (2026-11-10: the i keys stood lit on
       the bare ground before their cards came) */
    const OURS = ".bt-pick, .bt-card:not(.bt-pick > .bt-card)";
    const cards = () => [...(pv()?.querySelectorAll(OURS) || [])];
    if (first) lineup(Array(7).fill(null), cards(), -wait);
    const began = performance.now();
    let frame = 0;
    /* the other side's six, and our own cards when the request comes a moment after the preview mounted (a rematch: 2026-11-09, five
       cards popped in at once after the first had risen), each take their turn in the line-up when drawn */
    const ours = () => [...cards(), ...(first ? round() : [])];
    const seen = new Set(ours());
    let foeDone = false;
    const look = () => {
      const elapsed = performance.now() - began - wait;
      if (!foeDone && cells().length) { foeDone = true; lineup([null, ...cells()], [], elapsed); }
      const late = ours().filter(el => !seen.has(el));
      if (late.length) { late.forEach(el => seen.add(el)); lineup(Array(7).fill(null), late, elapsed); }
      if (performance.now() - began < 1500 + wait) frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, []);
}
// 전체화면 kept from one game of a run to the next (Arena, theater)
let theaterKept = false;
export function Arena({ row, view, seat, res, onView, go, say, start, onLeave, onRematch, replayId, api = SERVER, streak = null, tournament = null, watchers = null, onOpen = null, lost = false }) {
  useMatchLit();
  // a battle with the computer lives on this device only: there is no link to share and no replay page to point to
  const local = row.kind === "cpu" && Boolean(seat);
  const ended = row.status === "ended";
  /* a player sees from their own seat while the battle is played; anyone else, and a player too once it is over (its replay, as
     Showdown's replays let anyone), may watch from either side (시점), as a link may ask (?side=p2). Unchosen, a player stands on
     their seat, a spectator on p1 */
  const [pov, setPov] = useState(() => (start?.side === "p1" || start?.side === "p2" ? start.side : null));
  const perspective = seat && !ended ? seat.side : pov || seat?.side || "p1";
  // seen from one's own seat: the rows say 상대 and 나, and the party beside the stage is one's own whole set
  const ownView = Boolean(seat && perspective === seat.side);
  /* a 연승 도전 game lets go of its engine once it ends (streak_clear_secret), so its seat's view of it comes back with no log: that
     seat replays the public log, which ends on the result, so a won game opened again stands on its end with 다음 판 (2026-11-09: it
     stood on a dark empty court with no keys, and a game ended by the clock went dark under its player) */
  const log = seat ? (ended && view && !view.log ? row.spectator_log : view?.log) : row.spectator_log;
  const doubles = isDoubles(row.format_id);
  const [speed, setSpeedChoice] = useState(() => readSpeed(tournament ? 0.5 : 1));
  const cycleSpeed = () => {
    const order = [1, 0.5, 0];
    const next = order[(order.indexOf(speed) + 1) % order.length] ?? 0.5;
    setSpeedChoice(next);
  };
  const speedShortLabel = (SPEEDS.find(([v]) => v === speed) || SPEEDS[2])[1];
  useEffect(() => { setStageSpeed(speed); try { localStorage.setItem(SPEED_KEY, String(speed)); } catch { /* the next visit plays at 보통 */ } }, [speed]);
  // the battle's sound (DESIGN.md "Battle", Sound): cries and effects on unless the viewer turns them off, remembered on the device
  const [sound, setSound] = useState(soundOn);
  useEffect(() => onMix(() => setSound(soundOn())), []);
  const toggleSound = () => setSoundOn(!sound);
  const [soundOpen, setSoundOpen] = useState(false);
  /* the browser keeps a page silent until its first tap or key (cries.js wakes the sound then). A replay that plays by itself has
     had none, so it played silent (2026-11-07, the user: "리플레이에서는 소리가 안 나오네"): the replay bar's sound key shows it and
     wakes it */
  const [awake, setAwake] = useState(() => madeAudio()?.state === "running");
  useEffect(() => {
    // the context is made at the page's first touch (cries.js audio), so the key follows it from then
    let c = null, gone = false;
    const f = () => setAwake(c.state === "running");
    whenAudio(made => { if (gone) return; c = made; f(); c.addEventListener("statechange", f); });
    return () => { gone = true; c?.removeEventListener("statechange", f); };
  }, []);
  const soundKey = () => { if (sound && !awake) audio()?.resume().catch(() => {}); else toggleSound(); };
  /* The replay (DESIGN.md "Battle", Replay): cue is how many lines of the finished log the stage shows, null all of them.
     A jump starts the stage again and catches up at once (epoch); a step on, or play, adds the next turn, which the stage plays. */
  const replay = useMemo(() => (ended && log ? replayStops(log) : null), [ended, log]);
  /* 중계 (DESIGN.md "Battle", 중계): one watching a battle still being played has the replay's keys too, over what has been played so
     far; its last place is 실시간, where the stage follows the battle as it moves. bar: the stops the keys walk, finished or live */
  const watching = !seat && !ended && row.kind !== "cpu";
  const liveStops = useMemo(() => (watching && log ? replayStops(log) : null), [watching, log]);
  const bar = replay || liveStops;
  /* a battle already over when the page opens stands where its replay begins from the very first frame: at a link's turn, or at its
     start, playing by itself (below). Read whole first and then sent back, it showed its last line ("쓰러졌다") before the opening
     (2026-11-07) */
  const [opening] = useState(() => (!replay ? null : start?.turn != null ? { at: turnStop(replay.stops, start.turn) } : local ? null : { at: replay.stops[0].at, play: true }));
  const [cue, setCue] = useState(() => opening?.at ?? null);
  const [epoch, setEpoch] = useState(0);
  const [autoplay, setAutoplay] = useState(() => Boolean(opening?.play));
  const tape = useStageTape(logUpTo(log, cue), res, perspective, epoch, !ended, ownView);
  const at = cue ?? bar?.total ?? 0;
  const jump = to => { setAutoplay(false); setCue(bar && to < bar.total ? to : null); setEpoch(e => e + 1); };
  const stepOn = () => { const to = bar && nextStop(bar.stops, at); if (to != null) setCue(to < bar.total ? to : null); };
  const play = () => {
    if (autoplay) { setAutoplay(false); return; }
    // a battle still being played has nothing to play at 실시간: the stage already follows it
    if (at >= bar.total && !ended) return;
    if (at >= bar.total) { setCue(bar.stops[0].at); setEpoch(e => e + 1); }
    setAutoplay(true);
  };
  /* playing: the next turn goes on once the stage has played this one and it has stood a beat (longer when slow). The team preview
     is not held: the leads come out at once, so a replay opens on the battle starting, not on a waiting screen */
  const stepOnRef = useRef(stepOn);
  stepOnRef.current = stepOn;
  useEffect(() => {
    if (!autoplay || !bar || tape.playing || tape.read < Math.min(at, bar.total)) return undefined;
    if (at >= bar.total) { setAutoplay(false); return undefined; }
    // at the start the opening goes as soon as the stage has its pictures ready (Stage.jsx warming), not on a beat
    if (at <= bar.stops[0].at) { let on = true; tape.ready().then(() => { if (on) stepOnRef.current(); }); return () => { on = false; }; }
    const t = setTimeout(() => stepOnRef.current(), TURN_BEAT * Math.max(1, speed));
    return () => clearTimeout(t);
  }, [autoplay, bar, tape.playing, tape.read, at, speed]);
  /* a battle that was already over when the page opened (a shared replay, a battle looked up again) plays from its start by itself,
     as Showdown's replays do; a link's turn (?turn=5) opens it there instead. Its result waits for the replay to reach the end, as a
     battle watched live does, and then stays. A battle that ends in front of its players stands on its end, as before */
  const opened = useRef(Boolean(opening));
  const [revealed, setRevealed] = useState(() => !opening?.play);
  // a log that came after the page opened (a seat's view read later) goes to its start the same way, once
  useEffect(() => {
    if (opened.current || log == null) return;
    opened.current = true;
    if (!replay) return;
    if (start?.turn != null) jump(turnStop(replay.stops, start.turn));
    else if (!local) { jump(replay.stops[0].at); setAutoplay(true); setRevealed(false); }
  }, [log]);
  useEffect(() => { if (!revealed && at >= (replay?.total ?? 0) && !tape.playing && (tape.scene?.ended ?? true)) void turnEnd(() => setRevealed(true)); });
  // the replay's keyboard (replayKey in Replay.jsx), while a finished battle stands
  const keyed = useRef(null);
  keyed.current = action => {
    const { stops } = bar;
    if (action === "play") play();
    else if (action === "prev") jump(prevStop(stops, at) ?? stops[0].at);
    else if (action === "next") stepOn();
    else if (action === "first") jump(stops[0].at);
    else if (action === "last") jump(ended ? stops[stops.length - 1].at : Infinity);
    else if (action === "sound") soundKey();
    else if (action === "full") toggleTheater();
    else {
      const i = SPEEDS.findIndex(([v]) => v === speed) + (action === "slower" ? -1 : 1);
      if (SPEEDS[i]) setSpeedChoice(SPEEDS[i][0]);
    }
  };
  /* 전체화면 (2026-11-21, the user: "유튜브에서 배틀 영상을 보듯이 더 생생하고 보는 맛이 있게"): a state, not a layout (2026-11-30,
     docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 7): the site's bars step away and the match fills the screen in
     the layout the window has, nothing laid over the stage and nothing stepping away while still (the replay keys over the stage's foot
     hid the message window and our strip). The browser's own full screen where it has one; where it has none (an iPhone) the match
     still fills the window. A run's next game keeps it (theaterKept), leaving the battle ends it */
  const [theater, setTheater] = useState(() => theaterKept);
  const toggleTheater = () => setTheater(on => !on);
  useEffect(() => {
    theaterKept = theater;
    const root = document.documentElement;
    if (theater && !document.fullscreenElement) root.requestFullscreen?.({ navigationUI: "hide" }).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
    if (!theater && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    if (!theater) return undefined;
    // Esc (or the system's back) ends the browser's full screen: the match follows
    const off = () => { if (!document.fullscreenElement) setTheater(false); };
    document.addEventListener("fullscreenchange", off);
    // the screen stays awake while a match is watched
    let lock = null, gone = false;
    navigator.wakeLock?.request("screen").then(l => { if (gone) l.release(); else lock = l; }, () => {});
    return () => { gone = true; lock?.release(); document.removeEventListener("fullscreenchange", off); };
  }, [theater]);
  // leaving the battle ends it; going into a run's next game (a new match standing at once) does not
  useEffect(() => () => setTimeout(() => {
    if (document.querySelector(".bt-match")) return;
    theaterKept = false;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }), []);
  const keysOn = Boolean(bar && bar.stops.length > 1 && (ended || watching));
  useEffect(() => {
    if (!keysOn) return undefined;
    const onKey = e => { const action = replayKey(e); if (action) { e.preventDefault(); keyed.current(action); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keysOn]);
  const turnTo = side => { setPov(side); setEpoch(e => e + 1); };
  // 중계: the other battles being played (read while this one is watched), and what each is, this one's head included
  const [liveRows] = useLiveBoards(watching && Boolean(onOpen));
  const others = (liveRows || []).filter(r => r.id !== row.id)
    .sort((a, b) => (b.event_id && b.event_id === row.event_id) - (a.event_id && a.event_id === row.event_id)).slice(0, 3);
  const labels = useLabels(useMemo(() => [row, ...others], [row.id, others.map(r => r.id).join()]));
  const scene = tape.scene;
  const shownTurn = tape.scene?.turn ?? row.turn ?? 0;
  const official = row.kind === "official";
  const bracketLine = !official || row.status !== "ended" ? null
    : row.applied_at ? t("대진표에 반영했습니다.")
    : row.apply_error ? t("대진표에 넣지 못했습니다. 운영진이 확인합니다. ({0})", [row.apply_error])
    // a team bout waits for the rest of its series (teamBouts.js); the series goes in once every bout is decided
    : parseBoutKey(row.source_node_key) ? (row.winner === "tie" ? t("무승부입니다. 이 판은 다시 치릅니다.") : t("이 판의 결과를 남겼습니다."))
    : t("대진표에 넣는 중입니다.");
  /* where the replay lives: a battle's own page, or a battle with the computer by its record on the server (CpuRoom makes sure of it
     first, so a battle just played on this device has an address too) */
  const replayWhere = async () => (replayId ? { replay: await replayId() } : row.kind === "cpu" ? { replay: row.id } : { id: row.id });
  const shareToBoard = async () => {
    let where;
    try { where = await replayWhere(); } catch (e) { say?.(e.message); return; }
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({ view: "battle", ...where }).toString();
    try { sessionStorage.setItem(BOARD_DRAFT_KEY, JSON.stringify({ title: `${row.p1_name} 대 ${row.p2_name} 배틀`, body: `리플레이: ${url.href}` })); } catch { /* the board opens empty */ } // i18n-keep: 게시판에 올라가는 글
    go?.("board");
  };
  const [ask, setAsk] = useState("");
  // in doubles, the place the choice is asked for: its half of our band stands lit (Stage.jsx Plate now)
  const [askedAt, setAskedAt] = useState(null);
  const [chosenSay, setChosenSay] = useState("");
  const [error, setError] = useState("");
  // the result waits for the stage: a battle that ended while its last turn still plays does not tell its end before the stage does;
  // a replay already knows it, so stepping through one never moves the page
  // held: the page is leaving for the next battle and its replay was put at the end (settle below), so the result stays where it is
  const [held, setHeld] = useState(false);
  /* once the end has stood it stays the deck's: a jump to the replay's end plays the last turn out with no cue, and for that second the
     locked moves came back into the deck in the replay keys' place (2026-11-10, measured on a desktop: the deck stood 12 taller for 96
     frames and fell back) */
  const endStood = useRef(null);
  const endNow = ended && (held || cue != null || (tape.scene?.ended ?? true));
  if (endNow) endStood.current = row.id;
  const endCame = ended && (endNow || endStood.current === row.id);
  /* the battle's screen becomes the result's in two breaths, never in one frame: its words, bands and keys go out over the court, then the
     stage goes to its new place with all that stands on it and the result comes round it (turnEnd). A run's game has the tower for its end */
  const [endUp, setEndUp] = useState(endCame);
  const shownEnded = endCame && endUp;
  const turning = useRef(false);
  const turnEnd = async set => {
    if (turning.current) return;
    if (reduced() || row.kind === "streak") { set(); return; }
    turning.current = true;
    const parts = q => [...document.querySelectorAll(q.split(", ").map(x => `#ypl-main .bt-match ${x}`).join(", "))];
    const WORDS = ".bt-band, .bt-say, .bt-clock, .bt-hud-foe, .bt-hud-own, .bt-deck > *, .bt-side > :not(.bt-head)";
    const gone = goOut(parts(WORDS));
    await Promise.all(gone.map(a => a.finished.catch(() => {})));
    turnStage(parts(".bs-stage.hud")[0], () => flushSync(set));
    gone.forEach(a => a.cancel());
    arrive(parts(WORDS), DUR.tone);
    turning.current = false;
  };
  useEffect(() => { if (!endCame) setEndUp(false); else if (!endUp) void turnEnd(() => setEndUp(true)); }, [endCame]);
  const names = { p1: trainerName(row.p1_name), p2: trainerName(row.p2_name) };
  // a choice goes the moment it is made, as Champions sends it; false when it did not go, so the choices stay open
  // once a choice goes, the stage comes into view (on a phone the moves sit under it), so the turn is watched, not scrolled to
  const watch = () => {
    const arena = document.querySelector(".bt-arena");
    if (!arena) return;
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 0;
    const top = arena.getBoundingClientRect().top - bar;
    if (top < 0) window.scrollBy({ top, behavior: reduced() ? "auto" : "smooth" });
  };
  /* what went last, for the locked keys: the one chosen stays lit while the turn plays (2026-12-24, the owner's pick of draft A). The
     engine reorders the party as Pokémon switch, so who was sent in is kept by name */
  const sent = useRef(null);
  const sentOf = (choice, req) => ({ parts: choice.split(", "), idents: [...choice.matchAll(/switch (\d+)/g)].map(m => req?.side?.pokemon[m[1] - 1]?.ident) });
  const send = async (choice, said = "") => {
    setError("");
    watch();
    sent.current = { key: requestKey(view?.turn, request), ...sentOf(choice, request) };
    // the request it answers goes with it: the server refuses a choice whose request has moved on (a stale screen, a lost answer sent again)
    buzz(8);
    try { setChosenSay(said); onView(await api.choose(row.id, choice, requestKey(view?.turn, request))); return true; }
    catch (e) { sent.current = null; setChosenSay(""); setError(e.message); return false; }
  };
  const giveUp = async () => {
    if (!(await siteConfirm({ title: t("기권할까요?"), body: t("상대의 승리로 기록됩니다."), confirmLabel: t("기권"), danger: true }))) return;
    try { onView(await api.forfeit(row.id)); } catch (e) { setError(e.message); }
  };
  const request = !ended && seat ? view?.request : null;
  const waiting = !ended && seat && (!request || request.wait || view?.chosen);
  const choosing = Boolean(request && !waiting && !tape.playing);
  /* the clock (DESIGN.md "Battle", The clock; docs/db/battle_timer.sql): the seconds left for the decision the battle waits on.
     When they run out, the waiting player's screen asks the server, which checks by its own clock and ends the battle on time.
     The board never chooses for anyone. With no deadline (that SQL not run yet) there is no clock. */
  const deadline = !ended ? row.deadline_at : null;
  const now = useNow(Boolean(deadline));
  const left = secondsLeft(deadline, now);
  // an operator's pause (docs/db/handover_features.sql admin_battle_clock): no deadline, the seconds it holds stand still on the clock
  const pausedLeft = !ended && left == null && row.paused_left != null ? row.paused_left : null;
  const claimed = useRef(0);
  // the clock's last ten seconds tick for the one who has to choose, sharper in the last three
  useEffect(() => { if (choosing && left > 0 && left <= 10) sfx("tick", { n: left }); }, [left, choosing]);
  useEffect(() => {
    if (left !== 0 || !waiting || !api.timeout || Date.now() - claimed.current < 5000) return;
    claimed.current = Date.now();
    api.timeout(row.id).then(next => next && onView(next), () => { /* not yet by the server's clock: asked again in a moment */ });
  }, [left, waiting, now]);
  /* a run's game: its player owes every choice (the computer answers inside the player's request), so no one waited to tell the
     server, and a game left by its player stood on 중계 forever. Whoever has it open, its player or a watcher, tells it (2026-11-09) */
  useEffect(() => {
    if (left !== 0 || row.kind !== "streak" || Date.now() - claimed.current < 5000) return;
    claimed.current = Date.now();
    expireStreakGame(row.id).catch(() => { /* not yet by the server's clock: asked again in a moment */ });
  }, [left, now]);
  // a link to where the replay stands, and from the side being watched
  const shareHere = async () => {
    const extra = { ...(cue != null ? { turn: String(shownTurn) } : {}), ...(!ownView && perspective !== "p1" ? { side: perspective } : {}) };
    let where;
    try { where = await replayWhere(); } catch (e) { say?.(e.message); return; }
    const how = await shareLink({ view: "battle", ...where, ...extra }, t("YPL 배틀"));
    if (how === "copied") say?.(t("링크를 복사했습니다."));
  };
  /* the end, said in the message box once the stage has played it: a battle that ended by a forfeit or the clock leaves no line of
     its own in the log, so without this the box would keep saying the last blow */
  const winnerName = names[row.winner], loserName = names[other(row.winner || "p1")];
  const endSay = !(ended && cue == null && !autoplay && !tape.playing && scene?.ended) ? ""
    : row.ended_by === "void" ? t("이 배틀은 무효가 되었다.")
    : row.winner === "tie" || !winnerName ? t("승부가 나지 않았다.")
    : row.ended_by === "forfeit" ? t("{0:subject} 기권했다. {1}의 승리.", [loserName, winnerName])
    : row.ended_by === "timeout" ? t("{0}의 시간이 다 되었다. {1}의 승리.", [loserName, winnerName])
    : t("{0}의 승리.", [winnerName]);
  // the message box: the game's question while we choose, what we chose while the other player chooses
  const boxAsk = choosing ? ask : waiting && !tape.playing && chosenSay ? chosenSay : endSay;
  // a player's turn while the tab is in the background shows on the tab itself
  useEffect(() => {
    if (!choosing) return undefined;
    const base = document.title;
    const mark = () => { document.title = document.hidden ? titled(t("선택할 차례")) : base; };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => { document.removeEventListener("visibilitychange", mark); document.title = base; };
  }, [choosing]);
  // closing the tab mid-battle runs the clock out: the browser asks first (a reload keeps the seat, so it only costs a question)
  const playing = Boolean(seat) && !ended && !local; // a battle with the computer comes back after a reload as it was
  useEffect(() => {
    if (!playing) return undefined;
    const ask = e => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [playing]);
  // the choices keep their place while the turn plays: the room they took stays, so nothing under them moves up and the page never jumps
  const consoleRef = useRef(null);
  /* on a phone the deck never shrinks within a battle: it keeps the tallest it has stood (the moves and the bench), its keys at the
     foot, so the stage over it never moves when the end takes the moves' place (2026-11-09 second round: the stage dropped 28) */
  const deckRef = useRef(null);
  /* the last moves the player was asked: while the turn plays and the other player chooses they stand where they were, locked, so the
     keys never leave and come back (feedback 2026-11-06: on a phone the console emptied each turn and the room under it jumped) */
  const lastAsked = useRef(null);
  if (choosing && request.active && !request.forceSwitch) lastAsked.current = { request, key: requestKey(view?.turn, request) };
  // after a reload nothing was asked on this screen yet: the request standing now gives the keys (its moves off, without their PP)
  const lockedAsk = lastAsked.current?.request || (request?.side && !request.teamPreview ? request : null);
  // after a forced switch only who came in is lit, never the turn's old move; a reload reads what was sent from the server's view
  const chosen = sent.current ? { ...sent.current, parts: sent.current.key === lastAsked.current?.key ? sent.current.parts : [] }
    : typeof view?.chosen === "string" && /^(move|switch|pass)/.test(view.chosen) ? sentOf(view.chosen, request) : null;
  // our brought Pokémon, known before they come out (the strip shows the rest as shadows)
  const known = useRef([]);
  if (request?.side?.pokemon) known.current = request.side.pokemon.map(p => String(p.details).split(", ")[0]);
  const foe = other(perspective);
  // before the leads are sent out the stage is empty: the team preview stands in its place
  const started = Boolean(scene && [...scene.p1.active, ...scene.p2.active].some(Boolean));
  const pickCount = useRef(0);
  if (request?.teamPreview) pickCount.current = Math.min(request.maxChosenTeamSize || request.side.pokemon.length, request.side.pokemon.length);
  /* the music (music.js): the team preview's, then the battle's; at the end it fades (the result's sound is the effects', sfx.js win
     and lose) and a run of 도전의 탑 goes back to the tower's. The end first: a finished game opened again stands with its stage empty,
     not yet started (2026-11-20, it played the lobby's track) */
  /* how hot the battle runs (music.js LAYER): all of the hot layer once either side is down to its last Pokémon, most of it through a
     도전의 탑 gatekeeper's game. The number brought is a player's own (the request); a watcher's music stays as it is */
  const battleTrack = tournament?.roundId ? `wt-${tournament.roundId}` : row.kind === "streak" && seat && streakMaster(seat.wins ?? 0) ? "tower-boss" : "battle";
  useMusic(shownEnded ? null : !started ? "lobby" : battleTrack);
  const nameAt = (side, slot) => { const m = scene?.[side]?.active?.[slot]; if (!m) return t("빈 자리"); const name = nameOf(res, m.species); return ownView ? `${side === perspective ? "" : t("상대 ")}${name}` : WATCHED.mon(names[side], name); };
  // the typing as it stands now (a Soak, a Roost, a Trick-or-Treat), not the species' own
  const typesAt = (side, slot) => { const m = scene?.[side]?.active?.[slot]; return m && !m.fainted ? currentTypes(res, m) : null; };
  const monAt = (side, slot) => scene?.[side]?.active?.[slot] || null;
  // a side's screens, which the damage on a move key counts (battleDamage.js); the foe's common sets load once a player is seated
  const screensAt = side => scene?.[side]?.conditions || [];
  useEffect(() => { if (seat) void loadCommonSets(); }, [Boolean(seat)]);
  const foes = (scene?.[foe]?.active || []).map((m, slot) => (m && !m.fainted ? { slot, name: nameOf(res, m.species), types: currentTypes(res, m) } : null));
  /* what decides a move's own type beyond its entry: the weather and terrain, and whether Cloud Nine or Air Lock is out (our own
     abilities from the request, the foe's once announced) */
  const moveField = { weather: scene?.weather, fields: scene?.fields || [], suppressed: weatherSuppressed([...(request?.side?.pokemon || []).filter(p => p.active), ...(scene?.[foe]?.active || [])]) };
  // a player's own party as the engine brought it (moves, item, ability, stats): kept from the last request, so it stays open while the other player chooses
  const party = useRef(null);
  if (request?.side?.pokemon) party.current = request.side.pokemon;
  /* the six the team preview offered: the picks are places in it. The request after 선출 확정 holds only the ones brought, so the
     preview read against it found no Pokémon at a place past the third (2026-11-06: picking a fourth, fifth or sixth threw, the room
     guard drew the battle again, and a battle drawn again catches up without its opening, so the owner never saw it) */
  const previewParty = useRef(null);
  if (request?.teamPreview) previewParty.current = request.side.pokemon;
  // every move's full PP as the engine has told it for the Pokémon out, so a Pokémon on the bench shows what it has left too
  const maxpp = useRef({});
  for (const slot of request?.active || []) for (const m of slot.moves || []) if (m.maxpp != null) maxpp.current[m.id] = m.maxpp;
  /* our party as it stands under the moves: the ones brought in the order they were brought, kept on this device so a reload keeps it
     (the engine's own list changes places at every switch, and the keys 5 and 6 meant someone else each time). HP and who is out follow
     the stage while a turn plays, so nothing is told before it is seen, and the engine's own word otherwise */
  const orderKey = `ypl:battle-order:${row.id}`;
  const partyOrder = useRef(null);
  if (request?.teamPreview) { partyOrder.current = null; try { sessionStorage.removeItem(orderKey); } catch { /* the order is the engine's own */ } }
  else if (request?.side?.pokemon) {
    const idents = request.side.pokemon.map(p => p.ident), same = list => Array.isArray(list) && list.length === idents.length && idents.every(id => list.includes(id));
    if (!same(partyOrder.current)) {
      let kept = null;
      try { kept = JSON.parse(sessionStorage.getItem(orderKey)); } catch { /* nothing kept */ }
      partyOrder.current = same(kept) ? kept : idents;
      try { sessionStorage.setItem(orderKey, JSON.stringify(partyOrder.current)); } catch { /* kept for this visit only */ }
    }
  }
  const partyNow = !seat || !partyOrder.current ? [] : partyOrder.current.map(ident => {
    const i = party.current.findIndex(p => p.ident === ident), p = party.current[i];
    const seen = scene?.[seat.side]?.roster.find(m => m.name && m.name === String(ident).split(": ")[1]);
    const told = parseHP(p.condition), live = tape.playing && seen;
    const species = seen?.species || String(p.details).split(", ")[0], out = live ? seen.out : Boolean(p.active);
    const standing = out && scene?.[seat.side]?.active.find(m => m && m.name === seen?.name);
    return { i, ident, species, ability: p.ability || p.baseAbility, item: p.item, moves: p.moves, out,
      types: standing ? currentTypes(res, standing) : typesOf(res, species),
      hp: live ? seen.hp : told.hp, maxhp: live ? seen.maxhp : told.maxhp, status: live ? seen.status : told.status === "fnt" ? "" : told.status,
      fainted: live ? seen.fainted : told.status === "fnt" };
  });
  // the message window's end, where the choices put 메가진화 and 다시 고르기 (Stage.jsx Say)
  const [tail, setTail] = useState(null);
  const [partyOpen, setPartyOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false);
  const [picks, setPicks] = useState([]);
  // everyone comes (월드 토너먼트 brings all six): they stand chosen in the party's order, and a tap changes it (2026-12-24)
  const bringAll = Boolean(request?.teamPreview) && pickCount.current >= request.side.pokemon.length;
  useEffect(() => { if (bringAll) setPicks(previewParty.current.map((_, i) => i)); }, [bringAll]);
  // on a wide team preview the column beside the court reads the set of the card under the pointer
  const [look, setLook] = useState(null);
  /* the information column (docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 6): its tab, and on a tall or short
     window whether its sheet stands open (from the head's key, or a strip opening its party's tab) */
  const [infoTab, setInfoTab] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  /* the play screen's layout (layout.js): tall (a phone upright), short (a window on its side lower than 680) or wide. Tall and short
     give the battle the window and keep the information column as a sheet; wide stands it open beside the stage */
  const layout = useLayout();
  // where the message window is low, the result's figures go a step down: they keep air under the band's rule (2026-12-24)
  const lowPhone = useMediaQuery("(max-width: 859px) and (max-height: 767px)");
  const narrow = layout !== "wide";
  const short = layout === "short";
  /* 중계 (2026-11-16, the owner's draft 3-B; 2026-11-18, the user: "데스크톱 중계 화면이 필요 없이 널찍하게 되어 있어. 배틀이 끝나면
     화면 비율이 급격하게 바뀌어"). On a phone the log band takes the message window's place. From 860 one watching stands in the
     player's own frame, the stage at 16 to 9 with the column beside it (head, both parties, the other battles, the log): with no
     column the head, two strips, three log lines and the replay keys were all stacked over the window's height, and the stage that was
     left stood 1200 by 150. And a page opened to watch a battle being played keeps its frame once the battle is over: watching turns
     false at the end, and the match changed its frame under the eye. A battle opened after its end is a replay, and stands as before */
  const castOf = useRef(null);
  if (watching) castOf.current = row.id;
  const cast = castOf.current === row.id;
  const compact = narrow;
  /* how the two bands stand (DESIGN.md "Battle", The bands): beside its party on a wide window (side), the party on the names' own line
     (line), on a line of its own (rows), or in the head, where a low window has no line left for it (bare) */
  const lowTall = useMediaQuery("(max-width: 859px) and (max-height: 759px)"), lowest = useMediaQuery("(max-width: 859px) and (max-height: 599px)");
  const slim = useMediaQuery("(max-width: 1199px)");
  const low = short || lowTall, six = partyNow.length > 4, playingSeat = Boolean(seat && !shownEnded);
  const band = !narrow && (!slim || (playingSeat && !doubles)) ? "side" : !playingSeat ? "rows" : low && (doubles || six || lowest) ? "bare" : doubles ? "rows" : "line";
  /* both heights are told by the browser when they change (useHeight), never read after a draw: read in every draw of the match they
     forced a layout for each line the stage played, twice (2026-11-10, measured at a phone's speed). The deck's floor only rises: with
     it set the deck stands at least as tall, so its height is the most it has stood */
  /* not in the full screen: it is a state of its own, entered once, and the floor left an empty band of 120 over a replay's keys there.
     And not once the end stands: the end's row is shorter than the moves, and the floor kept a band of 100 between our strip and the
     replay's keys; the stage takes it as the result rises (2026-11-30, the owner's pick of draft E2 b) */
  const deckOn = layout === "tall" && !theater && (started || ended) && !shownEnded;
  useLayoutEffect(() => { const el = deckRef.current; if (el) el.style.minHeight = deckOn && el.dataset.most ? `${el.dataset.most}px` : ""; }, [deckOn]);
  useHeight(deckRef, deckOn, h => {
    const el = deckRef.current;
    if (h > (Number(el.dataset.most) || 0)) { el.dataset.most = String(h); el.style.minHeight = `${h}px`; }
  });
  /* a window that changes (a browser's bars coming out, a phone turned) has a deck of its own height: the floor of the taller window kept
     the deck over the message window and hid the question (2026-12-24) */
  useEffect(() => {
    const anew = () => { const el = deckRef.current; if (!el?.dataset.most) return; el.style.minHeight = ""; el.dataset.most = String(el.offsetHeight); if (deckOn) el.style.minHeight = `${el.dataset.most}px`; };
    window.addEventListener("resize", anew);
    return () => window.removeEventListener("resize", anew);
  }, [deckOn]);
  /* the console's height while its choices stand open, kept as its floor while the turn plays. Open, it has no floor, so the last
     height told before the choices lock is the height they stood at */
  /* the keyboard starts at the choices: with nothing focused, Tab went through the site's bar first (eight presses to the first move) */
  useEffect(() => { if (choosing && started && document.activeElement === document.body) consoleRef.current?.focus({ preventScroll: true }); }, [choosing, started]);
  const consoleOn = Boolean(seat && started && !shownEnded);
  const consoleH = useRef(0);
  useHeight(consoleRef, consoleOn, h => { consoleH.current = h; });
  useLayoutEffect(() => {
    const el = consoleRef.current;
    if (el) el.style.minHeight = !choosing && !shownEnded && consoleH.current ? `${consoleH.current}px` : "";
  }, [choosing, shownEnded, consoleOn]);
  /* Information at hand. A move held (a finger, or the mouse's button) fills a light along its key as the hold counts, and once full
     its card stands in the deck's own place over the moves and the bench until it is let go: the deck keeps its size, nothing grows
     over the stage, and nothing comes up because a pointer rests on a key (2026-11-10, the user: "커서만 올려놔도 계속 설명이 뜨는 것도
     문제고 ... 타이머보다 위로 칸이 넓어지는 문제도 있어"; before it the message window said the move on hover and grew past the
     clock). A hold never sends the move; a tap sends it at once. The first battle on a device says once that holding shows it. A team
     preview card and a trade side carry an info key that opens the board's sheet; a long press on anything else that says what it is
     opens the same sheet */
  const [sheetTip, setSheetTip] = useState(null);
  const [peek, setPeek] = useState(null);
  const [hint, setHint] = useState(() => { try { return matchMedia("(pointer: coarse)").matches && !localStorage.getItem(HINT_KEY); } catch { return false; } });
  const hintTurns = useRef(0);
  /* the hint stands through the first choice only (2026-11-18, docs/BATTLE_TRANSITIONS.md T6): over three turns it covered our party's
     strip each turn again, the same words in the same place */
  // counted on the moves' choices only: the team preview is a choice too, and it spent the one turn the hint had
  useEffect(() => { if (choosing && started && hint && ++hintTurns.current > 1) setHint(false); }, [choosing]);
  useEffect(() => { if (!hint) try { localStorage.setItem(HINT_KEY, "1"); } catch { /* the hint shows again next time */ } }, [hint]);
  // and it goes after a toast's life, 4.66 s (Toaster.jsx LIFE), so it does not stand over the strip while the turn is thought over
  useEffect(() => { if (!(hint && choosing && started)) return undefined; const t = setTimeout(() => setHint(false), 4660); return () => clearTimeout(t); }, [hint, choosing, started]);
  // the stage's box: a run's break between games stands in it once a game is over (Streak.jsx StreakEnd)
  const [stageBox, setStageBox] = useState(null);
  // the card goes with Escape, and when the question it was read for is gone
  useEffect(() => { if (!peek) return undefined; const off = e => { if (e.key === "Escape") setPeek(null); }; window.addEventListener("keydown", off); return () => window.removeEventListener("keydown", off); }, [peek]);
  useEffect(() => { if (!choosing) setPeek(null); }, [choosing]);
  const pressing = useRef(null);
  const pressStart = e => {
    // the held move's card stays once shown, so it can be scrolled (2026-11-23, the owner: letting go to scroll took it away); a press
    // anywhere off it puts it back
    if (peek && !e.target.closest?.(".bt-peek")) setPeek(null);
    if (e.target.closest?.("button, summary, [role=button]")) sfx("select");
    const el = e.target.closest?.("[data-info]");
    clearTimeout(pressing.current?.timer);
    pressing.current = null;
    const move = el?.classList.contains("bt-move") ? el : null;
    // a mouse holds only what is chosen from in a turn: everything else on a desktop is read in the column or by a click
    if (!el || (e.pointerType === "mouse" && !el.matches(".bt-move, .bt-sw, .bt-mega"))) return;
    const at = { x: e.clientX, y: e.clientY, fired: false, move };
    move?.classList.add("holding");
    at.timer = setTimeout(() => { at.fired = true; if (move) { setPeek(el.dataset.info); setHint(false); } else setSheetTip(el.dataset.info); navigator.vibrate?.(8); }, 420);
    pressing.current = at;
  };
  const pressEnd = e => {
    const at = pressing.current;
    if (!at) return;
    const moved = e.type === "pointermove" && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 10;
    if (e.type === "pointermove" && !moved) return;
    clearTimeout(at.timer);
    at.move?.classList.remove("holding");
  };
  const pressClick = e => { if (pressing.current?.fired) { e.preventDefault(); e.stopPropagation(); pressing.current = null; } };
  const pressMenu = e => { if (e.target.closest?.("[data-info]")) e.preventDefault(); };
  const ownList = () => ownCards(res, party.current || [], {
    active: request?.active || [], maxpp: maxpp.current, field: moveField,
    used: Object.fromEntries((scene?.[perspective]?.roster || []).filter(m => m.name).map(m => [m.name, m.ppUsed])),
  });
  /* the end (2026-11-18, the owner's draft A, the user: "판의 끝은 ... A 승자의 무대와 결과 띠"): once the replay stands at its end, the
     court stays with the last Pokémon on it and the message window becomes the result band (Stage.jsx Say). Both parties' sets, which
     stood in the court's place as a table from 2026-11-16 (draft C), are the side column's party tabs: a battle with the computer has
     both whole on this device (its input log); a player has their own whole and the foe's as shown; anyone else both as shown */
  const atEnd = shownEnded && revealed && cue == null && !autoplay && !tape.playing && scene && row.kind !== "streak";
  // our cards in the order the party stands in on the screen
  const partyCards = (() => { const list = ownList(); return partyNow.length === list.length ? partyNow.map(c => list[c.i]) : list; })();
  const endSets = !atEnd ? null : (() => {
    const input = local ? readCpuBattle()?.inputLog : null;
    const sideSets = side => (input && packedCards(res, input, side)) || (ownView && side === perspective && party.current ? partyCards : seenCards(res, scene[side].roster, moveField));
    return [perspective, foe].map(side => ({ key: side, label: ownView && side === perspective ? t("내 파티") : t("{0}의 파티", [names[side]]), cards: sideSets(side) }));
  })();
  // the party beside the stage: a player reads the foe's shown set and their own whole one; a spectator reads both as shown
  const infoSides = !scene ? [] : endSets ? endSets : ownView
    ? [{ key: "foe", label: t("{0}의 파티", [names[foe]]), cards: seenCards(res, scene[foe].roster, moveField) }, { key: "own", label: t("내 파티"), cards: partyCards }]
    : [perspective, foe].map(side => ({ key: side, label: t("{0}의 파티", [names[side]]), cards: seenCards(res, scene[side].roster, moveField) }));
  // on a wide screen the match takes the whole window: the page frame lets go of its 1200 for this view only
  // (it is let go by BattlePage when the battle closes, not here: the next game of a run mounts a new Arena under the same frame)
  useEffect(() => { document.getElementById("ypl-main")?.classList.add("page--battle"); }, []);
  const preview = tape.state.sides;
  const mon = species => ({ species, name: nameOf(res, species) });
  /* the end (DESIGN.md "Battle", After the battle): the result large, then what comes next as keys, 다시하기 first. On a wide screen
     the column beside the stage goes back to its top, so the result is in view. On a phone the page does not move (2026-11-06: it
     slid the stage up to the bar at every end, "화면이 움직일 이유가 없거든"): the result takes the moves' place right under the stage,
     and the stage was already brought into view when the last choice went */
  useEffect(() => {
    if (!shownEnded) return;
    document.querySelector(".bt-side")?.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
  }, [shownEnded]);
  // the other player asked for a rematch: the next battle waits with their name on it (docs/db/battle_rematch.sql)
  const [nextRow, setNextRow] = useState(null);
  useEffect(() => { if (row.rematch_id) readBattleRow(row.rematch_id).then(setNextRow, () => {}); }, [row.rematch_id]);
  const ownName = seat ? names[seat.side] : "";
  const offered = Boolean(seat && nextRow?.status === "waiting" && nextRow.p1_name !== ownName);
  /* going into the next battle from a finished one whose replay still plays (a reload opens an ended battle on its replay): the stage
     is put at its end first and the going in starts once it stands there, so the court goes dark on the battle's end and no replay
     keeps throwing behind it (2026-11-08) */
  const tapeNow = useRef(tape);
  tapeNow.current = tape;
  const settle = async () => {
    if (!autoplay && cue == null && !tape.playing) return;
    setHeld(true); setAutoplay(false); setCue(null); setEpoch(e => e + 1);
    const from = performance.now();
    do await new Promise(resolve => requestAnimationFrame(resolve));
    while ((tapeNow.current.playing || performance.now() - from < 50) && performance.now() - from < 800);
  };
  /* which game of a 연승 도전 run this is, as the wins before it: the seat keeps it from the game's opening, a watcher reads it from
     the run's games (runGames). It names the game in the head and lights its floor beside the turn, so the floor is read at every
     turn on a phone too, where the head keeps only one line (2026-11-09, the user: "매턴 몇번째 층인지 확인할 수 있게") */
  const [runAt, setRunAt] = useState(null);
  useEffect(() => {
    if (row.kind !== "streak" || seat?.game) return undefined;
    let on = true;
    runGames(row.run_id).then(games => { const game = runTrack(games).find(g => g.id === row.id); if (on && game) setRunAt(game.at); });
    return () => { on = false; };
  }, [row.id, row.run_id]);
  const gameAt = row.kind !== "streak" ? null : seat?.game ? seat.game - 1 : runAt;
  /* 중계 of a run (2026-11-09, the user: "연승 도전 같은 경우는 계속해서 볼 수 있게 해주고. 지기 전까지"): an ended game stands on its
     end until its player opens the next one (다음 판, or the lost game again while a lamp is left, 2026-11-10), and the watcher goes
     into it as the player does from the break: the tower comes up over the court as it stands and walks in at the door (2026-11-24;
     the court went dark calling its Pokémon back first, the old going in). The game that puts out the last lamp ends the run
     and the watching with it (runGames over); a run resting longer than ten minutes is let go */
  const following = !seat && ended && row.kind === "streak" && Boolean(row.run_id && onOpen);
  const [followed, setFollowed] = useState(false);
  useEffect(() => {
    if (!following || !shownEnded || !revealed) return undefined;
    let on = true, timer = null;
    const from = Date.now();
    const look = async () => {
      try {
        const games = document.visibilityState === "visible" ? runTrack(await runGames(row.run_id)) : null;
        if (!on) return;
        const at = games ? games.findIndex(g => g.id === row.id) : -1, next = at >= 0 ? games[at + 1] : null;
        // whether the run is over: its own state when the SQL gives it (a strong door's lamp is not in the public rows), else the rows'
        const state = !next && games && row.winner !== "p1" ? await readRunState(row.id) : null;
        if (!on) return;
        if (state) games.over = state.status !== "active";
        if (next) {
          await settle();
          const ride = floorCall(goingIn(".bt-main", false), ".bt-main", next.at, leaveNow);
          const read = await enterBattle(next.id, ride.shown).then(() => true, () => false);
          if (read && on) { await ride.leave(); onOpen(next.id); } else towerDrop();
        } else if (games?.over || Date.now() - from >= 600_000) setFollowed(true);
        else timer = setTimeout(look, 3000);
      } catch {
        if (on) timer = setTimeout(look, 3000);
      }
    };
    void look();
    return () => { on = false; clearTimeout(timer); };
  }, [following, shownEnded, revealed, row.id]);
  // a watcher leaves for the 중계 tab, at any moment of the battle, not only at its end (2026-11-09)
  const leave = !seat && onOpen ? () => onOpen(null, null, "live") : onLeave;
  const [again, setAgain] = useState(false);
  const rematch = onRematch && (async () => { if (again) return; setAgain(true); try { await settle(); await onRematch(); } finally { setAgain(false); } });
  /* between two games of 도전의 탑, past the result (its trade, its next opponent): the screen is about what comes, so the last game's
     turn, replay and result step away and the break has their room (2026-12-27: they held a third of a phone) */
  const [beat, setBeat] = useState("result");
  const between = Boolean(streak && shownEnded && beat !== "result");
  const endTitle = row.ended_by === "void" ? t("무효") : row.winner === "tie" || !winnerName ? t("무승부") : seat ? (row.winner === seat.side ? t("승리") : t("패배")) : t("{0} 승리", [winnerName]);
  const endLine = [row.ended_by === "void" ? t("운영진이 무효로 처리했습니다.") : row.ended_by === "forfeit" ? t("{0}의 기권으로 끝났습니다.", [loserName]) : row.ended_by === "timeout" ? t("{0}의 시간이 다 되어 끝났습니다.", [loserName]) : t("{1} 대 {2}, {0}턴", [shownTurn, names[perspective], names[foe]]), bracketLine].filter(Boolean).join(" ");
  /* The play screen (DESIGN.md "Battle", The play screen, 2026-11-09): the head, the stage and the deck, always in the same places,
     and nothing scrolls under the thumb. On a phone the battle takes the window (the site's bars step away, shell.css) with the head
     on top and the deck at the foot; from 860 the deck stands right under the stage and the information bay under it, and the column
     beside them holds the head, the menu, the party and the log. */
  const waitWords = lost && !ended ? t("다시 연결 중") : waiting && !tape.playing ? (local ? t("컴퓨터 계산 중") : request?.teamPreview || !started ? t("상대 선출 중") : t("상대 선택 중")) : "";
  const goBack = async () => {
    if (playing && !(await siteConfirm({ title: t("배틀에서 나갈까요?"), body: t("배틀은 계속됩니다. 시간이 다 되면 패배로 기록됩니다."), confirmLabel: t("나가기"), danger: true }))) return;
    await leaveNow();
    (leave || onLeave)?.();
  };
  const headParty = band === "bare" && started && scene;
  const head = <div className="bt-head">
    {(leave || onLeave) && <button type="button" className="pn bt-head-key" onClick={goBack} aria-label={t("나가기")}><Icon n="back" size={24} /></button>}
    <div className="pn bt-head-main">
      {/* what this match is (an official one's event and round, a run's game) and, while it is played, how many are watching; while the
          other side chooses, the busy cell and whose choice is awaited, so a player always knows whether they are the one waited for */}
      <span className="status t12">{between ? t("도전의 탑") : shownEnded ? t("종료") : waitWords ? <><Busy h={32} />{waitWords}</> : <><i className="lamp sig" aria-hidden="true" />{started ? t("진행 중") : t("선출 중")}</>}{headParty && <span className="dim">{names[foe]}</span>}{official && <span className="dim">{labels[row.id] || t("공식 경기")}</span>}{/* a run's game is said by the floor track beside the head and by the stake in the menu; its words here were cut to 2층 네 … on a
          desktop (2026-11-24, the owner: 그냥 없애줘), so only 도전의 탑 stands, where the place is not known */}{row.kind === "streak" && gameAt == null && <span className="dim">{t("도전의 탑")}</span>}{!ended && watchers > 0 && <span className="dim bt-head-watch">{t("관전 {0}", [watchers])}</span>}</span>
      {headParty ? <SideParty side={foe} scene={scene} who={names[foe]} res={res} onParty={() => openInfo(foeKey)} /> : <b className={"bt-head-names" + ((names[perspective] || "").length + (names[foe] || "").length > 9 ? " long" : "")}>{between ? beat === "trade" ? t("교환") : t("다음 상대") : t("{0} 대 {1}", [names[perspective], names[foe]])}</b>}
    </div>
    {/* the floor as its track: its number with its unit (2026-11-30: two bare figures side by side, the floor's and the turn's, read as
        one count) over its five games, this one lit (2026-11-09: the stair glyph went with the stairs) */}
    {gameAt != null && <span className="pn bt-win bt-win-floor"><span className="bt-win-fig"><Fig value={String(streakFloor(gameAt))} h={40} label={t("{0}층", [streakFloor(gameAt)])} /><span className="bt-win-unit" aria-hidden="true">{t("층")}</span></span><TrackBar at={floorGame(gameAt)} playing={!ended} mini /></span>}
    {/* the turn: a muted dash through the opening (it stood as a big 0), then the figure switches in place and brightens once (Fig) */}
    {started && !between && <span className="pn bt-win"><span className="bt-win-fig"><Fig value={shownTurn > 0 ? String(Math.min(99, shownTurn)) : ""} h={40} label={shownTurn > 0 ? t("{0}턴", [shownTurn]) : t("턴 시작 전")} />{shownTurn > 0 && <span className="bt-win-unit" aria-hidden="true">{t("턴||turn unit", [shownTurn])}</span>}</span></span>}
    {compact && <button type="button" className="pn bt-head-key" onClick={() => setInfoOpen(true)} aria-label={t("정보와 메뉴")} aria-haspopup="dialog"><Icon n="more" size={24} /></button>}
  </div>;
  /* the pick stands until the team preview goes, locked once it is sent (2026-11-09, measured: it vanished in the frame 선출 확정 was
     pressed and the menu jumped up into its place), and sinks with the cards */
  /* never in a finished battle: its replay, standing at its start, is not started either, and the pick came back into the deck under
     the result, 52 taller, which the deck then kept for good (2026-11-10, measured: the stage dropped 27 and a dead band stood over
     the replay keys) */
  const pickDock = !started && !ended && seat && previewParty.current && (!choosing || request?.teamPreview)
    ? <PickDock res={res} pokemon={previewParty.current} count={pickCount.current} picks={picks} setPicks={setPicks} onSend={send} locked={!choosing} toast={error ? <Toast error>{error}</Toast> : null} />
    : null;
  // the other battles being played, so a watcher goes from one to the next without the lobby: the same event's first
  const othersBox = others.length > 0 && <section className="bt-others" aria-labelledby="bt-others-h">
    <SectionHead id="bt-others-h" title={t("다른 배틀")} link={t("전체 보기")} onLink={() => go?.("battle", { tab: "live" })} />
    <div className="stack">{others.map(r => <LiveCard key={r.id} res={res} row={r} label={labels[r.id]} onOpen={onOpen} />)}</div>
  </section>;
  /* both parties' sets at the end: a battle with the computer has both whole on this device (its input log); a player has their own
     whole and the foe's as shown; anyone else both as shown (the server keeps the rest) */
  const broughtOf = side => (scene?.[side]?.roster || []).filter(m => m.seen || m.fainted);
  /* who each side brought and how each stands where the replay is, the near side first: one not out yet at this point of the replay is a ?
     (2026-12-24: a finished battle showed the six of the team preview, all at full HP) */
  const brought = useMemo(() => (ended ? broughtIn(log) : null), [ended, log]);
  const endSides = !brought || !scene || row.kind === "streak" || !shownEnded ? null : [perspective, foe].map(side => {
    const shown = broughtOf(side), size = Math.max(brought[side].size, brought[side].species.length, shown.length);
    // our own are known to us whether they came out or not
    const benched = ownView && side === perspective ? partyNow.filter(c => !shown.some(m => m.name === String(c.ident).split(": ")[1])).slice(0, size - shown.length) : [];
    return { key: side, name: names[side], mons: [...shown.map(m => ({ species: m.species, fainted: m.fainted, share: m.hp / (m.maxhp || 1),
      hp: m.maxhp > 100 || ownView && side === perspective ? `${m.hp}/${m.maxhp}` : `${Math.max(m.hp > 0 ? 1 : 0, Math.round(m.hp / (m.maxhp || 1) * 100))}%` })),
      ...benched.map(c => ({ species: c.species, share: 1, hp: `${c.maxhp}/${c.maxhp}` })),
      ...Array.from({ length: size - shown.length - benched.length }, () => ({ species: "" }))] };
  });
  const special = ["void", "forfeit", "timeout"].includes(row.ended_by);
  const endBand = !atEnd ? null : {
    title: endTitle, won: !seat || row.winner === seat.side || row.winner === "tie", winner: [perspective, foe].indexOf(row.winner), h: short || lowPhone && partyNow.length > 4 ? 32 : lowPhone ? 40 : 52,
    line: [offered ? t("{0:subject} 다시하기를 원합니다.", [names[foe]]) : special ? endLine : bracketLine].filter(Boolean).join(" "),
    left: row.ended_by === "void" ? null : endSides?.map(s => s.mons.filter(m => !m.fainted).length) || null,
  };
  const speedLabel = (SPEEDS.find(([v]) => v === speed) || SPEEDS[1])[1];
  // the menu (The play screen): what is set once and what leaves, a sheet on a phone and standing open beside the stage on a desktop
  const settings = <>
    <Question id="bt-speed" label={t("연출")} group>
      <Choice name="bt-speed" options={SPEEDS.map(([, label]) => label)} value={speedLabel} onChange={label => setSpeedChoice(SPEEDS.find(([, l]) => l === label)[0])} />
    </Question>
    <Row className="bt-sound" title={t("소리")} value={<span className="t15 dim">{sound ? t("켬") : t("끔")}</span>} label={(sound ? t("소리 켬, 음량 조절") : t("소리 끔, 음량 조절"))}
      onClick={() => { setInfoOpen(false); setSetOpen(false); setSoundOpen(true); }} />
    <LangQuestion id="bt-lang" />
  </>;
  const sameName = names.p1 === names.p2, povOpts = sameName ? [`${names.p1} (1P)`, `${names.p2} (2P)`] : [names.p1, names.p2];
  const povRow = (!seat || shownEnded) && <Question id="bt-pov" label={t("시점")} group>
    <Choice name="bt-pov" options={povOpts} value={povOpts[perspective === "p1" ? 0 : 1]} onChange={who => turnTo(who === povOpts[0] ? "p1" : "p2")} />
  </Question>;
  const links = <>
    {(!seat || shownEnded) && <Button size="sm" onClick={shareHere}>{ended ? t("리플레이 공유") : t("링크 공유")}</Button>}
    {shownEnded && <Button size="sm" onClick={shareToBoard}>{t("게시판에 공유")}</Button>}
    {official && <Button size="sm" onClick={() => go?.("bracket", { eventId: row.event_id })}>{t("대진표")}</Button>}
    {shownEnded && log && <Button size="sm" onClick={() => downloadReplay({ row, log, res, perspective, names, whose: ownView ? null : WATCHED })}>{t("기록 내려받기")}</Button>}
  </>;
  const stake = row.kind === "streak" && seat && !ended && <StreakStake wins={seat.wins ?? 0} lives={seat.lives} line={!compact} />;
  const menu = <div className="stack bt-menu">
    {settings}
    {povRow}
    {stake}
    {/* the links' row stands only when it holds a link: empty, it kept a row of the menu's grid and doubled the gap over 기권 (2026-11-23) */}
    {/* keys of one kind joined on the seam, not words floating on the ground (2026-11-24, the owner) */}
    {(!seat || shownEnded || official) && <div className="stack bt-links">{links}</div>}
    {/* 기권 stands here and nowhere else: a key that ends the match is never one slip from the moves (2026-11-09) */}
    {seat && !shownEnded && <Button className="bt-forfeit" disabled={ended} onClick={() => { setInfoOpen(false); giveUp(); }}>{t("기권")}</Button>}
  </div>;
  /* the column's foot on a wide window (2026-12-24, the owner's pick of draft A): what is set once and what leaves, as quiet keys under
     what is read, never the heaviest thing in the window */
  const sideFoot = <div className="stack bt-sidefoot">
    <Button size="sm" onClick={() => setSetOpen(true)}>{t("배틀 설정")}</Button>
    {links}
    {seat && !shownEnded && <Button size="sm" disabled={ended} onClick={giveUp}>{t("기권")}</Button>}
  </div>;
  /* the information column's tabs: 기록, the parties (a seat reads the foe's first, its own last), and on a sheet the menu. A strip opens
     its side's tab; on a wide window the column stands open, so it only turns to it */
  const partyTabs = ownView ? [...infoSides].sort((x, y) => Number(x.key === "own" || x.key === perspective) - Number(y.key === "own" || y.key === perspective)) : infoSides;
  const foeKey = ownView ? partyTabs[0]?.key : partyTabs.find(t => t.key === foe)?.key;
  const ownKey = ownView ? partyTabs[partyTabs.length - 1]?.key : partyTabs.find(t => t.key === perspective)?.key;
  const tabs = [
    { key: "log", label: t("기록||Log"), body: <Log box={tape.lines} live /> },
    ...partyTabs.map(t => ({ key: t.key, label: t.label, body: <PartyCards res={res} cards={t.cards} sheet={compact} /> })),
    ...(compact ? [{ key: "menu", label: t("메뉴"), body: <>{menu}{cast && othersBox}</> }] : []),
  ];
  const firstTab = firstInfoTab({ seated: Boolean(seat), ended: shownEnded, theater }) === "foe" && foeKey ? foeKey : "log";
  const tabNow = tabs.some(t => t.key === infoTab) ? infoTab : firstTab;
  // our party's sets, whole, in the order it stands on the screen: the sheet's tab, or a sheet of its own on a wide window
  const openParty = () => { if (compact) openInfo(ownKey); else setPartyOpen(true); };
  const openInfo = key => { if (key) setInfoTab(key); if (compact) setInfoOpen(true); };
  const info = <InfoPanel tabs={tabs} tab={tabNow} onTab={setInfoTab} />;
  // the team preview on a short window: the foe's six fill the column beside the court, over the pick's key
  const previewing = !started && !ended && Boolean(seat && previewParty.current);
  const lookCards = previewing && !compact ? ownCards(res, previewParty.current) : [];
  const lookAt = lookCards[look ?? picks[picks.length - 1] ?? 0];
  // the information bay (desktop) and the sheet a long press opens (phone): what the key, the card or the bench cell is
  const tipView = key => tipFor(key, { res, own: () => {
      const list = ownList();
      const seatOwn = (readSeat(row.id)?.own || []).map((m, i) => ({ key: `${m.species}${i}`, species: m.species, ability: m.ability, item: m.item, moves: (m.moves || []).map(id => ({ id: toID(id), pp: "" })) }));
      return list.length ? [...list, ...seatOwn.filter(s => !list.some(l => toID(l.species) === toID(s.species)))] : seatOwn;
    }, picks: () => (previewParty.current ? ownCards(res, previewParty.current) : []),
    foeCards: () => (scene ? seenCards(res, scene[foe].roster, moveField) : []), foeAt: slot => nameAt(foe, slot),
    against: c => shownHits(res, scene?.[foe]?.active || [], { types: typesOf(res, c.species), ability: c.ability }, moveField, isInverse(row.format_id)),
    // a won 도전의 탑 game's beaten six are known whole (2026-11-18), so a trade's foe opens its whole set
    beaten: () => (readSeat(row.id)?.beaten || []).map((m, i) => ({ key: m.species + i, species: m.species, ability: m.ability, item: m.item, moves: (m.moves || []).map(id => ({ id: toID(id), pp: "" })) })) });
  return (
    <div className={"bt-page bt-match" + (cast ? " cast" : "") + (theater ? " theater" : "") + (between ? " past" : "")} data-layout={layout} data-bar={tournament || (lockedAsk?.active || []).some(a => a?.canZMove || a?.canDynamax || a?.canTerastallize) ? "" : undefined} data-six={partyNow.length > 4 ? "" : undefined} onPointerDown={pressStart} onPointerMove={pressEnd} onPointerUp={pressEnd} onPointerCancel={pressEnd}
      onClickCapture={pressClick} onContextMenu={pressMenu}>
      <div className="bt-main">
        {(compact || theater) && head}
        {compact && (row?.gimmicks || view?.gimmicks || tournament?.gimmicks) && <TournamentGimmickHud gimmicks={row?.gimmicks || view?.gimmicks || tournament.gimmicks} roundLabel={tournament?.roundLabel} speedLabel={tournament ? speedShortLabel : ""} onCycleSpeed={tournament ? cycleSpeed : null} />}
        <div className="bt-stagebox" ref={setStageBox} onDoubleClick={bar ? e => { if (!e.target.closest?.("button, a, input")) toggleTheater(); } : undefined}>
          {/* a finished battle stands on its stage from the first moment, empty until the leads come out: its replay opens on the
              board saying who plays, never on the team preview (2026-11-07, the user: "처음에 선택 창이 미묘하게 보이는 문제") */}
          {started || ended
            ? <Stage scene={scene} stageRef={tape.stageRef} perspective={perspective} watching={!ownView} doubles={doubles} res={res} names={names} clock={left ?? pausedLeft} held={pausedLeft != null} mine={Boolean(seat && !waiting)} dark={Boolean(opening?.play)}
                said={tape.said} ask={boxAsk} note={error || (hint && choosing && !peek ? t("기술을 길게 누르면 설명이 나옵니다.") : "")} error={Boolean(error)} onTail={setTail}
                strips={endSides && revealed ? "none" : playingSeat ? "foe" : "both"} band={band} low={low} tight={!short && (lowest || (lowTall && six))} asked={choosing ? askedAt : null}
                known={ownView ? known.current : []} onParty={scene && ownKey ? () => openInfo(ownKey) : null} onFoeParty={compact && scene && foeKey ? () => openInfo(foeKey) : null} result={short ? null : endBand} tournament={tournament} />
            : seat && previewParty.current
            ? <TeamPick res={res} foe={preview[foe].preview} foeName={names[foe]} pokemon={previewParty.current} count={pickCount.current}
                locked={!choosing || !request?.teamPreview} picks={picks} setPicks={setPicks} doubles={doubles} onInfo={compact ? i => setSheetTip(`pick:${i}`) : null} onLook={compact ? null : setLook} figH={short ? 32 : 40}
                stake={row.kind === "streak" && narrow ? <StreakBand wins={seat.wins ?? 0} lives={seat.lives} /> : null} aside={short} />
            : <WatchPick res={res} foe={preview[foe].preview} own={preview[perspective].preview} foeName={names[foe]} ownName={names[perspective]} />}
        </div>
        <div className="bt-deck" ref={deckRef}>
        {short && endBand && <ResultBand result={endBand} className="bt-result bt-result-aside" />}
        {endSides && revealed && <EndSides res={res} sides={endSides} onOpen={side => openInfo(ownView ? (side === perspective ? "own" : "foe") : side)} />}
        {shownEnded && replay && replay.stops.length > 1 && <ReplayBar stops={replay.stops} at={at} playing={autoplay} onJump={jump} onStep={stepOn} onPlay={play}
          sound={sound} awake={awake} onSound={soundKey} full={theater} onFull={toggleTheater} />}
        {watching && started && liveStops && liveStops.stops.length > 1 && <ReplayBar stops={liveStops.stops} at={at} playing={autoplay} onJump={jump} onStep={stepOn} onPlay={play}
          sound={sound} awake={awake} onSound={soundKey} live={cue == null} onLive={() => jump(Infinity)} full={theater} onFull={toggleTheater} />}
        {short && previewing && <FoeSix res={res} foe={preview[foe].preview} foeName={names[foe]} />}
        {/* live spectator log band steps aside once the battle ends so the stage keeps its height; a short window's replay keeps it until the result stands */}
        {showCastLog({ cast, narrow, short, started, shownEnded, endBand, streak: row.kind === "streak" }) && <div className="bt-castlog"><Log box={tape.lines} live /></div>}
        {shownEnded && <section className="bt-end" aria-label={t("배틀 결과")}>
          {/* the end's words wait for the end: a replay played from its start showed 다음 판을 기다리는 중… and 나가기 through its opening
              (2026-11-18, docs/BATTLE_TRANSITIONS.md T8). The keys keep their room unseen meanwhile: left out, the deck grew a row at the
              end and the stage over it rose 52 on a phone (measured the same day) */}
          {following && !followed && revealed && <div className="pn bt-waiting"><Busy h={32} /><span className="t15">{t("다음 판을 기다리는 중…")}</span></div>}
          {/* the end in the deck's own room (2026-11-09 second round, the user: "승리했을 때 갑자기 전체화면이 되는 것도 안 좋고",
              "스크롤을 한참 해야 다음 판 도전이 나오는 것도 어이가 없어"): the result and the keys on one row under the replay keys, so
              the deck keeps the height it had while the moves stood and nothing moves or scrolls. A player reads their own result
              first (승리, 패배); anyone watching reads who won; a replay playing from its start keeps it until it reaches the end.
              Sharing went to the menu (링크 공유, 게시판에 공유), and a run's break between games stands in the stage's place */}
          <div className="bt-end-row">
            {revealed && row.kind === "streak" && <div className={"bt-end-head " + (seat && row.winner !== seat.side ? "pn" : "inv")}>
              <b className="bt-end-title">{endTitle}</b>
              {/* a rematch asked for is said in the result's own grey line with its lamp, in no room of its own: as a panel over the result
                  it made the deck 54 taller the moment it came, and the stage over it dropped (2026-11-10, measured on the other phone) */}
              <span className={"bt-end-line" + (offered ? " offer" : "")}>{offered ? t("{0:subject} 다시하기를 원합니다.", [names[foe]]) : endLine}</span>
            </div>}
            {streak ? <StreakEnd id={row.id} won={row.winner === seat?.side} res={res} {...streak} settle={settle} onInfo={setSheetTip}
              stage={stageBox} away={autoplay || cue != null} onBeat={setBeat}
              mine={broughtOf(seat?.side ?? perspective).map(m => ({ species: m.species, out: m.fainted }))}
              ours={(preview[perspective]?.preview || []).map(mon)} theirs={(preview[foe]?.preview || []).map(mon)} /> : tournament ? <Dock><div className={"bt-end-keys" + (revealed ? "" : " wait")}><Button variant="main" onClick={tournament.onContinue}>{!row.winner || row.winner === "tie" ? t("대진표로 돌아가기") : row.winner === seat?.side ? (tournament.isFinal ? t("우승 대관식으로") : t("다음 라운드로")) : t("결과 보기")}</Button></div></Dock> : (rematch || official || leave) && <Dock>
              <div className={"bt-end-keys" + (revealed ? "" : " wait")}>
                {/* while the replay plays its own keys lead, and the way on steps back to a plain key */}
                {rematch ? <Button variant={autoplay ? "second" : "main"} loading={again} onClick={rematch}>{offered ? t("다시하기 수락") : t("다시하기")}</Button>
                  : official ? <Button variant="main" onClick={() => go?.("bracket", { eventId: row.event_id })}>{t("대진표")}</Button> : null}
                {leave && <Button onClick={goBack}>{t("나가기")}</Button>}
              </div>
            </Dock>}
          </div>
        </section>}
        {pickDock}
        {/* the game asks only once the stage has played what came before: a choice never appears over a turn still on stage */}
        {/* the locked keys stay until the end takes their place: a battle that ended while its last turn still played emptied the deck,
            and on a phone the stage grew into it and drew black for a frame (2026-11-09, measured) */}
        {seat && started && !shownEnded && <div ref={consoleRef} className="bt-console" tabIndex={-1}>
          {/* the held move's card, in the deck's own place over the moves and the bench: it stays when the finger lets go, scrolls in
              its place, and goes with its 닫기, Escape, a press off it or the next question */}
          {peek && <div className="pn bt-peek" aria-live="polite">
            <button type="button" className="bt-peek-x" onClick={() => setPeek(null)} aria-label={t("설명 닫기")}><Icon n="x" size={20} /></button>
            {tipView(peek)}
          </div>}
          {choosing ? <Choices key={requestKey(view?.turn, request)} request={request} party={partyNow} tail={tail} onParty={openParty} doubles={doubles} res={res} foes={foes} typesAt={typesAt} nameAt={nameAt} monAt={monAt}
            field={moveField} perspective={perspective} onSend={send} setAsk={setAsk} onAsked={setAskedAt} onAim={watch} narrow={narrow} screensAt={screensAt} formatId={row.format_id} tournamentMode={Boolean(tournament)} />
            : lockedAsk && <Choices key="locked" locked fresh={!lastAsked.current} request={lockedAsk} chosen={chosen} party={partyNow} onParty={openParty} doubles={doubles} res={res} foes={foes} typesAt={typesAt} nameAt={nameAt} monAt={monAt}
            field={moveField} perspective={perspective} onSend={send} setAsk={setAsk} narrow={narrow} screensAt={screensAt} formatId={row.format_id} tournamentMode={Boolean(tournament)} />}
        </div>}
        {error && !started && !ended && !pickDock && <Dock toast={<Toast error>{error}</Toast>} />}
        </div>
      </div>
      {!compact && <div className="bt-side">
        {!theater && head}
        {(row?.gimmicks || view?.gimmicks || tournament?.gimmicks) && <TournamentGimmickHud gimmicks={row?.gimmicks || view?.gimmicks || tournament.gimmicks} roundLabel={tournament?.roundLabel} speedLabel={tournament ? speedShortLabel : ""} onCycleSpeed={tournament ? cycleSpeed : null} />}
        {/* a 도전의 탑 game's stake on its team preview stands under the head on a desktop, so the pick stays in one window */}
        {!started && !ended && row.kind === "streak" && seat && <StreakBand wins={seat.wins ?? 0} lives={seat.lives} />}
        {started && stake}
        {povRow}
        {/* what is read while choosing stands open together: what the foe has shown, and the log (2026-12-24, the owner's pick of draft A;
            the tabs kept one behind the other). One watching, and a finished battle, read by the tabs */}
        {previewing && lookAt && <div className="bt-lookcard"><MonCard res={res} {...lookAt} key={lookAt.key} explain /></div>}
        {seat && !shownEnded && started && scene ? <div className="bt-read">
          <section aria-labelledby="bt-read-foe"><h3 className="t20 inv" id="bt-read-foe">{t("{0}의 파티", [names[foe]])}</h3><PartyCards res={res} cards={infoSides[0]?.cards || []} /></section>
          <section aria-labelledby="bt-read-log"><h3 className="t20 inv" id="bt-read-log">{t("기록||Log")}</h3><Log box={tape.lines} live /></section>
        </div> : (started || (shownEnded && scene)) && info}
        {/* the other battles being played, so a watcher goes from one to the next without the lobby: the same event's first */}
        {othersBox}
        {sideFoot}
      </div>}
      {compact && infoOpen && <Modal title={t("정보")} onClose={() => setInfoOpen(false)} className="wide bt-infosheet">{info}</Modal>}
      {partyOpen && <Modal title={t("내 파티")} onClose={() => setPartyOpen(false)} className="wide bt-infosheet"><PartyCards res={res} cards={partyCards} sheet /></Modal>}
      {setOpen && <Modal title={t("배틀 설정")} onClose={() => setSetOpen(false)}><div className="stack bt-menu">{settings}</div></Modal>}
      {soundOpen && <Modal title={t("소리")} onClose={() => setSoundOpen(false)}><SoundSheet /></Modal>}
      {/* a sheet never opens on nothing: a key whose thing cannot be told (a party not read after a reload) opens none */}
      {sheetTip && tipView(sheetTip) && <Modal label={t("설명")} className="bt-tipsheet" onClose={() => setSheetTip(null)}>{tipView(sheetTip)}</Modal>}
    </div>
  );
}

/* what a thing in the battle is, for the information bay and the long press's sheet (DESIGN.md "Battle", Information at hand).
   key: move:<id>:<type>:<power>:<pp>, own:<index> (our brought party), pick:<index> (the team preview's six), mega:<species>:<item>:<why> */
