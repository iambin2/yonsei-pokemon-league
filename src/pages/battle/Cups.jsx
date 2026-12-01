/* 등반전 (docs/BATTLE_STREAK.md 18장, DESIGN.md "Battle" 도전의 탑, 등반전): a board with a window of time and its own players. It
   counts the players' ordinary runs started in the window (docs/db/tower_cups.sql), so there is one tower and one way to climb it; a
   meet (정모) is one 등반전 opened for its evening. The tab lists them beside the month's board; one opened is its own screen, the big
   board a room puts on its projector, read again while it runs. */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import Modal from "../../components/common/Modal.jsx";
import ErrorNote from "../../components/common/ErrorNote.jsx";
import Fig from "../../components/common/Fig.jsx";
import { BackLink, Choice, Counter, Dock, Question, Row, SectionHead, Toast } from "../../components/common/Board.jsx";
import StandTable from "../../components/common/StandTable.jsx";
import { siteConfirm } from "../../components/common/SiteDialog.jsx";
import { readBattleRow, readRunState } from "../../services/battleService.js";
import { floorGame, gameWords, streakFloor, streakMaster } from "../../services/streak.js";
import { closeTowerCup, createTowerCup, deleteTowerCup, joinTowerCup, joinTowerCupGuest, readCupGuestName, readTowerCup, readTowerCups, updateTowerCup } from "../../services/visitorAuth.js";
import { formatDate } from "../../services/dateFormat.js";
import { goOut, light } from "../../components/common/motion.js";
import { sidesOf } from "./Live.jsx";
import { Roster, rosterSaid } from "./Stage.jsx";
import { rich, t } from "../../i18n/t.js";
import { RunHearts, TrackBar } from "./Streak.jsx";

const when = iso => formatDate(iso, { time: true });
// where a cup stands now: soon (not begun), on, or over
const phaseOf = (cup, now = Date.now()) => (now < Date.parse(cup.starts_at) ? "soon" : now < Date.parse(cup.ends_at) ? "on" : "over");
const lineOf = cup => {
  const phase = phaseOf(cup);
  return phase === "soon" ? t("{0} 시작", [when(cup.starts_at)]) : phase === "on" ? t("{0} 마감", [when(cup.ends_at)]) : t("마감");
};
/* the list's grey line: who leads (once over, who won) with the streak, then when it closes; the host while nobody has won a game.
   leader_name comes with docs/db/tower_cups_leader.sql; before it has run the line is the host's as it was */
const listLine = cup => {
  const phase = phaseOf(cup), lead = cup.leader_name && cup.leader_wins;
  if (phase === "over") return lead ? t("우승 {0} {1}연승", [cup.leader_name, cup.leader_wins]) : t("{0}, 마감", [cup.host_name]);
  if (phase === "on" && lead) return t("선두 {0} {1}연승, {2}", [cup.leader_name, cup.leader_wins, lineOf(cup)]);
  return `${cup.host_name}, ${lineOf(cup)}`;
};
const limitWords = n => (n ? t("처음 {0}번", [n]) : t("모든 도전"));
// the time left as a whole number of two digits at most: minutes under 100, hours under 48, then days (a cup is 31 days at most)
export function leftOf(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  return m >= 2880 ? [Math.floor(m / 1440), t("일")] : m >= 100 ? [Math.floor(m / 60), t("시간")] : [m, t("분")];
}
const cupUrl = (id, cast = false) => {
  const url = new URL(window.location.href);
  url.searchParams.set("view", "battle"); url.searchParams.set("tab", "streak");
  if (id) url.searchParams.set("cup", id); else url.searchParams.delete("cup");
  if (id && cast) url.searchParams.set("cast", "1"); else url.searchParams.delete("cast");
  return url;
};
export const askedCup = () => new URLSearchParams(window.location.search).get("cup") || null;
export const askedCast = () => new URLSearchParams(window.location.search).get("cast") === "1";
export const showCupInAddress = (id, cast = false) => window.history.replaceState(window.history.state, "", cupUrl(id, cast));

/* the tab's list: the cups open now, coming, and ended this week, open ones and one's own. undefined while read, null before the SQL
   (the section is left out), else the rows */
export function useCups(asked = 0) {
  const [cups, setCups] = useState(undefined);
  useEffect(() => { let on = true; readTowerCups().then(rows => on && setCups(rows), () => on && setCups(false)); return () => { on = false; }; }, [asked]);
  return cups;
}

export function CupList({ cups, onCup, onMake, onRetry, boxRef = null, style }) {
  if (cups === null) return null;
  return <section ref={boxRef} style={style} className="streak-cups" aria-labelledby="streak-cups">
    <SectionHead id="streak-cups" title={t("등반전")} link={t("열기")} onLink={onMake} />
    {cups === undefined ? <div className="stack"><div className="pn row" /></div>
      : cups === false ? <ErrorNote action={t("다시 불러오기")} onRetry={onRetry}>{t("등반전을 불러오지 못했습니다.")}</ErrorNote>
      : !cups.length ? <div className="stack"><Row title={t("열린 등반전이 없습니다.")} /></div>
      : <div className="stack">{cups.map(c => {
        const phase = phaseOf(c), secret = c.room === "code";
        return <Row key={c.id} title={c.title} line={listLine(c)}
          value={<span className="bt-hall-kind t15">{secret && <Icon n="lock" size={16} />}{t("{0}명", [c.players])}</span>}
          lamp={phase === "on"} sig onClick={() => onCup(c.id)} label={`${c.title}, ${secret ? t("비밀, ") : ""}${listLine(c)}, ${t("{0}명", [c.players])}`} />;
      })}</div>}
  </section>;
}

// a datetime-local field's value for a time: "2026-11-22T19:00" in this device's zone
const fieldTime = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
const ROOMS = { 공개: "open", 코드: "code" };
const LIMITS = { "모든 도전": null, "처음 1번": 1, "처음 3번": 3 };
// the choices are kept by their Korean names; the sheet shows them in the reader's language
const CHOICE_WORD = { 공개: () => t("공개"), 코드: () => t("코드"), "모든 도전": () => t("모든 도전"), "처음 1번": () => t("처음 {0}번", [1]), "처음 3번": () => t("처음 {0}번", [3]) };
const choiceWord = k => CHOICE_WORD[k]();
const choiceKey = (map, word) => Object.keys(map).find(k => choiceWord(k) === word);

const limitLabel = n => (n === 1 ? "처음 1번" : n === 3 ? "처음 3번" : "모든 도전"); // i18n-keep: 고르는 값의 한국어 키
// the sheet's own errors stand under the field they name (DESIGN.md Composing 24); a server's refusal stands in the toast
const NO_TITLE = () => t("등반전 이름을 입력해 주세요."), NO_NAME = () => t("닉네임을 입력해 주세요."), END_FIRST = () => t("마감은 시작보다 뒤여야 합니다.");
const FIELD_ERRORS = () => [NO_TITLE(), NO_NAME(), END_FIRST()];

/* 등반전 열기/수정: its name, host nickname, when it opens and closes, who comes in, how many runs count. The sheet's one key opens or saves it */
export function CupMake({ cup = null, defaultName = "", onClose, onMade }) {
  const editing = Boolean(cup);
  const started = editing && Date.parse(cup.starts_at) <= Date.now();
  const [title, setTitle] = useState(cup?.title || "");
  const [nickname, setNickname] = useState(cup?.host_name || defaultName || "");
  // it starts now by default (the server takes a start already past as now), so a meet opens it and climbs at once
  const [start, setStart] = useState(() => fieldTime(cup ? Date.parse(cup.starts_at) : Date.now()));
  const [end, setEnd] = useState(() => fieldTime(cup ? Date.parse(cup.ends_at) : Math.ceil(Date.now() / 600000) * 600000 + 2 * 3600e3));
  const [room, setRoom] = useState(cup?.room === "code" ? "코드" : "공개"); // i18n-keep: 고르는 값의 한국어 키
  const [limit, setLimit] = useState(() => limitLabel(cup?.run_limit));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const make = async () => {
    if (busy) return;
    if (!title.trim()) { setError(NO_TITLE()); document.getElementById("cup-title")?.focus(); return; }
    if (!nickname.trim()) { setError(NO_NAME()); document.getElementById("cup-host-name")?.focus(); return; }
    if (!(Date.parse(end) > Date.parse(start))) { setError(END_FIRST()); document.getElementById("cup-end")?.focus(); return; }
    setBusy(true); setError("");
    try {
      const payload = { title: title.trim(), nickname: nickname.trim(), startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), room: ROOMS[room], limit: LIMITS[limit] };
      const made = editing ? await updateTowerCup({ id: cup.id, ...payload }) : await createTowerCup(payload);
      onMade(made.id);
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Modal title={editing ? t("등반전 수정") : t("등반전 열기")} onClose={onClose}>
    <Question id="cup-title" label={t("이름")} error={error === NO_TITLE() ? error : ""}>
      <input id="cup-title" className="in" maxLength={24} autoComplete="off" enterKeyHint="next" value={title} placeholder={t("11월 정모")}
        onChange={e => { setTitle(e.target.value); if (error) setError(""); }} />
    </Question>
    <Question id="cup-host-name" label={t("닉네임")} error={error === NO_NAME() ? error : ""}>
      <input id="cup-host-name" className="in" maxLength={20} autoComplete="nickname" enterKeyHint="done" value={nickname} placeholder={t("트레이너 이름")}
        onChange={e => { setNickname(e.target.value); if (error) setError(""); }} />
    </Question>
    <Question id="cup-start" label={t("시작")}>
      <input id="cup-start" className="in" type="datetime-local" value={start} disabled={started} onChange={e => { setStart(e.target.value); if (error === END_FIRST()) setError(""); }} />
    </Question>
    <Question id="cup-end" label={t("마감||Closes")} error={error === END_FIRST() ? error : ""}>
      <input id="cup-end" className="in" type="datetime-local" value={end} onChange={e => { setEnd(e.target.value); if (error === END_FIRST()) setError(""); }} />
    </Question>
    <Question id="cup-room" label={t("입장")} group><Choice name="cup-room" options={Object.keys(ROOMS).map(choiceWord)} value={choiceWord(room)} onChange={w => setRoom(choiceKey(ROOMS, w))} /></Question>
    <Question id="cup-limit" label={t("반영")} group><Choice name="cup-limit" options={Object.keys(LIMITS).map(choiceWord)} value={choiceWord(limit)} onChange={w => setLimit(choiceKey(LIMITS, w))} /></Question>
    {error && !FIELD_ERRORS().includes(error) && <Toast error>{error}</Toast>}
    <div className="modal-actions"><Button variant="main" onClick={make} loading={busy}>{editing ? t("저장") : t("열기")}</Button></div>
  </Modal>;
}

/* join with a nickname (pre-filled for Google-linked players) and 4 digits if it is a code cup */
function CupGuestJoin({ room, initialName = "", onClose, onJoin }) {
  const [name, setName] = useState(() => initialName || readCupGuestName());
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const noName = t("닉네임을 입력해 주세요."), noCode = t("코드 4자리를 입력해 주세요.");
  const go = async () => {
    const trimmed = name.trim();
    if (!trimmed) { setError(noName); document.getElementById("cup-guest-name")?.focus(); return; }
    if (room === "code" && code.length !== 4) { setError(noCode); document.getElementById("cup-guest-code")?.focus(); return; }
    setBusy(true); setError("");
    try { await onJoin(trimmed, room === "code" ? code : null); } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Modal title={t("등반전 참가")} onClose={onClose}>
    <Question id="cup-guest-name" label={t("닉네임")} error={error === noName ? error : ""}>
      <input id="cup-guest-name" className="in" maxLength={20} autoComplete="nickname" enterKeyHint={room === "code" ? "next" : "go"} value={name} placeholder={t("트레이너 이름")} autoFocus
        onChange={e => { setName(e.target.value); if (error) setError(""); }}
        onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing && room !== "code") { e.preventDefault(); go(); } }} />
    </Question>
    {room === "code" && <Question id="cup-guest-code" label={t("코드")} error={error === noCode ? error : ""}>
      <input id="cup-guest-code" className="in" inputMode="numeric" autoComplete="off" maxLength={4} enterKeyHint="go" value={code} placeholder={t("숫자 4자리")}
        onChange={e => { setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)); if (error) setError(""); }}
        onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); go(); } }} />
    </Question>}
    {error && error !== noName && error !== noCode && <Toast error>{error}</Toast>}
    <div className="modal-actions"><Button variant="main" onClick={go} loading={busy}>{t("참가")}</Button></div>
  </Modal>;
}

/* clock for the broadcast screen: MM:SS under 1 hour, HH:MM:SS under 48 hours, else N일 */
function castClock(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec >= 48 * 3600) return { value: String(Math.floor(sec / 86400)), unit: t("일") };
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = String(m).padStart(2, "0"), ss = String(s).padStart(2, "0");
  return { value: h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`, unit: "" };
}

// the runs a cup's players spent in it, all together (its board's rows each carry their own)
const runsOf = rows => (rows || []).reduce((n, r) => n + (r.runs || 0), 0);
// the cast's ranking keeps to the stage: past this many rows the rest are counted in one line under it
const CAST_ROWS = 7;

/* the projector's board (2026-11-30, the owner's audit: at 1920 a third of the screen stood empty, the head broke onto two lines, a
   closed cup said 현재 1위 and 도전을 기다리고 있습니다). From 860 it is one stage, the site's 1200 as tall as what it holds, scaled whole
   to fill the screen it is on (a projector at 1920 reads it 1.6 times as large); on a phone it is a page that scrolls. One head line: the
   cup's name with its state over it at the left (no mark of the league), the counters and 나가기 at the right. In the 1.618 the leader stands large with the run being played (its
   party, track and hearts) and up to two other live runs under it; once over the leader is 우승 and the two under it are the second and
   third places, the podium. In the 1 the rest of the ranking, then the ticker along the foot. Opened from its key it takes the whole
   screen and keeps the screen awake as a watched match does (BattlePage 전체화면); f or the screen's own exit leaves the full screen,
   Esc or 나가기 leaves the cast. It rises as a page lights and goes out as a screen being left. */
function CupBroadcast({ res, cup, rawRows, onOpen, onClose, onRefresh }) {
  const [now, setNow] = useState(Date.now());
  const [liveMap, setLiveMap] = useState({});
  const [feed, setFeed] = useState(null);
  const prevRef = useRef(null);
  const castRef = useRef(null), stageRef = useRef(null), leaving = useRef(false);

  const phase = cup ? phaseOf(cup, now) : null;

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    const out = goOut(castRef.current);
    Promise.all(out.map(a => a.finished.catch(() => {}))).then(onClose);
  };
  const leaveRef = useRef(leave); leaveRef.current = leave;

  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") leaveRef.current();
      else if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    // the screen stays awake while the room reads it; a hidden page loses the lock, so it is asked again when the page comes back
    let lock = null, gone = false;
    const wake = () => {
      if (document.visibilityState !== "visible" || lock) return;
      navigator.wakeLock?.request("screen").then(l => {
        if (gone) { l.release(); return; }
        lock = l; l.addEventListener?.("release", () => { lock = null; });
      }, () => {});
    };
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => { gone = true; lock?.release(); window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", wake); };
  }, []);

  // the stage is scaled whole to the window from 860 up (transform only: nothing under it moves)
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const fit = () => {
      if (window.innerWidth < 860) { stage.style.transform = ""; return; }
      stage.style.transform = `scale(${Math.min(window.innerWidth / stage.offsetWidth, window.innerHeight / stage.offsetHeight)})`;
    };
    fit();
    // the stage's own box is unscaled, so a ranking growing it is read again without a loop
    const seen = new ResizeObserver(fit);
    seen.observe(stage);
    window.addEventListener("resize", fit);
    return () => { seen.disconnect(); window.removeEventListener("resize", fit); };
  }, []);
  useLayoutEffect(() => { light(stageRef.current); }, []);

  useEffect(() => {
    if (!cup || phase === "over") return undefined;
    const sec = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(() => { if (document.visibilityState === "visible") onRefresh(); }, 10_000);
    return () => { clearInterval(sec); clearInterval(poll); };
  }, [cup?.id, phase, onRefresh]);

  const liveKey = (rawRows || []).filter(r => r.live && r.battle_id).map(r => `${r.trainer_name}:${r.battle_id}`).join(",");
  useEffect(() => {
    const liveRows = (rawRows || []).filter(r => r.live && r.battle_id);
    if (!liveRows.length) { setLiveMap({}); return undefined; }
    let on = true;
    Promise.all(liveRows.map(async r => {
      const [battle, run] = await Promise.all([
        readBattleRow(r.battle_id).catch(() => null),
        readRunState(r.battle_id).catch(() => null),
      ]);
      return [r.battle_id, { battle, run }];
    })).then(entries => {
      if (!on) return;
      const next = {};
      for (const [bid, data] of entries) if (data.battle || data.run) next[bid] = data;
      setLiveMap(next);
    });
    return () => { on = false; };
  }, [liveKey]);

  useEffect(() => {
    if (!rawRows?.length) return;
    const prev = prevRef.current;
    const snap = new Map(rawRows.map(r => [r.trainer_name, { wins: r.wins, live: r.live, place: r.place }]));
    if (prev) {
      const lead = rawRows[0];
      const prevLead = [...prev.entries()].find(([, v]) => v.place === 1)?.[0];
      let nextFeed = null;
      if (lead && prevLead && lead.trainer_name !== prevLead && lead.wins > 0) {
        nextFeed = t("{0} 님이 {1}연승으로 1위에 올랐습니다", [lead.trainer_name, lead.wins]);
      } else {
        for (const r of rawRows) {
          const old = prev.get(r.trainer_name);
          if (!old) { nextFeed = t("{0} 님이 참가했습니다", [r.trainer_name]); break; }
          if (r.wins > old.wins) { nextFeed = t("{0} 님이 {1}연승을 달성했습니다", [r.trainer_name, r.wins]); break; }
          if (r.live && !old.live) { nextFeed = t("{0} 님이 도전을 시작했습니다", [r.trainer_name]); break; }
          if (!r.live && old.live) { nextFeed = t("{0} 님이 도전을 마쳤습니다", [r.trainer_name]); break; }
        }
      }
      if (nextFeed) setFeed({ text: nextFeed, at: Date.now() });
    }
    prevRef.current = snap;
  }, [rawRows]);

  const rows = rawRows || [];
  const over = phase === "over";
  const leader = rows[0] || null;
  const leaderLive = leader?.live && leader.battle_id ? liveMap[leader.battle_id] : null;
  const leaderWins = leaderLive?.run?.wins ?? leader?.wins ?? 0;
  const leaderLives = leaderLive?.run?.lives ?? null;
  const leaderParty = useMemo(() => {
    if (!res || !leaderLive?.battle) return null;
    try { return sidesOf(res, leaderLive.battle).p1; } catch { return null; }
  }, [res, leaderLive?.battle]);

  // under the leader: while it runs, the live runs worth watching (a gatekeeper's game first); once over, the second and third places
  const podium = over ? rows.slice(1, 3).filter(r => r.wins > 0) : [];
  const hot = useMemo(() => (over ? [] : rows
    .filter((r, i) => i > 0 && r.live && r.battle_id)
    .map(r => {
      const info = liveMap[r.battle_id];
      const w = info?.run?.wins ?? r.wins ?? 0;
      return { ...r, liveWins: w, lives: info?.run?.lives ?? null, gate: streakMaster(w) };
    })
    .sort((a, b) => Number(b.gate) - Number(a.gate) || b.liveWins - a.liveWins)
    .slice(0, 2)), [rows, liveMap, over]);

  const rest = rows.slice(1 + podium.length);
  const tableRows = rest.slice(0, CAST_ROWS);
  const more = rest.length - tableRows.length;
  const liveCount = rows.filter(r => r.live).length;
  const targetMs = phase === "soon" ? Date.parse(cup.starts_at) : Date.parse(cup.ends_at);
  const clock = over ? null : castClock(targetMs - now);
  const ticker = over
    ? (leader?.wins ? t("{0} 님이 {1}연승으로 우승했습니다", [leader.trainer_name, leader.wins]) : t("등반전이 마감되었습니다"))
    : feed ? feed.text : liveCount > 0 ? t("현재 {0}명이 탑을 오르고 있습니다", [liveCount]) : t("도전을 기다리고 있습니다");

  const openBattle = battleId => {
    if (!battleId) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onClose();
    onOpen(battleId);
  };

  const portalRoot = typeof document !== "undefined" ? (document.querySelector(".ypl") || document.body) : null;
  if (!portalRoot || !cup) return null;

  return createPortal(
    <div ref={castRef} className="cup-cast" role="dialog" aria-modal="true" aria-label={t("{0} 중계 화면", [cup.title])}>
      <div ref={stageRef} className="cup-cast-in">
        <header className="cup-cast-top">
          <div className="cup-cast-title-wrap">
            <div className="cup-cast-meta t12 dim">
              {phase === "on" && <i className="lamp sig" aria-hidden="true" />}
              <span>{phase === "soon" ? t("시작 전") : phase === "on" ? t("진행 중") : t("마감||Closed")}</span>
              {liveCount > 0 && <span>{t("도전 중 {0}명", [liveCount])}</span>}
              <span>{limitWords(cup.run_limit)}</span>
            </div>
            <h2 className="t32">{cup.title}</h2>
          </div>
          <div className="cup-cast-counters">
            <Counter label={t("참가||Players")} value={String(cup.players)} unit={t("명")} />
            {cup.code && !over && <Counter label={t("코드")} value={cup.code} keepZero />}
            {over ? <Counter label={t("도전")} value={String(runsOf(rows))} unit={t("회")} />
              : <Counter label={phase === "soon" ? t("시작까지") : t("마감까지")} lamp={phase === "on" ? "sig" : undefined} value={clock.value} unit={clock.unit} />}
          </div>
          <Button size="sm" className="cup-cast-exit" onClick={leave}>{t("나가기")}</Button>
        </header>

        <main className="cup-cast-main">
          <section className="cup-cast-lead-col" aria-label={over ? t("시상대") : t("선두 현황")}>
            {leader ? <>
              <div>
                <div className="cup-cast-lead-head">
                  <span className="cup-cast-lead-tag t15">
                    {leader.live && <i className="lamp sig" aria-hidden="true" />}
                    <span>{over ? (leader.wins ? t("우승") : t("1위")) : t("현재 1위")}</span>
                  </span>
                  <span className="t15 dim">
                    {leader.live ? t("{0} 진행 중", [gameWords(leaderWins)]) : t("{0}회 도전", [leader.runs || 0])}
                  </span>
                </div>
                <div className="cup-cast-lead-body">
                  <div className="cup-cast-lead-id">
                    {leader.live && leader.battle_id
                      ? <button type="button" className="cup-cast-lead-btn" onClick={() => openBattle(leader.battle_id)}><span className="t32">{leader.trainer_name}</span></button>
                      : <b className="t32">{leader.trainer_name}</b>}
                    {leader.live && <div className="cup-cast-lead-sub t12 dim">
                      <TrackBar at={floorGame(leaderWins)} playing />
                      <RunHearts lives={leaderLives} />
                      {leaderLive?.battle?.turn > 0 && <span>{t("{0}턴", [leaderLive.battle.turn])}</span>}
                    </div>}
                  </div>
                  <div className="cup-cast-lead-score">
                    <Fig value={String(leaderWins)} h={120} label={t("{0}연승", [leaderWins])} />
                    <span className="t20 dim">{t("연승")}</span>
                  </div>
                </div>
              </div>

              {leaderParty && <div className="cup-cast-party">
                <div className="cup-cast-party-head t12 dim">
                  <span>{t("현재 파티")}</span>
                  <span>{t("{0}층", [streakFloor(leaderWins)])}</span>
                </div>
                <div className="cup-cast-party-row">
                  <Roster list={leaderParty} slots={6} label={t("{0}의 파티, {1}", [leader.trainer_name, rosterSaid(res, leaderParty)])} />
                </div>
              </div>}

              {(hot.length > 0 || podium.length > 0) && <div className="cup-cast-hot">
                <div className="cup-cast-hot-head t12 dim">{over ? t("2위, 3위") : t("주목할 도전")}</div>
                <div className="cup-cast-hot-grid">
                  {over ? podium.map(p => <div key={p.trainer_name} className="pn cup-cast-hot-item">
                    <span className="cup-cast-hot-left">
                      <b className="t20"><span>{p.trainer_name}</span></b>
                      <span className="cup-cast-hot-info t12 dim">{t("{0}위, {1}회 도전", [p.place, p.runs || 0])}</span>
                    </span>
                    <span className="cup-cast-hot-right">
                      <Fig value={String(p.wins)} h={40} label={t("{0}연승", [p.wins])} />
                      <span className="t12 dim">{t("연승")}</span>
                    </span>
                  </div>)
                  : hot.map(h => <button key={h.trainer_name} type="button" className={"pn cup-cast-hot-item" + (h.gate ? " inv" : "")}
                    onClick={() => openBattle(h.battle_id)}>
                    <span className="cup-cast-hot-left">
                      <b className="t20"><i className="lamp sig" aria-hidden="true" /><span>{h.trainer_name}</span></b>
                      <span className="cup-cast-hot-info t12 dim">
                        <span>{gameWords(h.liveWins)}</span>
                        <RunHearts lives={h.lives} />
                      </span>
                    </span>
                    <span className="cup-cast-hot-right">
                      <Fig value={String(h.liveWins)} h={40} label={t("{0}연승", [h.liveWins])} />
                      <span className="t12 dim">{t("연승")}</span>
                    </span>
                  </button>)}
                </div>
              </div>}
            </> : <div className="pn row"><span className="t15 dim">{t("아직 참가자가 없습니다.")}</span></div>}
          </section>

          {tableRows.length > 0 && <section className={"cup-cast-board-col" + (over ? " over" : "")} aria-label={over ? t("최종 순위") : t("실시간 순위")}>
            <div className="cup-cast-st-head t12 dim" aria-hidden="true">
              <span>{t("순위")}</span>
              <span>{t("트레이너")}</span>
              {!over && <span>{t("진행")}</span>}
              <span>{t("연승||Wins")}</span>
            </div>
            <div className="cup-cast-st-list">
              {tableRows.map(r => {
                const info = r.live && r.battle_id ? liveMap[r.battle_id] : null;
                const w = info?.run?.wins ?? r.wins ?? 0;
                const lives = info?.run?.lives ?? null;
                const Box = r.live && r.battle_id ? "button" : "div";
                return <Box key={r.trainer_name} {...(r.live && r.battle_id ? { type: "button", onClick: () => openBattle(r.battle_id) } : {})}
                  className="pn cup-cast-st-row">
                  <span className="cup-cast-st-rank t15 mute">
                    {r.live && <i className="lamp sig" aria-hidden="true" />}
                    <span>{r.place}</span>
                  </span>
                  <span className="cup-cast-st-name">
                    <b className="t15">{r.trainer_name}</b>
                    <span className="t12 dim">{r.live ? gameWords(w) : r.runs ? t("{0}회 도전", [r.runs]) : over ? t("도전 없음") : t("대기 중")}</span>
                  </span>
                  {!over && <span className="cup-cast-st-state">
                    {r.live && <><TrackBar at={floorGame(w)} playing mini /><RunHearts lives={lives} /></>}
                  </span>}
                  <span className={"cup-cast-st-pts" + (w ? "" : " mute")}>
                    <Fig value={String(w)} h={32} label={t("{0}연승", [w])} />
                    <span className="t12 dim">{t("연승")}</span>
                  </span>
                </Box>;
              })}
            </div>
            {more > 0 && <div className="cup-cast-more t12 dim">{t("외 {0}명", [more])}</div>}
          </section>}
        </main>

        <footer className="cup-cast-ticker t15">
          <span className="cup-cast-ticker-main">
            {phase === "on" && <i className="lamp sig" aria-hidden="true" />}
            <span>{ticker}</span>
          </span>
          <span className="t12 mute">{t("{0} 님의 등반전", [cup.host_name])}</span>
        </footer>
      </div>
    </div>,
    portalRoot
  );
}

/* one cup's board: its name at 32, the ranking as the month's is drawn (the leader at 84, live runs with their lamp and a door to watch,
   one's own row with 나), and beside it the counters and the facts. Once over its first three who won a game stand on the podium (the
   records' trainers, DESIGN.md Composing 25) over the rest, and the counters say the players and the runs spent. A player in a cup that
   counts its first runs only sees how many are left (남은 도전). Read again every 15 seconds while it runs and is seen. */
export function CupBoard({ id, res = null, approved, defaultName = "", onOpen, onBack, onClimb, onClearGuest = null }) {
  const [got, setGot] = useState(undefined);
  const [asked, setAsked] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [joining, setJoining] = useState(false);
  const [editing, setEditing] = useState(false);
  const [casting, setCasting] = useState(askedCast);
  const [note, setNote] = useState(null);
  useEffect(() => {
    let on = true;
    readTowerCup(id).then(b => on && setGot(b), () => on && setGot(false));
    return () => { on = false; };
  }, [id, asked, approved]);
  const cup = got?.cup;
  const phase = cup ? phaseOf(cup, now) : null;
  useEffect(() => {
    if (!approved && (got === null || phase === "over")) onClearGuest?.(id);
  }, [got, phase, approved, id]);
  useEffect(() => {
    if (!cup || phase === "over") return undefined;
    const tick = setInterval(() => setNow(Date.now()), 20_000);
    const again = setInterval(() => { if (document.visibilityState === "visible") setAsked(n => n + 1); }, 15_000);
    return () => { clearInterval(tick); clearInterval(again); };
  }, [cup?.id, phase]);
  const say = (text, error = false) => setNote({ text, error });
  const join = async (nickname, code) => {
    if (approved) await joinTowerCup(id, code, nickname);
    else await joinTowerCupGuest(id, nickname, code);
    setJoining(false); setAsked(n => n + 1);
  };
  const enter = () => setJoining(true);
  const close = async () => {
    if (!(await siteConfirm({ title: t("지금 마감할까요?"), body: phase === "soon" ? t("시작 전이라 등반전이 지워집니다.") : t("지금까지의 순위로 굳습니다."), confirmLabel: t("지금 마감") }))) return;
    try { const out = await closeTowerCup(id); if (out?.gone) onBack(); else setAsked(n => n + 1); } catch (e) { say(e.message, true); }
  };
  const remove = async () => {
    if (!(await siteConfirm({ title: t("등반전을 삭제할까요?"), body: t("참가자와 순위 기록이 모두 지워집니다."), confirmLabel: t("삭제") }))) return;
    try { await deleteTowerCup(id); onBack(); } catch (e) { say(e.message, true); }
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/?view=battle&tab=streak&cup=${id}`); say(t("링크를 복사했습니다.")); } catch { say(t("링크를 복사하지 못했습니다."), true); }
  };
  // the cast opened from its key takes the whole screen (a press is what the browser asks for it)
  const toggleCast = open => {
    if (open && !document.fullscreenElement && window.innerWidth >= 860) document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
    showCupInAddress(id, open); setCasting(open);
  };
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 3200); return () => clearTimeout(t); }, [note]);

  if (got === null) return <div className="cup-page"><BackLink to={t("도전의 탑")} onClick={onBack} /><div className="stack"><Row title={t("등반전을 찾을 수 없습니다.")} /></div></div>;
  if (got === false) return <div className="cup-page"><BackLink to={t("도전의 탑")} onClick={onBack} /><ErrorNote action={t("다시 불러오기")} onRetry={() => setAsked(n => n + 1)}>{t("등반전을 불러오지 못했습니다.||Couldn't load the cup.")}</ErrorNote></div>;
  const over = phase === "over";
  const all = got?.rows || null;
  const podium = over && all ? all.slice(0, 3).filter(r => r.wins > 0) : [];
  const rows = all?.slice(podium.length).map(r => ({ rank: r.place, name: r.trainer_name, points: r.wins, live: r.live, mine: r.mine,
    open: r.live && r.battle_id ? () => onOpen(r.battle_id) : null }));
  const mine = all?.find(r => r.mine);
  const left_runs = cup?.joined && cup.run_limit && mine && !over ? Math.max(0, cup.run_limit - (mine.runs || 0)) : null;
  const [left, unit] = cup && !over ? leftOf(Date.parse(phase === "soon" ? cup.starts_at : cup.ends_at) - now) : [null, ""];
  const keys = !cup || over ? null
    : !cup.joined ? <Button variant="main" onClick={enter}>{t("참가")}</Button>
    : !approved && phase === "soon" ? <Button variant="main" disabled>{t("시작 전")}</Button>
    : left_runs === 0 && !mine?.live ? <Button variant="main" disabled>{t("도전 완료")}</Button>
    : <Button variant="main" onClick={() => onClimb({ id: cup.id, title: cup.title })}>{t("도전하기")}</Button>;
  return <div className="cup-page">
    <BackLink to={t("도전의 탑")} onClick={onBack} />
    {joining && <CupGuestJoin room={cup.room} initialName={approved ? defaultName : ""} onClose={() => setJoining(false)} onJoin={join} />}
    {editing && <CupMake cup={cup} onClose={() => setEditing(false)} onMade={() => { setEditing(false); setAsked(n => n + 1); }} />}
    {/* two rows of the lobby's columns, so their top lines meet: the name beside the counters, then the ranking beside the facts,
        held in view on a desktop as a notice's 439 is. On a phone the counters come right under the name */}
    <div className="bt-lobby cup-top">
      <div className="cup-head">
        <h2 className="t32">{cup?.title ?? " "}</h2>
        <span className="t15 dim">{cup ? t("{0} 님의 등반전", [cup.host_name]) : " "}</span>
      </div>
      <div className="cup-counters">
        {over ? <>
          <Counter label={t("참가||Players")} value={String(cup.players)} unit={t("명")} />
          <Counter label={t("도전")} value={all ? String(runsOf(all)) : null} unit={t("회")} />
        </> : <>
          <Counter label={phase === "soon" ? t("시작까지") : t("마감까지")} lamp={phase === "on" ? "sig" : undefined} value={left == null ? null : String(left)} unit={unit} />
          <Counter label={t("참가||Players")} value={cup ? String(cup.players) : null} unit={t("명")} />
          {left_runs != null && <Counter label={t("남은 도전")} value={String(left_runs)} unit={t("번")} />}
          {cup?.code && <div className="cup-code"><Counter label={t("코드")} value={cup.code} keepZero /></div>}
        </>}
      </div>
    </div>
    <div className="bt-lobby">
      <div className="bt-lobby-main">
        {podium.length > 0 && <div className="rc-podium cup-podium" aria-label={t("시상대")}>
          {podium.map(p => <div key={p.trainer_name} className="rc-pod" aria-label={(p.mine ? t("{0}위 {1}, 나, {2}연승, {3}회 도전", [p.place, p.trainer_name, p.wins, p.runs || 0]) : t("{0}위 {1}, {2}연승, {3}회 도전", [p.place, p.trainer_name, p.wins, p.runs || 0]))}>
            <Fig value={String(p.place)} h={150} className="rc-pod-rank" label={t("{0}위", [p.place])} />
            <b className="rc-pod-name">{p.trainer_name}{p.mine && <span className="t12 dim rc-me">{t("나")}</span>}</b>
            <span className="rc-pod-line" aria-hidden="true">{rich(t("{0}연승, {1}회 도전"), [<b key="w">{p.wins}</b>, <b key="r">{p.runs || 0}</b>])}</span>
          </div>)}
        </div>}
        {!rows ? <StandTable rows={null} /> : rows.length > 0 && <StandTable rows={rows} placed open unit={t("연승")} lead={!podium.length} />}
        {(keys || note) && <Dock toast={note ? <Toast error={note.error}>{note.text}</Toast> : null}>
          {keys && <div className="bt-end-keys">{keys}<Button onClick={share}>{t("링크 복사")}</Button></div>}
        </Dock>}
      </div>
      <div className="bt-lobby-set cup-side">
        {cup && <div className="stack">
          <div className="pn spec-row"><span className="t12 dim">{t("시작")}</span><span className="t15">{when(cup.starts_at)}</span></div>
          <div className="pn spec-row"><span className="t12 dim">{t("마감||Closes")}</span><span className="t15">{when(cup.ends_at)}</span></div>
          <div className="pn spec-row"><span className="t12 dim">{t("반영")}</span><span className="t15">{limitWords(cup.run_limit)}</span></div>
          <div className="pn spec-row"><span className="t12 dim">{t("입장")}</span><span className="t15">{cup.room === "code" ? t("코드") : t("공개")}</span></div>
        </div>}
        {/* the cast and the host's acts are used now and then: 44 keys as wide as their words, in one row (Composing 27, 28) */}
        {cup && <div className="cup-side-keys">
          <Button size="sm" onClick={() => toggleCast(true)}>{t("중계 화면")}</Button>
          {cup.hosting && <Button size="sm" onClick={() => setEditing(true)}>{t("수정")}</Button>}
          {cup.hosting && !over && <Button size="sm" onClick={close}>{t("지금 마감")}</Button>}
          {cup.hosting && <Button variant="link" onClick={remove}>{t("삭제")}</Button>}
        </div>}
      </div>
    </div>
    {casting && cup && <CupBroadcast res={res} cup={cup} rawRows={got?.rows} onOpen={onOpen}
      onClose={() => toggleCast(false)} onRefresh={() => setAsked(n => n + 1)} />}
  </div>;
}
